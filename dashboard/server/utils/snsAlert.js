import { SNSClient, PublishCommand } from '@aws-sdk/client-sns';

/**
 * Send an SNS alert.
 * @param {object} awsConfig  - { region, credentials: { accessKeyId, secretAccessKey } }
 * @param {string} subject    - Email subject (max 100 chars)
 * @param {string} body       - Message body
 */
export async function sendAlert(awsConfig, subject, body) {
  // Priority: 1. DB-stored ARN, 2. .env ARN
  const topicArn = awsConfig.snsTopicArn || process.env.SNS_TOPIC_ARN;
  const isEnabled = awsConfig.snsEnabled !== undefined ? awsConfig.snsEnabled : true; // default to true for .env

  if (!isEnabled || !topicArn || topicArn.includes('YOUR_ACCOUNT_ID') || topicArn === '') return;

  try {
    const snsClient = new SNSClient(awsConfig);
    await snsClient.send(new PublishCommand({
      TopicArn: topicArn,
      Subject: subject.substring(0, 100), // SNS subject max 100 chars
      Message: body,
    }));
    console.log(`📧 SNS Alert sent: ${subject}`);
  } catch (err) {
    console.warn('⚠️  SNS Alert failed (non-fatal):', err.message);
  }
}

/**
 * Send a threat alert for CRITICAL or HIGH severity findings.
 */
export async function sendThreatAlert(awsConfig, threat) {
  const { severity, issue, instanceId, instanceName, category, rawLog, evidence, detectedAt } = threat;
  const region = awsConfig.region || 'us-east-1';

  // Extract metadata for the advisory
  const logStr = (rawLog || evidence || '').toString();
  const actor = logStr.match(/(?:user|principal|IAM User):\s*([^\s,]+)/i)?.[1] || logStr.match(/"userName":\s*"([^"]+)"/i)?.[1] || 'System/Unknown';
  const ip = logStr.match(/(?:IP|source):\s*([\d\.]+)/i)?.[1] || logStr.match(/"sourceIPAddress":\s*"([^"]+)"/i)?.[1] || 'Internal';
  const event = logStr.match(/(?:Event|eventName):\s*([^\s,]+)/i)?.[1] || logStr.match(/"eventName":\s*"([^"]+)"/i)?.[1] || 'Security Event';

  const date = new Date(detectedAt || Date.now()).toLocaleString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true
  }) + ' UTC';

  const subject = `[CloudGrid ADVISORY] ${severity}: ${issue || 'Threat Detected'}`;
  
  const body = `============================================================
           CLOUDGRID SECURITY ADVISORY
============================================================
SEVERITY :  ${severity}
ISSUE    :  ${issue || 'Security finding detected'}
STATUS   :  IMMEDIATE REVIEW REQUIRED
============================================================

Hello,

A security event has been identified in your AWS environment.
The CloudGrid intelligence engine has analyzed this activity
and determined it requires your attention.

[ FINDING DETAILS ]
------------------------------------------------------------
RESOURCE  : ${instanceName || instanceId || 'N/A'}
REGION    : ${region}
CATEGORY  : ${category || 'Security'}
EVENT     : ${event}
------------------------------------------------------------

[ TELEMETRY ]
------------------------------------------------------------
ACTOR     : ${actor}
IP ADDRESS: ${ip}
TIMESTAMP : ${date}
------------------------------------------------------------

[ ANALYSIS ]
${issue || 'Suspicious behavior detected.'}
This event may indicate unauthorized access or a high-risk 
misconfiguration within your cloud infrastructure.

[ RECOMMENDED ACTIONS ]
1. Validate the resource state in the AWS Management Console.
2. Review identity permissions for actor: ${actor}.
3. Inspect CloudTrail logs for associated activity.
4. Rotate credentials if any exposure is suspected.

------------------------------------------------------------
MANAGEMENT PORTAL: https://cloudgrid.io/dashboard/threats
AWS SUPPORT      : https://aws.amazon.com/support
------------------------------------------------------------
This is an automated report from the CloudGrid GSOC.
Please do not reply to this message.
============================================================`;
  
  await sendAlert(awsConfig, subject, body);
}

/**
 * Send a remediation completion alert.
 */
export async function sendRemediationAlert(awsConfig, { instanceId, instanceName, issue, command, status }) {
  const region = awsConfig.region || 'us-east-1';
  const subject = `[CloudGrid ADVISORY] REMEDIATION ${status.toUpperCase()}: ${issue || 'Security Issue'}`;
  
  const body = `============================================================
           CLOUDGRID REMEDIATION REPORT
============================================================
STATUS   :  ${status.toUpperCase()}
ISSUE    :  ${issue || 'Security finding addressed'}
OUTCOME  :  AUTOMATED NEUTRALIZATION SUCCESSFUL
============================================================

Hello,

The CloudGrid Remediation Engine has successfully processed 
and neutralized a security threat in your environment.

[ RESOURCE DETAILS ]
------------------------------------------------------------
RESOURCE  : ${instanceName || instanceId || 'N/A'}
REGION    : ${region}
ACTION    : ${command || 'Standard countermeasure applied'}
TIMESTAMP : ${new Date().toLocaleString()} (UTC)
------------------------------------------------------------

[ ANALYSIS ]
The identified vulnerability has been mitigated using 
automated playbooks. Your infrastructure state has been 
returned to a secure baseline.

[ NEXT STEPS ]
1. Verify the resource state in the AWS Management Console.
2. Review the audit trail in the CloudGrid portal.
3. No further immediate action is required.

------------------------------------------------------------
MANAGEMENT PORTAL: https://cloudgrid.io/dashboard/remediation
AWS SUPPORT      : https://aws.amazon.com/support
------------------------------------------------------------
This is an automated report from the CloudGrid GSOC.
Please do not reply to this message.
============================================================`;

  await sendAlert(awsConfig, subject, body);
}
