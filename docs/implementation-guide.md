# Cloud_Grid: Step-by-Step Implementation Guide

> Complete guide to build the AI-Driven Self-Healing Cloud Infrastructure from scratch.

---

## Prerequisites

- AWS Account (Free Tier eligible)
- AWS CLI installed and configured (`aws configure`)
- Python 3.12+ installed locally
- A terminal/SSH client
- Basic knowledge of Linux and AWS

---

## Phase 1: Infrastructure Setup

### Step 1.1 — Configure AWS CLI

```bash
# Install AWS CLI (macOS)
brew install awscli

# Configure with your credentials
aws configure
# Enter: Access Key ID, Secret Access Key, Region (us-east-1), Output (json)

# Verify
aws sts get-caller-identity
```

### Step 1.2 — Deploy via CloudFormation (Recommended)

This is the **fastest** path — deploys everything in one command:

```bash
# Get your public IP
MY_IP=$(curl -s ifconfig.me)
echo "Your IP: $MY_IP"

# Deploy the stack
aws cloudformation create-stack \
  --stack-name CloudGrid \
  --template-body file://infrastructure/cloudformation.yaml \
  --capabilities CAPABILITY_NAMED_IAM \
  --parameters ParameterKey=YourIP,ParameterValue="${MY_IP}/32"

# Watch deployment progress
aws cloudformation wait stack-create-complete --stack-name CloudGrid
echo "Stack deployed!"

# Get outputs
aws cloudformation describe-stacks --stack-name CloudGrid \
  --query 'Stacks[0].Outputs' --output table
```

### Step 1.3 — Manual Setup (Alternative — AWS Console)

If you prefer to set up manually through the AWS Console:

#### 1.3a: Create IAM Role for EC2

1. Go to **IAM Console** → **Roles** → **Create Role**
2. **Trusted Entity**: AWS Service → EC2
3. **Attach Policies**:
   - `AmazonSSMManagedInstanceCore`
   - `CloudWatchAgentServerPolicy`
4. **Role Name**: `CloudGrid-EC2-SSM-Role`
5. Click **Create Role**

#### 1.3b: Create Security Group

1. Go to **VPC Console** → **Security Groups** → **Create**
2. **Name**: `CloudGrid-SG`
3. **Inbound Rules**:
   - Type: SSH, Port: 22, Source: **My IP** (auto-detected)
4. **Outbound Rules**: Allow all (default)
5. Click **Create**

#### 1.3c: Launch EC2 Instance

1. Go to **EC2 Console** → **Launch Instance**
2. **Name**: `CloudGrid-EC2`
3. **AMI**: Amazon Linux 2023 (Free Tier eligible)
4. **Instance Type**: `t2.micro` (Free Tier)
5. **Key Pair**: Create new or select existing
6. **Network Settings**:
   - Select your VPC
   - Security Group: `CloudGrid-SG`
   - Auto-assign Public IP: **Enable**
7. **Advanced Details**:
   - IAM Instance Profile: `CloudGrid-EC2-SSM-Role`
8. Click **Launch Instance**

#### 1.3d: Verify SSM Agent

```bash
# Check if instance appears in SSM
aws ssm describe-instance-information \
  --query 'InstanceInformationList[*].[InstanceId,PingStatus,AgentVersion]' \
  --output table

# Expected output: Your instance with "Online" status
```

> **Note**: Amazon Linux 2023 comes with SSM Agent pre-installed. If not showing "Online", wait 2-3 minutes after launch.

---

## Phase 2: Sensor Layer (Scan)

### Step 2.1 — Install CloudWatch Agent on EC2

SSH into your instance or use SSM Session Manager:

```bash
# Option A: SSH
ssh -i your-key.pem ec2-user@<PUBLIC_IP>

# Option B: SSM Session Manager (no SSH key needed!)
aws ssm start-session --target <INSTANCE_ID>
```

Install and configure:

```bash
# Install CloudWatch Agent
sudo yum install -y amazon-cloudwatch-agent

# Create the configuration file
sudo tee /opt/aws/amazon-cloudwatch-agent/etc/amazon-cloudwatch-agent.json << 'EOF'
{
  "agent": {
    "metrics_collection_interval": 60,
    "run_as_user": "root"
  },
  "logs": {
    "logs_collected": {
      "files": {
        "collect_list": [
          {
            "file_path": "/var/log/secure",
            "log_group_name": "CloudGrid-SSH-Logs",
            "log_stream_name": "{instance_id}/secure",
            "retention_in_days": 7
          },
          {
            "file_path": "/var/log/messages",
            "log_group_name": "CloudGrid-System-Logs",
            "log_stream_name": "{instance_id}/messages",
            "retention_in_days": 7
          },
          {
            "file_path": "/var/log/audit/audit.log",
            "log_group_name": "CloudGrid-Audit-Logs",
            "log_stream_name": "{instance_id}/audit",
            "retention_in_days": 7
          }
        ]
      }
    }
  },
  "metrics": {
    "namespace": "CloudGrid",
    "metrics_collected": {
      "cpu": {
        "measurement": ["cpu_usage_idle", "cpu_usage_user", "cpu_usage_system"],
        "metrics_collection_interval": 60
      },
      "mem": {
        "measurement": ["mem_used_percent"],
        "metrics_collection_interval": 60
      },
      "disk": {
        "measurement": ["used_percent"],
        "metrics_collection_interval": 60
      }
    }
  }
}
EOF

# Start the agent
sudo /opt/aws/amazon-cloudwatch-agent/bin/amazon-cloudwatch-agent-ctl \
  -a fetch-config \
  -m ec2 \
  -c file:/opt/aws/amazon-cloudwatch-agent/etc/amazon-cloudwatch-agent.json \
  -s

# Verify it's running
sudo /opt/aws/amazon-cloudwatch-agent/bin/amazon-cloudwatch-agent-ctl -a status
```

### Step 2.2 — Setup Port Scanning Cron

```bash
# Create port scanning script
sudo tee /usr/local/bin/port-scan.sh << 'SCRIPT'
#!/bin/bash
echo "=== PORT SCAN $(date) ==="
ss -tlnp | while read line; do
  echo "OPEN_PORT: $line"
done
echo "=== END PORT SCAN ==="
SCRIPT

sudo chmod +x /usr/local/bin/port-scan.sh

# Add to crontab (runs every 5 minutes)
(crontab -l 2>/dev/null; echo "*/5 * * * * /usr/local/bin/port-scan.sh >> /var/log/messages 2>&1") | crontab -

# Verify cron
crontab -l
```

### Step 2.3 — Verify Logs in CloudWatch

```bash
# Wait 2-3 minutes, then check log groups
aws logs describe-log-groups \
  --log-group-name-prefix CloudGrid \
  --query 'logGroups[*].[logGroupName,storedBytes]' \
  --output table

# View recent SSH logs
aws logs filter-log-events \
  --log-group-name CloudGrid-SSH-Logs \
  --start-time $(date -d '10 minutes ago' +%s000 2>/dev/null || date -v-10M +%s000) \
  --query 'events[*].message' \
  --output text | head -20
```

---

## Phase 3: AI Brain (Analyze)

### Step 3.1 — Enable Amazon Bedrock Access

1. Go to **Amazon Bedrock Console**
2. Click **Model access** in the left sidebar
3. Click **Manage model access**
4. Find **Anthropic → Claude 3 Haiku** and check the box
5. Click **Save changes**
6. Wait for status to show **Access granted** ✅

> **⚠️ Important**: Bedrock is NOT free tier. Claude 3 Haiku costs ~$0.25 per million input tokens and ~$1.25 per million output tokens. With our optimization (capped at 4000 chars per analysis, running every 5 min), expect **~$0.01-0.05/day**.

### Step 3.2 — Create Lambda Function (Console)

1. Go to **Lambda Console** → **Create Function**
2. **Function name**: `CloudGridAnalyzer`
3. **Runtime**: Python 3.12
4. **Architecture**: x86_64
5. **Execution Role**: Use existing → `CloudGrid-Lambda-Role`
6. Click **Create Function**
7. **Copy the code** from `lambda/cloud_grid_analyzer.py` into the editor
8. **Configuration**:
   - General → Timeout: `2 minutes`
   - General → Memory: `256 MB`
   - Environment Variables:
     - `INSTANCE_ID` = your EC2 instance ID
     - `BEDROCK_MODEL_ID` = `anthropic.claude-3-haiku-20240307-v1:0`
     - `SNS_TOPIC_ARN` = your SNS topic ARN
     - `LOG_GROUPS` = `CloudGrid-SSH-Logs,CloudGrid-System-Logs,CloudGrid-Audit-Logs`
9. Click **Deploy**

### Step 3.3 — Create Lambda Function (CLI)

```bash
# Set variables
INSTANCE_ID="i-0123456789abcdef0"  # Replace with your instance ID
LAMBDA_ROLE_ARN="arn:aws:iam::YOUR_ACCOUNT:role/CloudGrid-Lambda-Role"
SNS_TOPIC_ARN="arn:aws:sns:us-east-1:YOUR_ACCOUNT:CloudGrid-Alerts"

# Package Lambda
cd lambda
zip cloud_grid_analyzer.zip cloud_grid_analyzer.py
cd ..

# Create function
aws lambda create-function \
  --function-name CloudGridAnalyzer \
  --runtime python3.12 \
  --handler cloud_grid_analyzer.lambda_handler \
  --role "$LAMBDA_ROLE_ARN" \
  --zip-file fileb://lambda/cloud_grid_analyzer.zip \
  --timeout 120 \
  --memory-size 256 \
  --environment "Variables={INSTANCE_ID=$INSTANCE_ID,BEDROCK_MODEL_ID=anthropic.claude-3-haiku-20240307-v1:0,SNS_TOPIC_ARN=$SNS_TOPIC_ARN,LOG_GROUPS=CloudGrid-SSH-Logs\,CloudGrid-System-Logs\,CloudGrid-Audit-Logs}"

# Test it
aws lambda invoke \
  --function-name CloudGridAnalyzer \
  --payload '{}' \
  output.json && cat output.json
```

### Step 3.4 — Test Lambda Manually

```bash
# Invoke and check output
aws lambda invoke \
  --function-name CloudGridAnalyzer \
  --payload '{}' \
  --cli-read-timeout 150 \
  /dev/stdout

# Check Lambda logs
aws logs tail /aws/lambda/CloudGridAnalyzer --since 5m --follow
```

---

## Phase 4: Remediation Layer (Fix)

### Step 4.1 — Create SSM Document (Optional Advanced)

```bash
# Create the SSM document
aws ssm create-document \
  --name "CloudGrid-Remediation" \
  --document-type "Command" \
  --content file://ssm-documents/remediation-document.yaml \
  --document-format YAML

# Verify
aws ssm describe-document --name "CloudGrid-Remediation"
```

### Step 4.2 — Test SSM Commands Manually

```bash
# Test: Run a harmless command
aws ssm send-command \
  --instance-ids "$INSTANCE_ID" \
  --document-name "AWS-RunShellScript" \
  --comment "CloudGrid test" \
  --parameters 'commands=["echo CloudGrid test successful","uptime","ss -tlnp"]' \
  --output json

# Get command result
COMMAND_ID="<from-above-output>"
aws ssm get-command-invocation \
  --command-id "$COMMAND_ID" \
  --instance-id "$INSTANCE_ID" \
  --query '[Status,StandardOutputContent]' \
  --output text
```

### Step 4.3 — Remediation Examples

The Lambda function's Bedrock analysis might return commands like:

| Threat Detected | AI Command |
|---|---|
| Brute force from 203.0.113.5 | `sudo iptables -A INPUT -s 203.0.113.5 -j DROP` |
| Root SSH login enabled | `sudo sed -i 's/PermitRootLogin yes/PermitRootLogin no/' /etc/ssh/sshd_config && sudo systemctl restart sshd` |
| System packages outdated | `sudo yum update -y --security` |
| Unauthorized port 8080 open | `sudo iptables -A INPUT -p tcp --dport 8080 -j DROP` |
| fail2ban not installed | `sudo yum install -y fail2ban && sudo systemctl enable --now fail2ban` |

---

## Phase 5: Automation Flow

### Step 5.1 — Create EventBridge Rule

```bash
# Create the schedule rule (every 5 minutes)
aws events put-rule \
  --name "CloudGrid-Analysis-Schedule" \
  --schedule-expression "rate(5 minutes)" \
  --state ENABLED \
  --description "Triggers CloudGrid analysis every 5 minutes"

# Add Lambda as target
LAMBDA_ARN=$(aws lambda get-function --function-name CloudGridAnalyzer --query 'Configuration.FunctionArn' --output text)

aws events put-targets \
  --rule "CloudGrid-Analysis-Schedule" \
  --targets "Id=CloudGridAnalyzer,Arn=$LAMBDA_ARN"

# Grant EventBridge permission to invoke Lambda
aws lambda add-permission \
  --function-name CloudGridAnalyzer \
  --statement-id "EventBridgeInvoke" \
  --action "lambda:InvokeFunction" \
  --principal events.amazonaws.com \
  --source-arn "arn:aws:events:$(aws configure get region):$(aws sts get-caller-identity --query Account --output text):rule/CloudGrid-Analysis-Schedule"
```

### Step 5.2 — Setup SNS Alerts

```bash
# Create SNS topic (if not using CloudFormation)
aws sns create-topic --name CloudGrid-Alerts

# Subscribe your email
aws sns subscribe \
  --topic-arn "arn:aws:sns:$(aws configure get region):$(aws sts get-caller-identity --query Account --output text):CloudGrid-Alerts" \
  --protocol email \
  --notification-endpoint your-email@example.com

# ⚠️ Check your email and CONFIRM the subscription!
```

### Step 5.3 — Verify End-to-End

```bash
# Generate some test SSH activity (run from another terminal)
# Try logging in with wrong password a few times
ssh -o ConnectTimeout=5 baduser@<EC2_PUBLIC_IP>

# Wait for the next Lambda cycle (up to 5 min)
# Then check Lambda logs
aws logs tail /aws/lambda/CloudGridAnalyzer --since 10m

# Check remediation logs
aws logs filter-log-events \
  --log-group-name CloudGrid-Remediation-Logs \
  --start-time $(date -d '1 hour ago' +%s000 2>/dev/null || date -v-1H +%s000) \
  --query 'events[*].message' \
  --output text
```

---

## Phase 6: Security Best Practices

### Checklist

| Practice | Status | How |
|---|---|---|
| No hardcoded credentials | ✅ | Using IAM Roles everywhere |
| SSH restricted to your IP | ✅ | Security Group rule |
| Least privilege IAM | ✅ | Scoped policies per service |
| Command whitelist | ✅ | Lambda validates commands before SSM |
| Log retention limits | ✅ | 7-14 day retention on CloudWatch |
| Audit trail | ✅ | Remediation actions logged to CloudWatch |
| SNS alerts | ✅ | Email notifications for critical issues |

### Additional Hardening (Optional)

```bash
# On EC2 — disable root login
sudo sed -i 's/#PermitRootLogin yes/PermitRootLogin no/' /etc/ssh/sshd_config
sudo systemctl restart sshd

# Install fail2ban
sudo yum install -y epel-release
sudo yum install -y fail2ban
sudo systemctl enable --now fail2ban
```

---

## Phase 7: Cost Optimization

### Free Tier Usage

| Service | Free Tier Limit | Our Usage | Cost |
|---|---|---|---|
| EC2 (t2.micro) | 750 hrs/month | ~730 hrs | **$0.00** |
| Lambda | 1M requests, 400K GB-s | ~8,640 requests | **$0.00** |
| CloudWatch Logs | 5 GB ingestion | ~0.5 GB | **$0.00** |
| SSM | Free for EC2 | Unlimited | **$0.00** |
| EventBridge | Free | Free | **$0.00** |
| SNS | 1M publishes | ~few/day | **$0.00** |
| **Bedrock** | **Not free tier** | ~1M tokens/month | **~$0.30-1.50/month** |

### Bedrock Cost Optimization

1. **Log truncation**: Capped at 4000 chars per analysis
2. **Low `max_tokens`**: Response limited to 1024 tokens
3. **Schedule tuning**: Change from 5 min to 15 min to cut costs by 66%
4. **Skip empty logs**: Lambda skips Bedrock call if no new logs

```bash
# To reduce frequency (15 min instead of 5):
aws events put-rule \
  --name "CloudGrid-Analysis-Schedule" \
  --schedule-expression "rate(15 minutes)"
```

---

## Cleanup

When done, remove everything:

```bash
# If using CloudFormation
aws cloudformation delete-stack --stack-name CloudGrid

# If manual setup
aws events remove-targets --rule CloudGrid-Analysis-Schedule --ids CloudGridAnalyzer
aws events delete-rule --name CloudGrid-Analysis-Schedule
aws lambda delete-function --function-name CloudGridAnalyzer
aws ec2 terminate-instances --instance-ids $INSTANCE_ID
aws logs delete-log-group --log-group-name CloudGrid-SSH-Logs
aws logs delete-log-group --log-group-name CloudGrid-System-Logs
aws logs delete-log-group --log-group-name CloudGrid-Audit-Logs
aws logs delete-log-group --log-group-name CloudGrid-Remediation-Logs
aws sns delete-topic --topic-arn $SNS_TOPIC_ARN
```
