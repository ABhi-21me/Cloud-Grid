import 'dotenv/config';
import connectDB from './server/config/db.js';
import mongoose from 'mongoose';
import AwsCredential from './server/models/AwsCredential.js';
import { CloudWatchLogsClient, PutLogEventsCommand, DescribeLogStreamsCommand } from '@aws-sdk/client-cloudwatch-logs';
import { decrypt } from './server/utils/encryption.js';

// The 10 attack signatures we want to simulate
const ATTACKS = [
  { logGroup: 'CloudGrid-SSH-Logs', message: 'Failed password for root from 192.168.1.50 port 22 ssh2 (Hydra)' },
  { logGroup: 'CloudGrid-System-Logs', message: 'sudo: user root : TTY=unknown ; PWD=/ ; USER=root ; COMMAND=/bin/sh -c "echo hack >> /etc/passwd"' },
  { logGroup: 'CloudGrid-System-Logs', message: '[UFW BLOCK] IN=eth0 OUT= MAC=x:x:x:x:x SRC=10.0.0.5 DST=192.168.1.10 LEN=60 PROTO=TCP SPT=4444 DPT=22 SYN' },
  { logGroup: 'CloudGrid-System-Logs', message: '192.168.1.11 - - [20/Apr/2026:23:40:01 +0000] "GET /../../../../etc/shadow HTTP/1.1" 404' },
  { logGroup: 'CloudGrid-System-Logs', message: '192.168.1.100 - - [20/Apr/2026:23:40:05 +0000] "GET /login?user=admin\' OR \'1\'=\'1 HTTP/1.1" 200' },
  { logGroup: 'CloudGrid-System-Logs', message: 'kernel: iptables denied: IN=eth0 OUT= SRC=203.0.113.1 DST=10.0.0.5 PROTO=TCP DPT=3389' },
  { logGroup: 'CloudGrid-System-Logs', message: 'useradd: new user: name=support_temp, UID=1001, GID=1001' },
  { logGroup: 'CloudGrid-System-Logs', message: '10.0.0.50 - - "GET /uploads/shell.php?cmd=whoami HTTP/1.1" 200' },
  { logGroup: 'CloudGrid-System-Logs', message: 'kernel: OUTBOUND DENY: IN= OUT=eth0 SRC=10.0.0.5 DST=185.15.59.222 PROTO=TCP DPT=4444' },
  { logGroup: 'CloudGrid-System-Logs', message: 'sshd[1234]: Accepted publickey for root from 192.168.1.55 port 55555 ssh2: RSA (Anomalous IP)' },
  { logGroup: 'CloudGrid-System-Logs', message: '192.168.1.15 - - [20/Apr/2026:23:45:00 +0000] "POST /api/xml HTTP/1.1" 200 - "<!DOCTYPE foo [<!ENTITY xxe SYSTEM \'file:///etc/passwd\'>]><foo>&xxe;</foo>"' },
  { logGroup: 'CloudGrid-System-Logs', message: '192.168.1.18 - - [20/Apr/2026:23:46:00 +0000] "GET /search?q=<script>alert(\'XSS\')</script> HTTP/1.1" 200' },
  { logGroup: 'CloudGrid-Audit-Logs', message: 'CloudWatch: CloudTrail Event - "eventSource": "iam.amazonaws.com", "eventName": "CreateAccessKey", "userAgent": "aws-cli/2.0.0 Kali Linux"' },
  { logGroup: 'CloudGrid-System-Logs', message: 'sudo:   user : TTY=unknown ; PWD=/tmp ; USER=root ; COMMAND=/bin/sh -c "chmod u+s /bin/bash"' },
  { logGroup: 'CloudGrid-System-Logs', message: 'kernel: OUTBOUND DENY: IN= OUT=eth0 SRC=10.0.0.5 DST=104.16.20.165 PROTO=TCP DPT=3333 (Stratum Mining Protocol)' }
];

async function runSimulator() {
  console.log('🛡️ Starting Cloud Grid Attack Simulator...');
  await connectDB();

  try {
    const cred = await AwsCredential.findOne({ where: { isDefault: true } });

    if (!cred) {
      console.log('❌ No default AWS credentials found in DB. I cannot push to CloudWatch.');
      process.exit(1);
    }

    const config = {
      region: cred.region || 'ap-south-1',
      credentials: {
        accessKeyId: decrypt(cred.accessKeyId),
        secretAccessKey: decrypt(cred.secretAccessKey),
      }
    };

    const cwClient = new CloudWatchLogsClient(config);

    console.log(`✅ Using AWS Credentials (Region: ${config.region})`);

    // Process each attack signature
    for (const attack of ATTACKS) {
      console.log(`\n😈 Injecting into ${attack.logGroup}:`);
      console.log(`   > ${attack.message}`);

      try {
        // 1. Find the latest log stream for the group
        const streamResp = await cwClient.send(new DescribeLogStreamsCommand({
          logGroupName: attack.logGroup,
          orderBy: 'LastEventTime',
          descending: true,
          limit: 1
        }));

        const streamName = streamResp.logStreams?.[0]?.logStreamName;
        if (!streamName) {
          console.log(`   ⚠️ Log stream not found for ${attack.logGroup}, skipping.`);
          continue;
        }

        // 2. Put the event
        await cwClient.send(new PutLogEventsCommand({
          logGroupName: attack.logGroup,
          logStreamName: streamName,
          logEvents: [
            {
              timestamp: Date.now(),
              message: attack.message
            }
          ]
        }));
        console.log(`   ✅ Injected successfully.`);

        // Wait 1 second between attacks to ensure sequential timestamps
        await new Promise(r => setTimeout(r, 1000));

      } catch (err) {
        console.log(`   ❌ Failed: ${err.message}`);
      }
    }

    console.log('\n🚀 Simulation Complete! AWS Lambda should detect these within 5 minutes.');
    console.log('To force detection immediately, click "Run Manual Scan" on the dashboard.');

  } catch (e) {
    console.error('Fatal Simulation Error:', e);
  } finally {
    mongoose.disconnect();
    process.exit(0);
  }
}

runSimulator();
