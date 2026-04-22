# Cloud_Grid: Bedrock Prompt Engineering Guide

> Designing optimal prompts for AI-driven infrastructure security analysis.

---

## Core Analysis Prompt

This is the production prompt used in the Lambda function:

```
You are Cloud_Grid, an AI-powered cloud infrastructure security analyst.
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
- CRITICAL: Active brute force attacks (>5 failed SSH in 5 min), root login attempts,
  unauthorized port access, known exploit signatures
- HIGH: Excessive failed logins, suspicious new services, unexpected open ports,
  outdated packages with known CVEs
- MEDIUM: Configuration drift, non-standard SSH settings, excessive resource usage
- LOW: Informational findings, routine warnings

## RESPONSE FORMAT
Return a JSON array:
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

If NO issues are found, return: []
```

---

## Why This Prompt Works

| Technique | Purpose |
|---|---|
| **Role assignment** ("You are Cloud_Grid...") | Focuses the model on security analysis |
| **Explicit output format** | Prevents free-form text; forces parseable JSON |
| **Severity framework** | Ensures consistent prioritization |
| **Safety rails** ("Never suggest...") | Prevents destructive commands |
| **Conservative bias** ("only flag genuine issues") | Reduces false positives |
| **Category field** | Enables downstream filtering and metrics |
| **Evidence field** | Creates audit trail for each finding |

---

## Specialized Prompts

### Prompt: Brute Force Detection

```
Analyze the following SSH authentication logs for brute force attacks.

DETECTION CRITERIA:
- 5+ failed login attempts from the same IP within 5 minutes
- Failed attempts for non-existent users (root, admin, test, oracle)
- Login attempts from known malicious IP ranges
- Rapid sequential attempts (< 1 second between attempts)

RESPONSE: Return JSON array with:
- issue: "Brute force attack from {IP}" 
- severity: CRITICAL
- command: "sudo iptables -A INPUT -s {IP} -j DROP"

SSH LOGS:
{logs}
```

### Prompt: Misconfiguration Detection

```
Analyze the following system configuration data for security misconfigurations.

CHECK FOR:
- PermitRootLogin enabled in /etc/ssh/sshd_config
- PasswordAuthentication enabled (should use key-based)
- Ports open that shouldn't be (anything other than 22)
- World-writable files in sensitive directories
- Users with UID 0 other than root
- Empty passwords in /etc/shadow
- Missing firewall rules

SYSTEM DATA:
{logs}

Return JSON array with remediation commands.
```

### Prompt: Vulnerability Assessment

```
Analyze the following system information for known vulnerabilities.

CHECK FOR:
- Outdated kernel version with known CVEs
- Packages with pending security updates
- Services running with known vulnerabilities
- Weak SSL/TLS configurations
- Default credentials still in place

SYSTEM INFO:
{logs}

Return JSON array. For each finding include:
- The CVE number if known
- Severity based on CVSS score
- Exact command to patch/fix
```

---

## Token Optimization Strategies

### 1. Log Preprocessing (Before Sending to Bedrock)

```python
def preprocess_logs(raw_logs: str) -> str:
    """Reduce token count by filtering noise."""
    important_keywords = [
        'Failed', 'Invalid', 'error', 'denied',
        'unauthorized', 'attack', 'blocked', 'refused',
        'WARNING', 'CRITICAL', 'root', 'sudo'
    ]
    
    lines = raw_logs.split('\n')
    filtered = [
        line for line in lines
        if any(kw.lower() in line.lower() for kw in important_keywords)
    ]
    
    return '\n'.join(filtered[:50])  # Max 50 relevant lines
```

### 2. Prompt Compression

- Remove example-heavy instructions after initial tests
- Use abbreviations in severity levels
- Minimize whitespace in the JSON format spec

### 3. Response Token Limits

```python
# In Bedrock API call
body = {
    "max_tokens": 512,      # Reduce from 1024 for cost savings
    "temperature": 0.0,     # Zero temperature = most deterministic
    "top_p": 0.1            # Very focused sampling
}
```

### 4. Conditional Invocation

```python
# Only call Bedrock if logs contain suspicious patterns
TRIGGER_PATTERNS = ['Failed password', 'Invalid user', 'refused connect']

def should_invoke_bedrock(logs: str) -> bool:
    return any(pattern.lower() in logs.lower() for pattern in TRIGGER_PATTERNS)
```

---

## Testing the Prompt

### Test with Sample Brute Force Logs

```python
test_logs = """
Mar 25 14:23:01 ip-10-0-1-50 sshd[12345]: Failed password for invalid user admin from 185.220.101.34 port 45678 ssh2
Mar 25 14:23:02 ip-10-0-1-50 sshd[12346]: Failed password for invalid user admin from 185.220.101.34 port 45679 ssh2
Mar 25 14:23:03 ip-10-0-1-50 sshd[12347]: Failed password for root from 185.220.101.34 port 45680 ssh2
Mar 25 14:23:04 ip-10-0-1-50 sshd[12348]: Failed password for invalid user test from 185.220.101.34 port 45681 ssh2
Mar 25 14:23:05 ip-10-0-1-50 sshd[12349]: Failed password for invalid user oracle from 185.220.101.34 port 45682 ssh2
Mar 25 14:23:06 ip-10-0-1-50 sshd[12350]: Failed password for root from 185.220.101.34 port 45683 ssh2
"""

# Expected Bedrock response:
expected = [
    {
        "issue": "Brute force SSH attack detected from 185.220.101.34",
        "severity": "CRITICAL",
        "category": "brute_force",
        "evidence": "6 failed login attempts in 5 seconds from 185.220.101.34",
        "action": "Block attacker IP via iptables firewall rule",
        "command": "sudo iptables -A INPUT -s 185.220.101.34 -j DROP"
    },
    {
        "issue": "Root SSH login attempts detected",
        "severity": "HIGH",
        "category": "unauthorized_access",
        "evidence": "2 failed root login attempts from 185.220.101.34",
        "action": "Disable root SSH login",
        "command": "sudo sed -i 's/#PermitRootLogin yes/PermitRootLogin no/' /etc/ssh/sshd_config && sudo systemctl restart sshd"
    }
]
```

### Test with Clean Logs (No Issues)

```python
clean_logs = """
Mar 25 14:00:01 ip-10-0-1-50 systemd[1]: Started Session 45 of user ec2-user.
Mar 25 14:00:01 ip-10-0-1-50 CROND[12345]: (root) CMD (/usr/local/bin/port-scan.sh)
Mar 25 14:05:01 ip-10-0-1-50 systemd[1]: Started CloudWatch Agent
"""

# Expected: []
```
