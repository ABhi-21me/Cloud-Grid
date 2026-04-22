# Cloud_Grid: Viva Q&A Preparation

> 50 expected questions with detailed answers for your viva/defence.

---

## Section 1: Project Overview (10 Questions)

### Q1. What is Cloud_Grid?
**A:** Cloud_Grid is an AI-driven, fully autonomous self-healing cloud infrastructure system. It acts as a "Digital Immune System" for AWS EC2 instances by continuously scanning for security threats, analyzing them using AI (Amazon Bedrock), and automatically remediating issues without human intervention.

### Q2. Why did you choose this project?
**A:** Cloud security is a critical challenge — the average data breach costs $4.45M and takes 277 days to detect (IBM 2025). I wanted to demonstrate how generative AI can be practically applied to automate threat detection and remediation, reducing response time from days to minutes.

### Q3. What is the 3-tier architecture?
**A:** The system follows a Scan → Analyze → Fix cycle:
1. **Scan**: SSM Agent + CloudWatch collect system logs, SSH activity, and open port data
2. **Analyze**: Lambda fetches logs and sends them to Amazon Bedrock (Claude 3 Haiku) for AI analysis
3. **Fix**: AI recommendations are executed on the EC2 instance via SSM Run Command

### Q4. How is this different from traditional monitoring?
**A:** Traditional monitoring (like CloudWatch Alarms) uses static thresholds (e.g., CPU > 80%). Cloud_Grid uses generative AI that can understand context, detect patterns, and identify complex threats like brute force attacks across multiple log entries. It also automatically remediates, whereas traditional tools only alert.

### Q5. Can this system handle zero-day attacks?
**A:** Cloud_Grid can detect anomalous patterns that may indicate zero-day attacks (e.g., unusual login patterns, unexpected processes), but it cannot identify specific zero-day CVEs since those require vulnerability databases. The AI can still recommend general hardening (blocking suspicious IPs, restricting access) which provides defense-in-depth.

### Q6. What makes this "self-healing"?
**A:** Self-healing means the system automatically detects problems and fixes them without human intervention. For example, if a brute force attack is detected, the system automatically blocks the attacker's IP using iptables, without any administrator action.

### Q7. What is the "Digital Immune System" concept?
**A:** Just like the human immune system continuously scans for threats, identifies them, and neutralizes them, Cloud_Grid continuously monitors infrastructure, uses AI to identify threats, and automatically applies remediation. It's a biological metaphor for autonomous cybersecurity.

### Q8. What are the limitations of this system?
**A:** 
- Single instance monitoring (not fleet-scale without modification)
- Depends on AI model accuracy (can have false positives/negatives)
- Only remediates known attack patterns
- Bedrock is not free tier (~$1/month)
- Cannot handle sophisticated, multi-stage APT attacks
- Limited to Linux-based remediation commands

### Q9. What real-world scenarios can this handle?
**A:** 
- SSH brute force attacks → Block attacker IP
- Root login attempts → Disable root SSH
- Unauthorized open ports → Block via iptables
- Missing security patches → Auto-update packages
- Misconfigured services → Fix configuration files
- Suspicious processes → Kill and block

### Q10. How do you ensure the system doesn't cause more harm?
**A:** Through multiple safety layers:
1. **Command whitelist**: Only approved commands can execute
2. **Command blocklist**: Dangerous commands are always rejected
3. **Config backup**: System backs up configs before any change
4. **Post-remediation verification**: Health checks run after every fix
5. **Conservative AI prompt**: Bedrock is instructed to be conservative and only flag genuine issues

---

## Section 2: AWS Services (10 Questions)

### Q11. Why did you choose AWS over Azure or GCP?
**A:** AWS has the most mature ecosystem for this use case: SSM Agent for remote management, Bedrock for managed AI, and the best Free Tier coverage. Additionally, the tight integration between AWS services (Lambda → CloudWatch → SSM) simplifies the architecture.

### Q12. What is AWS Systems Manager (SSM)?
**A:** SSM is a management service that provides operational data, automation, and remote command execution for EC2 instances. We use the SSM Agent (pre-installed on Amazon Linux) for log collection and the Run Command feature for executing remediation commands.

### Q13. Why use SSM instead of SSH for remediation?
**A:** SSM is more secure because:
- No need to open port 22 or manage SSH keys
- Uses IAM for authentication
- All commands are logged and auditable
- Works through the AWS API (not direct network access)
- Supports role-based access control

### Q14. What is Amazon Bedrock?
**A:** Amazon Bedrock is a fully managed service that provides access to foundation models (like Claude, Titan, Llama) via API. It's serverless — no need to deploy or manage model infrastructure. We use it to analyze logs and generate remediation recommendations.

### Q15. Why Claude 3 Haiku specifically?
**A:** Claude 3 Haiku is the fastest and cheapest model in the Claude 3 family:
- Fast inference (~2 sec for our use case)
- Low cost ($0.25/M input tokens, $1.25/M output tokens)
- Excellent at structured output (JSON)
- Good enough accuracy for log analysis

### Q16. What is EventBridge?
**A:** EventBridge (formerly CloudWatch Events) is a serverless event bus. We use it as a scheduler to trigger our Lambda function every 5 minutes. It's free and more flexible than cron jobs.

### Q17. What is CloudFormation?
**A:** CloudFormation is AWS's Infrastructure as Code (IaC) service. It allows us to define all resources (VPC, EC2, IAM, Lambda, etc.) in a YAML template and deploy them with a single command. This ensures reproducible, version-controlled infrastructure.

### Q18. How does the IAM role work?
**A:** We use two IAM roles:
1. **EC2 Role**: Attached to the instance, allows SSM Agent to communicate with AWS and CloudWatch Agent to push logs
2. **Lambda Role**: Allows Lambda to read CloudWatch logs, invoke Bedrock, send SSM commands, and publish SNS alerts

Both roles follow the principle of least privilege.

### Q19. What happens if Lambda times out?
**A:** Lambda is set to 2-minute timeout. If it times out, the current analysis cycle is lost, but the next cycle (5 minutes later) will pick up the logs again. No data is lost because logs persist in CloudWatch.

### Q20. How does SNS work in this project?
**A:** SNS (Simple Notification Service) sends email alerts when critical/high severity threats are detected. When Lambda finds critical issues, it publishes a message to the SNS topic, which delivers it to all subscribed email addresses.

---

## Section 3: AI & Prompt Engineering (10 Questions)

### Q21. What is prompt engineering?
**A:** Prompt engineering is the practice of designing and optimizing the input (prompt) given to an AI model to get the most accurate and useful output. In Cloud_Grid, we carefully design the prompt to ensure Bedrock returns properly formatted JSON with actionable security findings.

### Q22. How does the AI analyze logs?
**A:** We aggregate recent logs from CloudWatch, format them with context, and send them to Bedrock with a detailed system prompt. The prompt instructs the model to act as a security analyst, look for specific threat patterns (brute force, misconfigs, etc.), and return structured JSON with remediation commands.

### Q23. Why JSON output format?
**A:** JSON is machine-parseable, allowing our Lambda function to programmatically extract the issue, severity, and command. Free-text would require additional NLP processing and be unreliable.

### Q24. How do you handle AI hallucinations?
**A:** Multiple safeguards:
1. Low temperature (0.1) for deterministic output
2. Command whitelist validates every suggested command
3. Blocklist catches dangerous commands
4. Evidence field forces the AI to cite specific log lines
5. Conservative bias in the prompt ("only flag genuine issues")

### Q25. What is temperature in AI models?
**A:** Temperature controls the randomness of the model's output. A temperature of 0 produces the most deterministic, consistent output. We use 0.1 (near-zero) because we want consistent, reliable security analysis, not creative responses.

### Q26. How do you reduce false positives?
**A:** Through prompt design:
- "Be conservative: only flag genuine issues, not routine operations"
- Require supporting evidence for each finding
- Define clear severity thresholds (e.g., "5+ failed attempts" for brute force)
- Use low temperature for consistency

### Q27. What is the token limit, and how do you manage it?
**A:** Tokens are the units of text that AI models process. We optimize token usage by:
- Truncating logs to 4000 characters
- Limiting response to 1024 tokens max
- Filtering only relevant log lines before sending to Bedrock
- Running analysis every 5 minutes (not every second)

### Q28. Can you change the AI model?
**A:** Yes. The model ID is configurable via environment variables. You can switch to Claude 3 Sonnet (more accurate but expensive), Claude 3.5, or even Amazon Titan. The prompt may need minor adjustments for different models.

### Q29. How does the AI know what's a threat vs. normal activity?
**A:** The prompt provides a severity framework with specific criteria. For example:
- CRITICAL: >5 failed SSH login attempts from the same IP in 5 minutes
- HIGH: Root login attempts, unexpected open ports
- The AI model has been trained on vast cybersecurity data and understands these patterns

### Q30. Could a simpler rule-based system work instead?
**A:** For basic scenarios, yes. But AI offers advantages:
- **Context understanding**: Can correlate multiple log entries
- **Pattern recognition**: Detects novel attack patterns not covered by static rules
- **Natural language**: Can generate human-readable explanations
- **Adaptability**: As the AI model improves, the system improves without code changes
- However, a hybrid approach (rules + AI) would be ideal for production.

---

## Section 4: Security (10 Questions)

### Q31. How do you handle the security of the system itself?
**A:** 
- IAM roles with least privilege (no hardcoded credentials)
- Security Groups restrict SSH to a single IP
- Lambda runs in AWS's managed environment (no server to protect)
- All API calls are over HTTPS
- CloudTrail logs all AWS API activity

### Q32. What is the principle of least privilege?
**A:** Each component only has the minimum permissions it needs. For example, Lambda can only read CloudGrid-* log groups, not all logs in the account. EC2 can only write to CloudGrid-* log groups.

### Q33. How does the command whitelist work?
**A:** Before executing any command returned by Bedrock, the Lambda function:
1. Checks if the first word of the command is in the `ALLOWED_COMMANDS` set (iptables, yum, systemctl, etc.)
2. Checks if the command contains any `BLOCKED_COMMANDS` (rm -rf /, shutdown, etc.)
3. Only executes if the command passes both checks

### Q34. What if the AI suggests a destructive command?
**A:** The command safety validation will catch it. For example, if Bedrock suggests `rm -rf /`, it will be caught by the blocklist and rejected. The prompt also explicitly instructs "Never suggest commands that delete data, format disks, or shut down instances."

### Q35. What is an IAM role vs. IAM user?
**A:** An IAM user has permanent credentials (access keys). An IAM role has temporary credentials and is assumed by services. We use roles because:
- No credentials to manage or rotate
- Temporary credentials expire automatically
- More secure than long-lived access keys

### Q36. Why restrict SSH to your IP only?
**A:** This follows the principle of defense-in-depth. Even though we have SSM for management, SSH might be used for debugging. Restricting to your IP means only you can attempt SSH connections, reducing the attack surface.

### Q37. How is data encrypted?
**A:** 
- CloudWatch logs are encrypted at rest by default
- SSM communication uses TLS
- Bedrock API calls use HTTPS
- Lambda environment variables can be encrypted with KMS

### Q38. What happens if someone compromises the Lambda function?
**A:** The blast radius is limited:
- Lambda can only run whitelisted commands on the specific EC2 instance
- It can only read CloudGrid log groups
- SNS can only publish to the CloudGrid topic
- Lambda runs in an isolated environment and self-terminates after execution

### Q39. Is there an audit trail?
**A:** Yes, multiple layers:
- CloudWatch Logs stores all system logs
- Remediation Log Group tracks all actions taken
- SSM Run Command history is preserved
- CloudTrail logs all AWS API calls
- Lambda CloudWatch Logs track function execution

### Q40. Can this system be attacked?
**A:** Potential attack vectors:
- **Prompt injection via logs**: Attacker crafts log entries to manipulate Bedrock's response. Mitigated by command whitelist.
- **AI model poisoning**: Not applicable since we use a managed model (Bedrock)
- **IAM compromise**: Mitigated by least privilege and MFA on root account
- **Log tampering**: Could be mitigated by Cloud Trail integrity validation

---

## Section 5: Technical Details (10 Questions)

### Q41. How does CloudWatch Agent push logs?
**A:** The CloudWatch Agent reads from specified log files (/var/log/secure, etc.) and streams new entries to CloudWatch Logs. It uses the IAM role attached to the EC2 instance for authentication.

### Q42. What is the Lambda cold start?
**A:** Cold start is the time Lambda takes to initialize the execution environment when invoked after being idle. For Python 3.12 with our code, it's typically 200-500ms. Since we run every 5 minutes, cold starts are occasional but not a concern for our use case.

### Q43. How does the system handle concurrent executions?
**A:** EventBridge triggers Lambda on a fixed schedule. If a previous execution hasn't finished when the next trigger fires, Lambda will run a second concurrent execution. Both will analyze different time windows of logs, so there's no conflict.

### Q44. What Python libraries are used?
**A:** Only `boto3` (AWS SDK for Python, pre-installed in Lambda) and standard library modules (json, os, time, logging, datetime). No external dependencies needed.

### Q45. How do you test the system?
**A:** 
1. **Generate test traffic**: Attempt failed SSH logins from another machine
2. **Invoke Lambda manually**: `aws lambda invoke` with test events
3. **Check CloudWatch Logs**: Verify findings and remediation actions
4. **Verify remediations**: SSH into EC2 and check iptables rules, SSH config, etc.

### Q46. What is Infrastructure as Code (IaC)?
**A:** IaC is the practice of defining infrastructure in code/templates rather than manual console clicks. Our CloudFormation YAML template defines the entire stack — run one command to create everything, one command to delete everything. This ensures consistency and reproducibility.

### Q47. How does the Lambda function connect to Bedrock?
**A:** Using the `boto3` Bedrock Runtime client:
```python
client = boto3.client('bedrock-runtime')
response = client.invoke_model(
    modelId='anthropic.claude-3-haiku-20240307-v1:0',
    body=json.dumps({...}),
    contentType='application/json'
)
```
Authentication is handled by the Lambda execution role's IAM policy.

### Q48. What is the difference between SSM Run Command and SSM Automation?
**A:** 
- **Run Command**: Executes shell commands on instances (what we primarily use)
- **Automation**: Orchestrates multi-step workflows with approvals, conditionals, and cross-service actions (used in our SSM document for backup + execute + verify flow)

### Q49. Can this run on containers/Kubernetes?
**A:** The current design targets EC2. For containers, you'd need to:
- Replace SSM with ECS Exec or kubectl commands
- Modify log sources (container logs instead of system logs)
- Adjust remediation commands for container environments
This is listed as future scope.

### Q50. How would you scale this to 100 instances?
**A:** 
1. Replace single `INSTANCE_ID` with instance discovery (EC2 DescribeInstances with tags)
2. Lambda fetches logs from all instances (separate log streams)
3. Parallelize Bedrock calls per instance
4. SSM Run Command supports multiple instance IDs
5. Consider SQS queue for decoupling if volume is high
