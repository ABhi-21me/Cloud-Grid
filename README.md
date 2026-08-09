# ☁️ Cloud_Grid: AI-Driven Self-Healing Cloud Infrastructure

> A "Digital Immune System" for cloud infrastructure using AWS and Amazon Bedrock

---

## Architecture

![Architecture Diagram](architecture.png)


                         DATA FLOW SUMMARY
                         ─────────────────

    EC2 ──▶ SSM Agent ──▶ CloudWatch Logs ──▶ EventBridge (cron)
                                                    │
                                                    ▼
                                              Lambda Function
                                                    │
                                          ┌─────────┴─────────┐
                                          ▼                   │
                                    Amazon Bedrock            │
                                    (AI Analysis)            │
                                          │                   │
                                          ▼                   │
                                    JSON Response             │
                                    {issue, action,           │
                                     command}                 │
                                          │                   │
                                          ▼                   │
                                    SSM Run Command ◀─────────┘
                                          │
                                          ▼
                                    EC2 (Remediated)
```

---

## 📁 Project Structure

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
    ├── ppt-content.md                 # 10-12 slide content
    ├── viva-qa.md                     # Viva Q&A prep
    └── resume-bullets.md             # Resume points
```

---

## 🚀 Quick Start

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

## 📄 License

MIT License — Built for educational purposes.
