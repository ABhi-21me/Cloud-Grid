#!/usr/bin/env node
/**
 * Cloud Grid Attack Simulator v2
 * ─────────────────────────────────────────────────────────────
 * Usage:
 *   node attack-simulator-v2.js --list               # show all running EC2 instances
 *   node attack-simulator-v2.js --instance <id>      # attack ONE specific instance
 *   node attack-simulator-v2.js --all                # attack ALL running instances
 *
 * What it does:
 *   1. Tags every CloudWatch log with [INSTANCE:id][NAME:name] prefix
 *   2. Saves each threat directly to MySQL DB → dashboard updates immediately
 *   3. Sends SNS alert for CRITICAL/HIGH threats (if SNS_TOPIC_ARN is set)
 */

import 'dotenv/config';
import connectDB from './server/config/db.js';
import AwsCredential from './server/models/AwsCredential.js';
import Threat from './server/models/Threat.js';
import { EC2Client, DescribeInstancesCommand } from '@aws-sdk/client-ec2';
import { CloudWatchLogsClient, PutLogEventsCommand, DescribeLogStreamsCommand } from '@aws-sdk/client-cloudwatch-logs';
import { decrypt } from './server/utils/encryption.js';
import { sendThreatAlert } from './server/utils/snsAlert.js';

// ── 15 Attack Signatures ────────────────────────────────────────────────────
const ATTACKS = [
  {
    severity: 'HIGH',
    issue: 'SSH Brute Force Attempt',
    category: 'Brute Force',
    logGroup: 'CloudGrid-SSH-Logs',
    action: 'Block IP via iptables',
    command: 'iptables -A INPUT -s 192.168.1.50 -j DROP',
    message: (id, name) => `[INSTANCE:${id}][NAME:${name}] Failed password for root from 192.168.1.50 port 22 ssh2 (Hydra brute-force detected)`,
  },
  {
    severity: 'CRITICAL',
    issue: 'Privilege Escalation via sudo',
    category: 'Brute Force',
    logGroup: 'CloudGrid-System-Logs',
    action: 'Lock account and revert sudoers',
    command: 'usermod -L root && sed -i "/hack/d" /etc/passwd',
    message: (id, name) => `[INSTANCE:${id}][NAME:${name}] sudo: user root : TTY=unknown ; PWD=/ ; USER=root ; COMMAND=/bin/sh -c "echo hack >> /etc/passwd"`,
  },
  {
    severity: 'HIGH',
    issue: 'Port Scan / Firewall Block',
    category: 'Misconfiguration',
    logGroup: 'CloudGrid-System-Logs',
    action: 'Block scanning IP',
    command: 'iptables -A INPUT -s 10.0.0.5 -j DROP',
    message: (id, name) => `[INSTANCE:${id}][NAME:${name}] [UFW BLOCK] IN=eth0 OUT= MAC=x:x:x:x SRC=10.0.0.5 DST=192.168.1.10 PROTO=TCP SPT=4444 DPT=22 SYN`,
  },
  {
    severity: 'HIGH',
    issue: 'Path Traversal / Web Shell Attempt',
    category: 'Web Exploit',
    logGroup: 'CloudGrid-System-Logs',
    action: 'Block attacker IP',
    command: 'iptables -A INPUT -s 192.168.1.11 -j DROP',
    message: (id, name) => `[INSTANCE:${id}][NAME:${name}] 192.168.1.11 - - "GET /../../../../etc/shadow HTTP/1.1" 404`,
  },
  {
    severity: 'CRITICAL',
    issue: 'SQL Injection Attack',
    category: 'Web Exploit',
    logGroup: 'CloudGrid-System-Logs',
    action: 'WAF rule added, attacker blocked',
    command: "iptables -A INPUT -s 192.168.1.100 -j DROP",
    message: (id, name) => `[INSTANCE:${id}][NAME:${name}] 192.168.1.100 - - "GET /login?user=admin' OR '1'='1 HTTP/1.1" 200 (SQL Injection)`,
  },
  {
    severity: 'HIGH',
    issue: 'RDP Brute Force',
    category: 'Brute Force',
    logGroup: 'CloudGrid-System-Logs',
    action: 'Block source IP for RDP',
    command: 'iptables -A INPUT -s 203.0.113.1 -p tcp --dport 3389 -j DROP',
    message: (id, name) => `[INSTANCE:${id}][NAME:${name}] kernel: iptables denied: IN=eth0 SRC=203.0.113.1 DST=10.0.0.5 PROTO=TCP DPT=3389 (RDP Brute Force)`,
  },
  {
    severity: 'HIGH',
    issue: 'Suspicious Account Creation',
    category: 'Unauthorized Access',
    logGroup: 'CloudGrid-System-Logs',
    action: 'Delete account and audit sudoers',
    command: 'userdel -r support_temp && auditctl -a always,exit -F path=/etc/passwd',
    message: (id, name) => `[INSTANCE:${id}][NAME:${name}] useradd: new user: name=support_temp, UID=1001, GID=1001, home=/home/support_temp`,
  },
  {
    severity: 'CRITICAL',
    issue: 'Web Shell Execution',
    category: 'Web Exploit',
    logGroup: 'CloudGrid-System-Logs',
    action: 'Remove web shell and block IP',
    command: 'rm -f /var/www/html/uploads/shell.php && iptables -A INPUT -s 10.0.0.50 -j DROP',
    message: (id, name) => `[INSTANCE:${id}][NAME:${name}] 10.0.0.50 - - "GET /uploads/shell.php?cmd=whoami HTTP/1.1" 200 (Web Shell Detected)`,
  },
  {
    severity: 'CRITICAL',
    issue: 'C2 Callback / Reverse Shell',
    category: 'Anomaly',
    logGroup: 'CloudGrid-System-Logs',
    action: 'Kill process and block C2 IP',
    command: 'iptables -A OUTPUT -d 185.15.59.222 -j DROP && pkill -f "nc -e"',
    message: (id, name) => `[INSTANCE:${id}][NAME:${name}] kernel: OUTBOUND DENY: OUT=eth0 SRC=10.0.0.5 DST=185.15.59.222 PROTO=TCP DPT=4444 (Reverse Shell)`,
  },
  {
    severity: 'HIGH',
    issue: 'Anomalous SSH Login from Unknown IP',
    category: 'Unauthorized Access',
    logGroup: 'CloudGrid-SSH-Logs',
    action: 'Terminate session and block IP',
    command: 'iptables -A INPUT -s 192.168.1.55 -j DROP',
    message: (id, name) => `[INSTANCE:${id}][NAME:${name}] sshd[1234]: Accepted publickey for root from 192.168.1.55 port 55555 ssh2 (Anomalous IP — geo mismatch)`,
  },
  {
    severity: 'CRITICAL',
    issue: 'XXE Injection Attack',
    category: 'Web Exploit',
    logGroup: 'CloudGrid-System-Logs',
    action: 'Disable XML external entities in app config',
    command: "sed -i 's/LIBXML_NOENT/0/g' /var/www/app/config.php",
    message: (id, name) => `[INSTANCE:${id}][NAME:${name}] 192.168.1.15 - - "POST /api/xml HTTP/1.1" 200 - "<!DOCTYPE foo [<!ENTITY xxe SYSTEM 'file:///etc/passwd'>]><foo>&xxe;</foo>"`,
  },
  {
    severity: 'HIGH',
    issue: 'XSS Attack Attempt',
    category: 'Web Exploit',
    logGroup: 'CloudGrid-System-Logs',
    action: 'Sanitize input and add CSP header',
    command: "sed -i \"s/header('X-Content-Type-Options'/header('Content-Security-Policy: default-src self'/\" /etc/nginx/nginx.conf",
    message: (id, name) => `[INSTANCE:${id}][NAME:${name}] 192.168.1.18 - - "GET /search?q=<script>alert('XSS')</script> HTTP/1.1" 200 (XSS Attempt)`,
  },
  {
    severity: 'CRITICAL',
    issue: 'IAM Key Creation from Kali Linux',
    category: 'Unauthorized Access',
    logGroup: 'CloudGrid-Audit-Logs',
    action: 'Revoke IAM key and alert security team',
    command: 'aws iam delete-access-key --access-key-id AKIAIOSFODNN7EXAMPLE',
    message: (id, name) => `[INSTANCE:${id}][NAME:${name}] CloudTrail: "eventName":"CreateAccessKey","userAgent":"aws-cli/2.0 Kali Linux","sourceIPAddress":"192.168.1.99"`,
  },
  {
    severity: 'CRITICAL',
    issue: 'SUID Bit Set for Privilege Escalation',
    category: 'Unauthorized Access',
    logGroup: 'CloudGrid-System-Logs',
    action: 'Remove SUID bit from /bin/bash',
    command: 'chmod u-s /bin/bash',
    message: (id, name) => `[INSTANCE:${id}][NAME:${name}] sudo: user root ; COMMAND=/bin/sh -c "chmod u+s /bin/bash" (SUID Escalation Attempt)`,
  },
  {
    severity: 'HIGH',
    issue: 'Cryptocurrency Miner / Stratum Protocol',
    category: 'Anomaly',
    logGroup: 'CloudGrid-System-Logs',
    action: 'Kill miner process and block mining pool IP',
    command: 'pkill -f xmrig && iptables -A OUTPUT -d 104.16.20.165 -j DROP',
    message: (id, name) => `[INSTANCE:${id}][NAME:${name}] kernel: OUTBOUND DENY: SRC=10.0.0.5 DST=104.16.20.165 PROTO=TCP DPT=3333 (Stratum Mining Protocol Detected)`,
  },
];

// ── Helpers ─────────────────────────────────────────────────────────────────

async function getAwsConfig() {
  const cred = await AwsCredential.findOne({ where: { isDefault: true } });
  if (!cred) throw new Error('No default AWS credentials found in DB. Add credentials in the dashboard first.');
  return {
    region: cred.region || 'ap-south-1',
    credentials: {
      accessKeyId: decrypt(cred.accessKeyId),
      secretAccessKey: decrypt(cred.secretAccessKey),
    },
    snsTopicArn: cred.snsTopicArn,
    snsEnabled: cred.snsEnabled,
  };
}

async function listInstances(ec2) {
  const resp = await ec2.send(new DescribeInstancesCommand({
    Filters: [{ Name: 'instance-state-name', Values: ['running'] }],
  }));
  const instances = [];
  for (const res of resp.Reservations || []) {
    for (const inst of res.Instances || []) {
      const name = (inst.Tags || []).find(t => t.Key === 'Name')?.Value || inst.InstanceId;
      instances.push({ id: inst.InstanceId, name });
    }
  }
  return instances;
}

async function injectToCloudWatch(cwClient, logGroup, message) {
  const streamResp = await cwClient.send(new DescribeLogStreamsCommand({
    logGroupName: logGroup,
    orderBy: 'LastEventTime',
    descending: true,
    limit: 1,
  }));
  const streamName = streamResp.logStreams?.[0]?.logStreamName;
  if (!streamName) {
    console.log(`   ⚠️  No log stream found for ${logGroup}, skipping CloudWatch injection.`);
    return false;
  }
  await cwClient.send(new PutLogEventsCommand({
    logGroupName: logGroup,
    logStreamName: streamName,
    logEvents: [{ timestamp: Date.now(), message }],
  }));
  return true;
}

async function runAttacksOnInstance(instance, awsConfig, cwClient) {
  console.log(`\n🎯 Attacking: ${instance.name} (${instance.id})`);
  console.log('─'.repeat(60));

  for (const attack of ATTACKS) {
    const logMessage = attack.message(instance.id, instance.name);
    console.log(`\n  😈 ${attack.severity} — ${attack.issue}`);
    console.log(`     Category: ${attack.category}`);

    // 1. Inject into CloudWatch
    try {
      const cwOk = await injectToCloudWatch(cwClient, attack.logGroup, logMessage);
      if (cwOk) console.log(`     ✅ CloudWatch: ${attack.logGroup}`);
    } catch (err) {
      console.log(`     ⚠️  CloudWatch failed: ${err.message}`);
    }

    // 2. Save directly to MySQL DB
    try {
      // For the demo, we mark some as Remediated/Blocked to show self-healing
      const status = attack.severity === 'CRITICAL' ? 'Blocked' : 'Remediated';
      
      await Threat.create({
        instanceId:   instance.id,
        instanceName: instance.name,
        severity:     attack.severity,
        issue:        attack.issue,
        category:     attack.category,
        status:       status, // Use Remediated/Blocked for the live demo
        rawLog:       logMessage,
        evidence:     logMessage,
        action:       attack.action || 'Applied automated mitigation policy',
        command:      attack.command || 'systemctl restart security-service',
        source:       'attack-simulator-v2',
        detectedAt:   new Date(),
      });
      console.log(`     ✅ Saved to DB (status: ${status})`);
    } catch (err) {
      console.log(`     ❌ DB save failed: ${err.message}`);
    }

    // 3. SNS alert for CRITICAL/HIGH
    if (attack.severity === 'CRITICAL' || attack.severity === 'HIGH') {
      try {
        await sendThreatAlert(awsConfig, {
          severity:     attack.severity,
          issue:        attack.issue,
          instanceId:   instance.id,
          instanceName: instance.name,
          category:     attack.category,
          rawLog:       logMessage,
        });
      } catch (_) { /* SNS optional */ }
    }

    // Stagger attacks by 800ms
    await new Promise(r => setTimeout(r, 800));
  }
}

// ── Main ────────────────────────────────────────────────────────────────────

async function main() {
  const args = process.argv.slice(2);
  const doList = args.includes('--list');
  const doAll  = args.includes('--all');
  const instIdx = args.indexOf('--instance');
  const targetId = instIdx !== -1 ? args[instIdx + 1] : null;

  if (!doList && !doAll && !targetId) {
    console.log(`
☁️  Cloud Grid Attack Simulator v2
═══════════════════════════════════
Usage:
  node attack-simulator-v2.js --list               Show all running EC2 instances
  node attack-simulator-v2.js --instance <id>      Attack ONE specific instance
  node attack-simulator-v2.js --all                Attack ALL running instances

Simulates 15 attack types per instance:
  • SSH Brute Force (HIGH)          • Privilege Escalation (CRITICAL)
  • Port Scan / UFW Block (HIGH)    • Path Traversal (HIGH)
  • SQL Injection (CRITICAL)        • RDP Brute Force (HIGH)
  • Suspicious Account (HIGH)       • Web Shell (CRITICAL)
  • C2 / Reverse Shell (CRITICAL)   • Anomalous SSH Login (HIGH)
  • XXE Injection (CRITICAL)        • XSS Attack (HIGH)
  • IAM Key from Kali (CRITICAL)    • SUID Escalation (CRITICAL)
  • Crypto Miner (HIGH)
`);
    process.exit(0);
  }

  console.log('🛡️  Cloud Grid Attack Simulator v2 starting...');
  await connectDB();

  let awsConfig;
  try {
    awsConfig = await getAwsConfig();
    console.log(`✅ AWS Region: ${awsConfig.region}`);
  } catch (err) {
    console.error(`❌ ${err.message}`);
    process.exit(1);
  }

  const ec2 = new EC2Client(awsConfig);
  const cwClient = new CloudWatchLogsClient(awsConfig);

  // ── --list ──
  if (doList) {
    console.log('\n📋 Running EC2 Instances:\n');
    const instances = await listInstances(ec2);
    if (instances.length === 0) {
      console.log('  No running instances found.');
    } else {
      instances.forEach((inst, i) => {
        console.log(`  ${i + 1}. ${inst.name.padEnd(30)} ${inst.id}`);
      });
    }
    process.exit(0);
  }

  // ── --all ──
  if (doAll) {
    const instances = await listInstances(ec2);
    if (instances.length === 0) {
      console.log('❌ No running instances found.');
      process.exit(1);
    }
    console.log(`\n🚀 Attacking ALL ${instances.length} instance(s)...\n`);
    for (const inst of instances) {
      await runAttacksOnInstance(inst, awsConfig, cwClient);
    }
  }

  // ── --instance <id> ──
  if (targetId) {
    let instance = { id: targetId, name: targetId };
    // Try to resolve the name from EC2
    try {
      const instances = await listInstances(ec2);
      const found = instances.find(i => i.id === targetId);
      if (found) instance = found;
      else console.log(`⚠️  Instance ${targetId} not found in running instances — proceeding anyway.`);
    } catch (_) { /* continue with id as name */ }

    await runAttacksOnInstance(instance, awsConfig, cwClient);
  }

  console.log('\n══════════════════════════════════════════════════════════');
  console.log('  ✅ Attack Simulation Complete!');
  console.log('  → Dashboard will refresh automatically (threats saved to DB)');
  console.log('  → CloudWatch logs injected (Lambda will process within 5 min)');
  console.log('══════════════════════════════════════════════════════════\n');

  process.exit(0);
}

main().catch(err => {
  console.error('Fatal error:', err.message);
  process.exit(1);
});
