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
  const { severity, issue, instanceId, instanceName, category, rawLog } = threat;
  if (severity !== 'CRITICAL' && severity !== 'HIGH') return;

  const subject = `[CloudGrid ${severity}] ${issue || 'Threat Detected'}`;
  const body = [
    `☁️  Cloud Grid Security Alert`,
    ``,
    `Severity:      ${severity}`,
    `Issue:         ${issue || 'Unknown'}`,
    `Category:      ${category || 'Unknown'}`,
    `Instance ID:   ${instanceId}`,
    `Instance Name: ${instanceName}`,
    `Detected At:   ${new Date().toISOString()}`,
    ``,
    `Evidence:`,
    rawLog || 'No log data available',
    ``,
    `— Cloud Grid CNAPP`,
  ].join('\n');

  await sendAlert(awsConfig, subject, body);
}

/**
 * Send a remediation completion alert.
 */
export async function sendRemediationAlert(awsConfig, { instanceId, instanceName, issue, command, status }) {
  const subject = `[CloudGrid] Auto-Remediation ${status}: ${issue || 'Security Issue'}`;
  const body = [
    `☁️  Cloud Grid Auto-Remediation Report`,
    ``,
    `Status:        ${status}`,
    `Issue:         ${issue || 'Unknown'}`,
    `Instance ID:   ${instanceId}`,
    `Instance Name: ${instanceName}`,
    `Command:       ${command || 'N/A'}`,
    `Completed At:  ${new Date().toISOString()}`,
    ``,
    `— Cloud Grid CNAPP`,
  ].join('\n');

  await sendAlert(awsConfig, subject, body);
}
