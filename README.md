# ☁️ Cloud Grid: AI-Driven Self-Healing Cloud Infrastructure

> An AI-driven Cloud-Native Application Protection Platform (CNAPP) that detects, analyzes, and autonomously remediates cloud security threats using AWS and Amazon Bedrock.

---

## Overview

Cloud Grid continuously monitors cloud infrastructure for security threats — port exposure, misconfigurations, cryptojacking, and IAM privilege escalation — and closes the loop by automatically remediating them, rather than stopping at detection and alerting like traditional CSPM tools.

---

## Architecture

![Architecture Diagram](architecture.png)

The system follows a three-phase pipeline:

1. **Sense** — EC2 instances stream system logs, SSH activity, open ports, and patch status via SSM Agent into CloudWatch Logs.
2. **Analyze** — EventBridge triggers an AWS Lambda function on a schedule, which fetches recent logs and sends them to Amazon Bedrock for threat analysis. Bedrock returns a structured JSON verdict (issue, severity, action, remediation command).
3. **Remediate** — Lambda triggers SSM Automation to execute the remediation directly on the affected instance — blocking IPs, reverting configs, restarting services — closing the loop without human intervention.

---

## Project Structure

```
Cloud_Grid/
├── README.md                          # This file
├── infrastructure/
│   └── cloudformation.yaml            # Full CloudFormation stack
├── lambda/
│   └── cloud_grid_analyzer.py         # Lambda function code
├── ssm-documents/
│   └── remediation-document.yaml      # SSM Automation document
├── iam-policies/
│   ├── ec2-ssm-role-policy.json       # EC2 instance role
│   └── lambda-execution-policy.json   # Lambda execution role
└── docs/
    ├── implementation-guide.md        # Step-by-step guide
    ├── bedrock-prompt-guide.md        # AI prompt engineering
    ├── project-report.md              # College format report
    ├── ppt-content.md                 # Slide content
    ├── viva-qa.md                     # Viva Q&A prep
    └── resume-bullets.md              # Resume points
```

---

## Security Layer

- IAM roles — no hardcoded credentials
- Security groups restricting inbound access
- Optional VPC private subnet isolation
- CloudTrail audit logging

---

## Quick Start

```bash
# 1. Configure AWS CLI
aws configure

# 2. Deploy the CloudFormation stack
aws cloudformation create-stack \
  --stack-name CloudGrid \
  --template-body file://infrastructure/cloudformation.yaml \
  --capabilities CAPABILITY_NAMED_IAM \
  --parameters ParameterKey=YourIP,ParameterValue=$(curl -s ifconfig.me)/32

# 3. Package and deploy Lambda
cd lambda
zip cloud_grid_analyzer.zip cloud_grid_analyzer.py
aws lambda update-function-code \
  --function-name CloudGridAnalyzer \
  --zip-file fileb://cloud_grid_analyzer.zip

# 4. Verify
aws ssm describe-instance-information
aws logs describe-log-groups --log-group-name-prefix CloudGrid
```

---

## License

MIT License — Built for educational purposes.
