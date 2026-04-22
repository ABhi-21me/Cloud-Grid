"""
Cloud_Grid Analyzer — Lambda Function
AI-Driven Self-Healing Cloud Infrastructure

This Lambda function:
1. Fetches recent logs from CloudWatch (SSH, System, Audit)
2. Sends aggregated logs to Amazon Bedrock (Claude 3 Haiku)
3. Parses the AI response (structured JSON remediation)
4. Executes remediation commands via SSM Run Command
5. Logs results and sends SNS alerts for critical issues
"""

import json
import os
import time
import logging
import boto3  # type: ignore[import]
from datetime import datetime, timedelta, timezone

# ============================================================
# CONFIGURATION
# ============================================================
logger = logging.getLogger()
logger.setLevel(logging.INFO)

INSTANCE_ID: str = os.environ.get('INSTANCE_ID', '')
BEDROCK_MODEL_ID = os.environ.get('BEDROCK_MODEL_ID', 'apac.amazon.nova-lite-v1:0')
SNS_TOPIC_ARN = os.environ.get('SNS_TOPIC_ARN', '')
LOG_GROUPS = os.environ.get('LOG_GROUPS', 'CloudGrid-SSH-Logs,CloudGrid-System-Logs').split(',')
LOOKBACK_MINUTES = int(os.environ.get('LOOKBACK_MINUTES', '5'))

# AWS Clients
logs_client = boto3.client('logs')
bedrock_client = boto3.client('bedrock-runtime')
ssm_client = boto3.client('ssm')
sns_client = boto3.client('sns')

# Safety: commands we ALLOW Bedrock to run (whitelist approach)
ALLOWED_COMMANDS = {
    'iptables',         # Firewall rules
    'yum',              # Package management
    'apt-get',          # Package management (Debian)
    'systemctl',        # Service management
    'sed',              # Config file edits
    'chmod',            # Permission changes
    'chown',            # Ownership changes
    'firewall-cmd',     # Firewalld
    'fail2ban-client',  # Fail2ban management
    'ss',               # Socket stats
    'netstat',          # Network stats
}

# Commands we NEVER allow
BLOCKED_COMMANDS = {
    'rm -rf /',
    'mkfs',
    'dd',
    'shutdown',
    'reboot',
    'halt',
    'init 0',
    'init 6',
    'curl | bash',
    'wget | bash',
}


# ============================================================
# BEDROCK PROMPT
# ============================================================
ANALYSIS_PROMPT = """You are Cloud_Grid, an AI-powered cloud infrastructure security analyst.
You are part of a fully autonomous "Digital Immune System" for AWS EC2 instances.

Your role: Analyze the following server logs and detect security threats, anomalies,
misconfigurations, or vulnerabilities.

## CRITICAL RULES
1. Return ONLY valid JSON — no markdown, no explanation, no text before or after.
2. Be conservative: only flag genuine issues, not routine operations.
3. Commands must be safe, non-destructive, and reversible where possible.
4. Never suggest commands that delete data, format disks, or shut down instances.
5. Focus on: brute force attacks, unauthorized access, open ports, missing patches,
   misconfigured services, and privilege escalation attempts.

## DETECTION PRIORITIES
- **CRITICAL**: Active brute force attacks (>5 failed SSH in 5 min), root login attempts,
  unauthorized port access, known exploit signatures
- **HIGH**: Excessive failed logins, suspicious new services, unexpected open ports,
  outdated packages with known CVEs
- **MEDIUM**: Configuration drift, non-standard SSH settings, excessive resource usage
- **LOW**: Informational findings, routine warnings

## RESPONSE FORMAT
Return a JSON array. Each element must have exactly these fields:
```json
[
  {
    "issue": "Brief description of the detected issue",
    "severity": "CRITICAL|HIGH|MEDIUM|LOW",
    "category": "brute_force|unauthorized_access|misconfiguration|vulnerability|anomaly",
    "evidence": "The specific log line(s) that triggered this finding",
    "action": "Human-readable description of the remediation",
    "command": "The exact Linux command to execute for remediation"
  }
]
```

If NO issues are found, return:
```json
[]
```

## LOGS TO ANALYZE
{logs}

Analyze the logs above and respond with ONLY the JSON array.
"""


# ============================================================
# HELPER FUNCTIONS
# ============================================================

def fetch_cloudwatch_logs(log_group: str, lookback_minutes: int = 5) -> list[str]:
    """Fetch recent log events from a CloudWatch Log Group."""
    end_time = int(datetime.now(timezone.utc).timestamp() * 1000)
    start_time = int((datetime.now(timezone.utc) - timedelta(minutes=lookback_minutes)).timestamp() * 1000)

    log_lines = []
    try:
        response = logs_client.filter_log_events(
            logGroupName=log_group,
            startTime=start_time,
            endTime=end_time,
            limit=100  # Cap to control Bedrock token usage
        )
        for event in response.get('events', []):
            log_lines.append(event.get('message', ''))
        logger.info(f"Fetched {len(log_lines)} log lines from {log_group}")
    except logs_client.exceptions.ResourceNotFoundException:
        logger.warning(f"Log group {log_group} not found - skipping")
    except Exception as e:
        logger.error(f"Error fetching logs from {log_group}: {str(e)}")

    return log_lines


def aggregate_logs(lookback_minutes: int = 5) -> str:
    """Fetch and aggregate logs from all configured log groups."""
    all_logs = []
    for log_group in LOG_GROUPS:
        log_group = log_group.strip()
        if not log_group:
            continue
        lines = fetch_cloudwatch_logs(log_group, lookback_minutes)
        if lines:
            all_logs.append(f"\n--- {log_group} ---")
            all_logs.extend(lines)

    if not all_logs:
        return ""

    # Truncate to ~4000 chars to stay within Bedrock token limits
    combined = "\n".join(all_logs)
    if len(combined) > 4000:
        combined = str(combined[:4000]) + "\n... [TRUNCATED]"  # type: ignore[index]

    return combined


def analyze_with_bedrock(logs: str) -> list[dict]:
    """Send logs to Amazon Bedrock for AI analysis."""
    prompt = ANALYSIS_PROMPT.replace("{logs}", logs)

    try:
        # Build request body — support both Anthropic and Amazon Nova formats
        if 'anthropic' in BEDROCK_MODEL_ID:
            body = json.dumps({
                "anthropic_version": "bedrock-2023-05-31",
                "max_tokens": 1024,
                "temperature": 0.1,
                "messages": [{"role": "user", "content": prompt}]
            })
        else:
            # Amazon Nova / generic Messages API format
            body = json.dumps({
                "messages": [{"role": "user", "content": [{"text": prompt}]}],
                "inferenceConfig": {"maxTokens": 1024, "temperature": 0.1}
            })

        response = bedrock_client.invoke_model(
            modelId=BEDROCK_MODEL_ID,
            contentType='application/json',
            accept='application/json',
            body=body
        )

        response_body = json.loads(response['body'].read())

        # Parse response — handle both Anthropic and Nova response formats
        if 'content' in response_body and isinstance(response_body['content'], list):
            ai_text = response_body['content'][0]['text'].strip()
        elif 'output' in response_body:
            ai_text = response_body['output']['message']['content'][0]['text'].strip()
        else:
            ai_text = json.dumps(response_body)
            logger.warning(f"Unexpected response format: {str(ai_text[:200])}")  # type: ignore[index]

        # Parse JSON response
        # Handle potential markdown code fences
        if ai_text.startswith('```'):
            ai_text = ai_text.split('\n', 1)[1]  # Remove opening fence
            ai_text = ai_text.rsplit('```', 1)[0]  # Remove closing fence
            ai_text = ai_text.strip()

        findings = json.loads(ai_text)

        if not isinstance(findings, list):
            findings = [findings]

        logger.info(f"Bedrock returned {len(findings)} findings")
        return findings

    except json.JSONDecodeError as e:
        logger.error(f"Failed to parse Bedrock response as JSON: {str(e)}")
        logger.error(f"Raw response: {str(ai_text[:500])}")  # type: ignore[index]
        return []
    except Exception as e:
        logger.error(f"Bedrock invocation failed: {str(e)}")
        return []


def validate_command(command: str) -> bool:
    """
    Safety check: validate that a command is in our whitelist
    and not in the blocklist.
    """
    if not command or not command.strip():
        return False

    # Check blocklist
    for blocked in BLOCKED_COMMANDS:
        if blocked in command:
            logger.warning(f"BLOCKED dangerous command: {command}")
            return False

    # Check whitelist — first word of command must be allowed
    first_word = command.strip().split()[0]
    # Handle sudo prefix
    if first_word == 'sudo' and len(command.strip().split()) > 1:
        first_word = command.strip().split()[1]

    if first_word not in ALLOWED_COMMANDS:
        logger.warning(f"Command not in whitelist: {first_word} (full: {command})")
        return False

    return True


def execute_ssm_command(instance_id: str, command: str, issue: str) -> dict:
    """Execute a remediation command on EC2 via SSM Run Command."""
    try:
        response = ssm_client.send_command(
            InstanceIds=[instance_id],
            DocumentName='AWS-RunShellScript',
            Comment=f'CloudGrid Remediation: {str(issue[:100])}',  # type: ignore[index]
            Parameters={
                'commands': [
                    f'echo "[CloudGrid] Executing remediation: {issue}" | logger',
                    command,
                    f'echo "[CloudGrid] Remediation complete: {issue}" | logger'
                ],
                'executionTimeout': ['60']
            },
            TimeoutSeconds=120
        )

        command_id = response['Command']['CommandId']
        logger.info(f"SSM Command sent: {command_id} for issue: {issue}")

        # Wait briefly for result
        time.sleep(3)

        result = ssm_client.get_command_invocation(
            CommandId=command_id,
            InstanceId=instance_id
        )

        return {
            'command_id': command_id,
            'status': result.get('Status', 'Unknown'),
            'output': result.get('StandardOutputContent', '')[:200],
            'error': result.get('StandardErrorContent', '')[:200]
        }

    except Exception as e:
        logger.error(f"SSM execution failed: {str(e)}")
        return {
            'command_id': 'FAILED',
            'status': 'Error',
            'error': str(e)
        }


def send_alert(findings: list[dict], results: list[dict]):
    """Send SNS alert for critical/high severity findings."""
    if not SNS_TOPIC_ARN:
        return

    critical_findings = [f for f in findings if f.get('severity') in ('CRITICAL', 'HIGH')]
    if not critical_findings:
        return

    message = "🚨 Cloud_Grid Security Alert\n\n"
    message += f"Time: {datetime.now(timezone.utc).isoformat()}\n"
    message += f"Instance: {INSTANCE_ID}\n"
    message += f"Findings: {len(critical_findings)} critical/high severity\n\n"

    for i, finding in enumerate(critical_findings, 1):
        message += f"--- Finding {i} ---\n"
        message += f"Issue: {finding.get('issue', 'N/A')}\n"
        message += f"Severity: {finding.get('severity', 'N/A')}\n"
        message += f"Action: {finding.get('action', 'N/A')}\n"
        message += f"Command: {finding.get('command', 'N/A')}\n\n"

    try:
        sns_client.publish(
            TopicArn=SNS_TOPIC_ARN,
            Subject=f'[CloudGrid] {len(critical_findings)} Security Issue(s) Detected',
            Message=message
        )
        logger.info("SNS alert sent successfully")
    except Exception as e:
        logger.error(f"Failed to send SNS alert: {str(e)}")


def log_remediation(findings: list[dict], results: list[dict]):
    """Log remediation actions to CloudWatch for audit trail."""
    try:
        log_group = 'CloudGrid-Remediation-Logs'
        log_stream = f"remediation-{datetime.now(timezone.utc).strftime('%Y-%m-%d')}"

        # Ensure log stream exists
        try:
            logs_client.create_log_stream(
                logGroupName=log_group,
                logStreamName=log_stream
            )
        except logs_client.exceptions.ResourceAlreadyExistsException:
            pass

        events = []
        for finding, result in zip(findings, results):
            events.append({
                'timestamp': int(datetime.now(timezone.utc).timestamp() * 1000),
                'message': json.dumps({
                    'timestamp': datetime.now(timezone.utc).isoformat(),
                    'finding': finding,
                    'remediation_result': result
                })
            })

        if events:
            logs_client.put_log_events(
                logGroupName=log_group,
                logStreamName=log_stream,
                logEvents=events
            )
            logger.info(f"Logged {len(events)} remediation events")

    except Exception as e:
        logger.error(f"Failed to log remediation: {str(e)}")


# ============================================================
# MAIN HANDLER
# ============================================================

def lambda_handler(event, context):
    """
    Main Lambda handler — orchestrates the Scan → Analyze → Fix cycle.
    """
    # Use instanceId from event (manual trigger) or environment (scheduled trigger)
    target_instance = event.get('instanceId') or os.environ.get('INSTANCE_ID', '')
    
    # Increase lookback for manual scans to 15m to account for CW ingestion delay
    # Default to 5m for scheduled scans
    default_lookback = 15 if event.get('instanceId') else 5
    lookback = int(event.get('lookbackMinutes') or os.environ.get('LOOKBACK_MINUTES', default_lookback))

    logger.info("=" * 60)
    logger.info("Cloud_Grid Analysis Cycle Starting")
    logger.info(f"Target Instance: {target_instance}")
    logger.info(f"Lookback Window: {lookback} minutes")
    logger.info("=" * 60)

    if not target_instance:
        return {
            'statusCode': 400,
            'body': json.dumps({'error': 'No instanceId provided'})
        }

    # ---- PHASE 1: SCAN ----
    logger.info("[PHASE 1] Fetching logs from CloudWatch...")
    logs = aggregate_logs(lookback)

    if not logs:
        logger.info("No logs found in the lookback window. Skipping analysis.")
        return {
            'statusCode': 200,
            'body': json.dumps({
                'message': 'No logs to analyze',
                'findings': 0,
                'remediations': 0
            })
        }

    logger.info(f"[PHASE 1] Aggregated {len(logs)} characters of logs")

    # ---- PHASE 2: ANALYZE ----
    logger.info("[PHASE 2] Sending logs to Amazon Bedrock for AI analysis...")
    findings = analyze_with_bedrock(logs)

    if not findings:
        logger.info("[PHASE 2] No issues detected by AI. Infrastructure is healthy ✅")
        return {
            'statusCode': 200,
            'body': json.dumps({
                'message': 'No issues detected',
                'findings': 0,
                'remediations': 0
            })
        }

    logger.info(f"[PHASE 2] AI detected {len(findings)} potential issue(s)")

    # ---- PHASE 3: FIX ----
    logger.info("[PHASE 3] Executing remediation commands via SSM...")
    results = []
    remediated_count = 0

    for finding in findings:
        issue = finding.get('issue', 'Unknown issue')
        severity = finding.get('severity', 'UNKNOWN')
        command = finding.get('command', '')

        logger.info(f"  Processing: [{severity}] {issue}")

        if not command:
            logger.info(f"  ⏭️ No command provided — skipping remediation")
            results.append({'status': 'Skipped', 'reason': 'No command'})
            continue

        if not validate_command(command):
            logger.warning(f"  🚫 Command rejected by safety filter: {command}")
            results.append({'status': 'Blocked', 'reason': 'Failed safety validation'})
            continue

        logger.info(f"  ⚡ Executing: {command}")
        result = execute_ssm_command(target_instance, command, issue)
        results.append(result)

        if result.get('status') == 'Success':
            remediated_count += 1
            logger.info(f"  ✅ Remediation successful")
        else:
            logger.warning(f"  ⚠️ Remediation status: {result.get('status')}")

    # ---- POST-PROCESSING ----
    logger.info("[POST] Logging remediation actions...")
    log_remediation(findings, results)

    logger.info("[POST] Checking for critical alerts...")
    send_alert(findings, results)

    # Summary
    summary = {
        'message': 'Cloud_Grid analysis cycle complete',
        'findings': len(findings),
        'remediations_attempted': len([r for r in results if r.get('status') != 'Skipped']),
        'remediations_successful': remediated_count,
        'remediations_blocked': len([r for r in results if r.get('status') == 'Blocked']),
        'timestamp': datetime.now(timezone.utc).isoformat()
    }

    logger.info("=" * 60)
    logger.info(f"Cloud_Grid Cycle Complete: {json.dumps(summary)}")
    logger.info("=" * 60)

    return {
        'statusCode': 200,
        'body': json.dumps(summary)
    }
