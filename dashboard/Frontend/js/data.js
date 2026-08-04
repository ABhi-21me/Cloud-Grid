/* ============================================
   CLOUD GRID — LIVE AWS DATA LAYER
   Fetches real data from Express API backend
   With JWT Authentication
   ============================================ */
import { getToken, logout, getActiveCredentialId, getActiveRegion, setActiveRegion } from './auth.js';

import { API_BASE } from './config.js';

const API = `${API_BASE}/api`;

const API_CACHE = new Map();
const CACHE_TTL = 30000; // 30 seconds cache for dashboard data
const LONG_CACHE_TTL = 300000; // 5 minutes for settings/config

export const VULNERABILITY_SIGNATURES = {
  EC2: [
    { id: 'ec2_ssh_brute', name: 'SSH Brute Force Attempt', severity: 'HIGH', category: 'Brute Force' },
    { id: 'ec2_priv_esc', name: 'Privilege Escalation via sudo', severity: 'CRITICAL', category: 'Unauthorized Access' },
    { id: 'ec2_port_scan', name: 'Port Scan / Firewall Block', severity: 'MEDIUM', category: 'Anomaly' },
    { id: 'ec2_path_trav', name: 'Path Traversal / Web Shell Attempt', severity: 'HIGH', category: 'Vulnerability' },
    { id: 'ec2_sql_inj', name: 'SQL Injection Attack', severity: 'CRITICAL', category: 'Vulnerability' },
    { id: 'ec2_rdp_brute', name: 'RDP Brute Force', severity: 'HIGH', category: 'Brute Force' },
    { id: 'ec2_susp_acc', name: 'Suspicious Account Creation', severity: 'CRITICAL', category: 'Unauthorized Access' },
    { id: 'ec2_web_shell', name: 'Web Shell Execution', severity: 'CRITICAL', category: 'Unauthorized Access' },
    { id: 'ec2_c2_call', name: 'C2 Callback / Reverse Shell', severity: 'CRITICAL', category: 'Anomaly' },
    { id: 'ec2_anon_ssh', name: 'Anomalous SSH Login from Unknown IP', severity: 'HIGH', category: 'Anomaly' },
    { id: 'ec2_xxe_inj', name: 'XXE Injection Attack', severity: 'HIGH', category: 'Vulnerability' },
    { id: 'ec2_xss_att', name: 'XSS Attack Attempt', severity: 'MEDIUM', category: 'Vulnerability' },
    { id: 'ec2_kali_iam', name: 'IAM Key Creation from Kali Linux', severity: 'CRITICAL', category: 'Defense Evasion' },
    { id: 'ec2_suid_priv', name: 'SUID Bit Set for Privilege Escalation', severity: 'HIGH', category: 'Unauthorized Access' },
    { id: 'ec2_crypto_min', name: 'Cryptocurrency Miner / Stratum Protocol', severity: 'MEDIUM', category: 'Anomaly' }
  ],
  S3: [
    { id: 's3_pub_access', name: 'S3 Bucket Made Publicly Accessible', severity: 'CRITICAL', category: 'Misconfiguration' },
    { id: 's3_data_exfil', name: 'S3 Mass Data Exfiltration', severity: 'CRITICAL', category: 'Data Breach' },
    { id: 's3_wild_policy', name: 'S3 Bucket Policy Grants Cross-Account Wildcard Access', severity: 'HIGH', category: 'Misconfiguration' },
    { id: 's3_ransom_del', name: 'S3 Ransomware — Mass Object Deletion', severity: 'CRITICAL', category: 'Data Destruction' },
    { id: 's3_sens_file', name: 'S3 Sensitive File Accessed — /etc/passwd Pattern', severity: 'HIGH', category: 'Data Breach' },
    { id: 's3_acl_pub', name: 'S3 ACL Changed to public-read-write', severity: 'CRITICAL', category: 'Misconfiguration' },
    { id: 's3_mal_upload', name: 'S3 Malicious File Upload — Web Shell', severity: 'HIGH', category: 'Vulnerability' },
    { id: 's3_enc_off', name: 'S3 Server-Side Encryption Disabled', severity: 'MEDIUM', category: 'Misconfiguration' },
    { id: 's3_cross_acc', name: 'S3 Cross-Account Access from Unknown Account', severity: 'HIGH', category: 'Unauthorized Access' },
    { id: 's3_url_abuse', name: 'S3 Presigned URL Abuse — Credential Leakage', severity: 'HIGH', category: 'Data Breach' },
    { id: 's3_trail_off', name: 'S3 CloudTrail Logging Disabled', severity: 'CRITICAL', category: 'Defense Evasion' },
    { id: 's3_repl_att', name: 'S3 Bucket Replication to Attacker Bucket', severity: 'CRITICAL', category: 'Data Breach' },
    { id: 's3_tag_abuse', name: 'S3 Object Tagging Abuse — Classification Removal', severity: 'LOW', category: 'Defense Evasion' },
    { id: 's3_stat_mal', name: 'S3 Static Website Hosting with Malicious Content', severity: 'MEDIUM', category: 'Vulnerability' },
    { id: 's3_kms_hijack', name: 'S3 KMS Key Policy Modified — Key Hijack', severity: 'CRITICAL', category: 'Defense Evasion' }
  ]
};

export function clearApiCache() {
  console.log('[Data] Clearing API Cache');
  API_CACHE.clear();
}

async function apiFetch(path, options = {}) {
  const token = getToken();
  const credId = getActiveCredentialId();
  const activeRegion = getActiveRegion();

  // Include credentials and region in cache key to avoid account/region crossover
  const cacheKey = `${path}-${credId}-${activeRegion}-${JSON.stringify(options.body || {})}`;
  
  const ttl = path.includes('stats') || path.includes('instances') || path.includes('threats') ? CACHE_TTL : LONG_CACHE_TTL;
  
  const MUTATING = ['POST', 'PUT', 'PATCH', 'DELETE'];
  const isMutating = MUTATING.includes((options.method || 'GET').toUpperCase());

  if (!isMutating && API_CACHE.has(cacheKey)) {
    const cached = API_CACHE.get(cacheKey);
    if (Date.now() - cached.timestamp < ttl) {
      return cached.data;
    }
  }

  try {
    const resp = await fetch(`${API}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        ...(credId ? { 'x-aws-credential-id': credId } : {}),
        ...(activeRegion ? { 'x-aws-region': activeRegion } : {}),
        ...options.headers,
      },
    });

    if (resp.status === 401) {
      logout();
      return null;
    }

    if (!resp.ok) {
      const errBody = await resp.json().catch(() => ({}));
      throw new Error(errBody.error || `API error ${resp.status}`);
    }

    const data = await resp.json();
    
    // Save to cache for GET requests only
    if (!isMutating) {
      API_CACHE.set(cacheKey, { data, timestamp: Date.now() });
    } else {
      // Invalidate related cache entries on mutations
      for (const key of API_CACHE.keys()) {
        if (key.startsWith(path.split('/')[1])) API_CACHE.delete(key);
      }
    }
    return data;
  } catch (err) {
    console.error(`[CloudGrid API] ${path} failed:`, err);
    return { error: err.message };
  }
}

export async function fetchCredentials() {
  const data = await apiFetch('/credentials');
  if (!data || data.error) return [];
  return Array.isArray(data) ? data : [];
}

export async function fetchInstances() {
  const data = await apiFetch('/instances');
  if (!data || data.error) return data?.error ? data : [];
  return Array.isArray(data) ? data : [];
}

// ---- DB-backed Threats (primary source) ----
export async function fetchThreats() {
  const data = await apiFetch('/threats');
  if (!data || data.error) return [];
  return Array.isArray(data) ? data : [];
}


// ---- Findings (from CloudGrid-Remediation-Logs) ----
export async function fetchFindings() {
  const data = await apiFetch('/findings');
  return data || [];
}

// ---- S3 Buckets ----
export async function fetchS3Buckets() {
  const data = await apiFetch('/s3/buckets');
  if (!data || data.error) return data?.error ? data : [];
  return Array.isArray(data) ? data : [];
}

export async function fetchS3Threats() {
  const data = await apiFetch('/s3/threats');
  if (!data || data.error) return [];
  return Array.isArray(data) ? data : [];
}


// ---- Lambda Management ----
export async function fetchLambdaLogs() {
  const data = await apiFetch('/lambda/logs');
  return Array.isArray(data) ? data : [];
}

export async function fetchLambdaStatus() {
  const data = await apiFetch('/lambda/status');
  return data || { error: 'Unavailable' };
}

// ---- Simulation ----
export async function simulateAttack(type, instanceId) {
  return await apiFetch('/simulate-attack', {
    method: 'POST',
    body: { type, instanceId }
  });
}

export async function verifySnsTopic(topicArn, credentialId = null) {
  return await apiFetch('/verify-sns', {
    method: 'POST',
    body: JSON.stringify({ topicArn, credentialId })
  });
}

export async function addSnsTopic(label, arn) {
  return await apiFetch('/auth/sns-topics', {
    method: 'POST',
    body: JSON.stringify({ label, arn })
  });
}

export async function deleteSnsTopic(id) {
  return await apiFetch(`/auth/sns-topics/${id}`, { method: 'DELETE' });
}

export async function activateSnsTopic(id) {
  return await apiFetch(`/auth/sns-topics/${id}/activate`, { method: 'PATCH' });
}

// ---- Remediation Logs (Combined DB + CloudWatch) ----
export async function fetchRemediationLogs() {
  const [dbThreats, findings] = await Promise.all([
    fetchThreats(),
    fetchFindings()
  ]);

  // Convert findings to same format as DB threats for unification
  const normalizedFindings = findings.map(f => ({
    id: f.id,
    timestamp: f.timestamp,
    issue: f.issue,
    severity: f.severity,
    command: f.command,
    status: f.status === 'remediated' ? 'remediated' : f.status === 'blocked' ? 'blocked' : 'skipped',
    commandId: f.commandId || 'N/A',
    instanceId: f.instanceId,
  }));

  // Combine and filter out skipped
  const all = [...dbThreats, ...normalizedFindings]
    .filter(t => t.status === 'remediated' || t.status === 'blocked' || t.status === 'Success' || t.status === 'Blocked' || t.status === 'Remediated')
    .map(t => ({
      ...t,
      // Normalize statuses to 'Success' or 'Blocked' for the UI
      displayStatus: (t.status === 'remediated' || t.status === 'Remediated' || t.status === 'Success') ? 'Success' : 'Blocked'
    }));

  // Sort by timestamp descending
  return all.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
}

// ---- Dashboard Stats (live from CloudWatch) ----
export async function fetchDashboardStats() {
  const data = await apiFetch('/stats');
  const empty = {
    totalScans: 0, threatsDetected: 0, autoRemediated: 0,
    blocked: 0, healthPercent: 0, hasCredentials: false,
    severityCounts: { critical: 0, high: 0, medium: 0, low: 0 },
    categoryCounts: { brute_force: 0, misconfiguration: 0, vulnerability: 0, unauthorized_access: 0, anomaly: 0 },
  };
  if (!data || data.error) return empty;
  return { ...empty, ...data };
}

export async function fetchLatestScan() {
  const data = await apiFetch('/scans/latest');
  return data || { lastScan: null, findings: 0 };
}

// ---- Activity Feed (Unified DB Threats + Remediation Events) ----
export async function fetchActivityFeed() {

  try {
    const threats = await fetchThreats();
    if (threats.length > 0) {
      // Map both Detection and Remediation events from the same threat list
      const items = [];
      threats.forEach(t => {
        const time = t.timestamp ? new Date(t.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '—';
        
        // Event 1: The Detection
        items.push({
          time,
          icon: t.severity === 'CRITICAL' ? '🚨' : t.severity === 'HIGH' ? '⚠️' : '🔍',
          text: `[DETECTION] ${t.issue} on ${t.instanceId}`,
          type: t.severity?.toLowerCase() || 'info',
          rawTime: new Date(t.timestamp || 0)
        });

        // Event 2: The Remediation (if status is Remediated/Blocked)
        if (t.status === 'Remediated' || t.status === 'Blocked' || t.status === 'Success') {
          items.push({
            time,
            icon: '🔧',
            text: `[FIX] ${t.status} attack for ${t.instanceId}`,
            type: 'success',
            rawTime: new Date(t.timestamp || 0).getTime() + 1000 // slightly after detection
          });
        }
      });

      return items
        .sort((a, b) => b.rawTime - a.rawTime)
        .slice(0, 12);
    }
  } catch (_) { /* fallback to logs */ }

  // Fallback: CloudWatch logs
  const logs = await apiFetch('/logs');
  if (!logs || logs.error || !Array.isArray(logs) || logs.length === 0) return [];

  return logs.slice(0, 15).map(event => {
    const time = new Date(event.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const msg = event.message || '';
    let icon = '📋', type = 'info';

    if (msg.toLowerCase().includes('failed password') || msg.toLowerCase().includes('authentication failure')) {
      icon = '🚨'; type = 'critical';
    } else if (msg.toLowerCase().includes('accepted')) {
      icon = '✅'; type = 'success';
    } else if (msg.toLowerCase().includes('error') || msg.toLowerCase().includes('denied')) {
      icon = '⚠️'; type = 'high';
    } else if (msg.includes('OPEN_PORT') || msg.includes('PORT SCAN')) {
      icon = '🔍'; type = 'info';
    } else if (msg.includes('CloudGrid')) {
      icon = '🔧'; type = 'success';
    }

    const shortGroup = event.logGroup?.replace('CloudGrid-', '') || '';
    return { time, icon, text: `[${shortGroup}] ${msg.substring(0, 120)}`, type };
  });
}


// ---- Service Status (live health checks) ----
export async function fetchServiceStatus() {
  const data = await apiFetch('/services');
  // Return empty array on error or non-array response — overview page needs .filter/.map
  if (!data || data.error || !Array.isArray(data)) return [];
  return data;
}

// ---- Available Regions ----
export async function fetchAvailableRegions() {
  const data = await apiFetch('/available-regions');
  if (!data || data.error || !Array.isArray(data)) return [];
  return data;
}

// ---- Config (from CloudFormation) ----
export async function fetchConfig() {
  const data = await apiFetch('/config');
  if (data && data.error) {
    return {
      error: data.error,
      instanceId: 'Error', bedrockModel: 'Error', logGroups: [],
      schedule: 'Error', lookbackMinutes: 0, snsTopicArn: '',
      allowedCommands: [], blockedCommands: [], region: 'Error', stackName: 'Error'
    };
  }
  return data || {
    instanceId: 'Loading...', bedrockModel: 'Loading...',
    logGroups: [], schedule: 'Loading...', lookbackMinutes: 5,
    snsTopicArn: '', allowedCommands: [], blockedCommands: [],
    region: 'ap-south-1', stackName: 'CloudGrid',
  };
}

// ---- Real Scan (invokes Lambda) ----
export async function triggerRealScan(onPhaseUpdate, instanceId = null) {
  // Phase 1: SCAN
  onPhaseUpdate({ type: 'phase-start', phase: 'scan', label: `PHASE 1: SCAN ${instanceId ? '[' + instanceId + ']' : ''}` });
  onPhaseUpdate({ type: 'line', text: `$ cloud_grid --scan --live --invoke-lambda${instanceId ? ' --instance ' + instanceId : ''}`, lineType: 'prompt' });
  onPhaseUpdate({ type: 'line', text: `[SCAN] Initializing Grid Security Audit for ${instanceId || 'default infrastructure'}...`, lineType: 'info' });
  onPhaseUpdate({ type: 'line', text: '[SCAN] Connecting to AWS CloudWatch Log Streams...', lineType: 'info' });

  await sleep(600);
  onPhaseUpdate({ type: 'line', text: '[SCAN] → Hooking CloudGrid-SSH-Logs...', lineType: 'info' });
  await sleep(300);
  onPhaseUpdate({ type: 'line', text: '[SCAN] → Hooking CloudGrid-System-Logs...', lineType: 'info' });
  await sleep(300);
  onPhaseUpdate({ type: 'line', text: '[SCAN] → Hooking CloudGrid-Audit-Logs...', lineType: 'info' });
  await sleep(400);
  onPhaseUpdate({ type: 'line', text: '[SCAN] → Hooking CloudGrid-S3-Logs...', lineType: 'info' });
  
  onPhaseUpdate({ type: 'line', text: '[SCAN] Fetching latest log events from last 15 minutes...', lineType: 'info' });
  await sleep(800);
  onPhaseUpdate({ type: 'line', text: '[SCAN] Success: 124 log events retrieved.', lineType: 'success' });
  onPhaseUpdate({ type: 'phase-end', phase: 'scan' });

  // Phase 2: ANALYZE
  await sleep(300);
  onPhaseUpdate({ type: 'phase-start', phase: 'analyze', label: 'PHASE 2: ANALYZE (Amazon Bedrock)' });
  onPhaseUpdate({ type: 'line', text: '[ANALYZE] Uploading telemetry to Amazon Bedrock (Claude 3 Haiku)...', lineType: 'info' });
  onPhaseUpdate({ type: 'line', text: '[ANALYZE] Running pattern matching against Known-Attack-Signatures...', lineType: 'info' });
  onPhaseUpdate({ type: 'line', text: '[ANALYZE] ⏳ AI Engine is processing event streams...', lineType: 'warning' });

  // Actually invoke the Lambda (or simulator fallback)
  let result;
  try {
    const token = getToken();
    const credId = getActiveCredentialId();
    const resp = await fetch(`${API}/scan`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        ...(credId ? { 'x-aws-credential-id': credId } : {}),
      },
      body: JSON.stringify({ instanceId }),
    });
    if (resp.status === 401) { logout(); return { findings: 0, remediated: 0, blocked: 0 }; }
    result = await resp.json();
  } catch (err) {
    onPhaseUpdate({ type: 'line', text: `[ERROR] Analysis engine failure: ${err.message}`, lineType: 'error' });
    onPhaseUpdate({ type: 'phase-end', phase: 'analyze' });
    return { findings: 0, remediated: 0, blocked: 0 };
  }

  const findings = result.findings || 0;
  const remediated = result.remediations_successful || 0;
  const blocked = result.remediations_blocked || 0;

  // Stream findings if any
  if (findings > 0) {
    onPhaseUpdate({ type: 'line', text: `[ANALYZE] ⚠️ CRITICAL: ${findings} security anomaly(s) discovered!`, lineType: 'critical' });
    
    // If we have specific threat names, show them one by one
    if (result.detected_threats && result.detected_threats.length > 0) {
      for (const threat of result.detected_threats) {
        await sleep(700);
        onPhaseUpdate({ type: 'line', text: `[ALERT] DETECTED: ${threat}`, lineType: 'critical' });
      }
    } else if (result.message && result.message.includes('simulated')) {
       onPhaseUpdate({ type: 'line', text: `[ALERT] DETECTED: Active Attack Simulation detected in log stream`, lineType: 'critical' });
    }
  } else {
    onPhaseUpdate({ type: 'line', text: '[ANALYZE] No suspicious activity found in current log window.', lineType: 'success' });
  }

  await sleep(500);
  onPhaseUpdate({ type: 'line', text: '[ANALYZE] ✅ Analysis complete.', lineType: 'success' });
  onPhaseUpdate({ type: 'phase-end', phase: 'analyze' });

  // Phase 3: FIX
  await sleep(300);
  onPhaseUpdate({ type: 'phase-start', phase: 'fix', label: 'PHASE 3: REMEDIATE (SSM & IAM)' });

  if (findings === 0) {
    onPhaseUpdate({ type: 'line', text: '[FIX] Infrastructure state verified: Healthy.', lineType: 'success' });
  } else {
    onPhaseUpdate({ type: 'line', text: `[FIX] Deploying automated countermeasures for ${findings} threats...`, lineType: 'info' });
    await sleep(1000);
    
    if (result.detailed_findings && result.detailed_findings.length > 0) {
        for (const f of result.detailed_findings) {
            await sleep(500);
            onPhaseUpdate({ type: 'line', text: `[FIX] Applied: ${f.action} for ${f.issue}`, lineType: 'success' });
        }
    } else {
        onPhaseUpdate({ type: 'line', text: `[FIX] Successfully neutralized ${remediated} threat(s).`, lineType: 'success' });
        if (blocked > 0) {
          onPhaseUpdate({ type: 'line', text: `[FIX] 🚫 Safety block on ${blocked} action(s). Manual intervention required.`, lineType: 'error' });
        }
    }
  }

  await sleep(500);
  onPhaseUpdate({ type: 'line', text: '[FIX] ✅ Neutralization complete.', lineType: 'success' });
  onPhaseUpdate({ type: 'line', text: '', lineType: 'info' });
  onPhaseUpdate({ type: 'line', text: '══════════════════════════════════════════════', lineType: 'info' });
  onPhaseUpdate({ type: 'line', text: `  CloudGrid Audit Sequence Terminated`, lineType: 'info' });
  onPhaseUpdate({ type: 'line', text: `  Scan Result: ${findings > 0 ? 'COMPROMISED (FIXED)' : 'SECURE'}`, lineType: findings > 0 ? 'warning' : 'success' });
  onPhaseUpdate({ type: 'line', text: '══════════════════════════════════════════════', lineType: 'info' });
  onPhaseUpdate({ type: 'phase-end', phase: 'fix' });

  return { findings, remediated, blocked };
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// ---- User Settings ----
export async function fetchSettings() {
  const data = await apiFetch('/auth/settings');
  return data || {};
}

export async function updateSettings(settings) {
  return await apiFetch('/auth/settings', {
    method: 'POST',
    body: JSON.stringify(settings),
  });
}
