/* ============================================
   CLOUD GRID — LIVE AWS DATA LAYER
   Fetches real data from Express API backend
   With JWT Authentication
   ============================================ */
import { getToken, logout } from './auth.js';

const API = '/api';

const API_CACHE = new Map();
const CACHE_TTL = 15000; // 15 seconds cache for instant tab switching

async function apiFetch(path, options = {}) {
  const cacheKey = `${path}-${JSON.stringify(options.body || {})}`;
  
  // Return cached data if valid
  if (options.method !== 'POST' && API_CACHE.has(cacheKey)) {
    const cached = API_CACHE.get(cacheKey);
    if (Date.now() - cached.timestamp < CACHE_TTL) {
      return cached.data;
    }
  }

  try {
    const token = getToken();
    const resp = await fetch(`${API}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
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
    
    // Save to cache for GET requests
    if (options.method !== 'POST') {
      API_CACHE.set(cacheKey, { data, timestamp: Date.now() });
    }
    
    return data;
  } catch (err) {
    console.error(`[CloudGrid API] ${path} failed:`, err);
    return { error: err.message };
  }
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
    blocked: 0, healthPercent: 100,
    severityCounts: { critical: 0, high: 0, medium: 0, low: 0 },
    categoryCounts: { brute_force: 0, misconfiguration: 0, vulnerability: 0, unauthorized_access: 0, anomaly: 0 },
  };
  if (!data || data.error) return empty;
  return { ...empty, ...data };
}

// ---- Activity Feed (Unified DB Threats + Remediation Events) ----
export async function fetchActivityFeed() {
  const offline = [{ time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }), icon: '✅', text: 'System online — no recent activity', type: 'info' }];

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
  if (!logs || logs.error || !Array.isArray(logs) || logs.length === 0) return offline;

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
  onPhaseUpdate({ type: 'line', text: `[SCAN] Invoking CloudGridAnalyzer Lambda for ${instanceId || 'default infrastructure'}...`, lineType: 'info' });
  onPhaseUpdate({ type: 'line', text: '[SCAN] Fetching live logs from CloudWatch...', lineType: 'info' });

  await sleep(500);
  onPhaseUpdate({ type: 'line', text: '[SCAN] → CloudGrid-SSH-Logs', lineType: 'info' });
  onPhaseUpdate({ type: 'line', text: '[SCAN] → CloudGrid-System-Logs', lineType: 'info' });
  onPhaseUpdate({ type: 'line', text: '[SCAN] → CloudGrid-Audit-Logs', lineType: 'info' });
  onPhaseUpdate({ type: 'phase-end', phase: 'scan' });

  // Phase 2: ANALYZE
  await sleep(300);
  onPhaseUpdate({ type: 'phase-start', phase: 'analyze', label: 'PHASE 2: ANALYZE (Amazon Bedrock)' });
  onPhaseUpdate({ type: 'line', text: '[ANALYZE] Sending logs to Amazon Bedrock (Claude 3 Haiku)...', lineType: 'info' });
  onPhaseUpdate({ type: 'line', text: '[ANALYZE] ⏳ Waiting for AI response...', lineType: 'warning' });

  // Actually invoke the Lambda
  let result;
  try {
    const token = getToken();
    const resp = await fetch(`${API}/scan`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ instanceId }),
    });
    if (resp.status === 401) { logout(); return { findings: 0, remediated: 0, blocked: 0 }; }
    result = await resp.json();
  } catch (err) {
    onPhaseUpdate({ type: 'line', text: `[ERROR] Lambda invocation failed: ${err.message}`, lineType: 'error' });
    onPhaseUpdate({ type: 'phase-end', phase: 'analyze' });
    return { findings: 0, remediated: 0, blocked: 0 };
  }

  const findings = result.findings || 0;
  const remediated = result.remediations_successful || 0;
  const blocked = result.remediations_blocked || 0;

  onPhaseUpdate({ type: 'line', text: `[ANALYZE] Bedrock responded — ${findings} finding(s) detected`, lineType: findings > 0 ? 'warning' : 'success' });
  
  if (result.detected_threats && result.detected_threats.length > 0) {
    result.detected_threats.forEach(threat => {
      onPhaseUpdate({ type: 'line', text: `[THREAT] ${threat}`, lineType: 'critical' });
    });
  }

  onPhaseUpdate({ type: 'line', text: '[ANALYZE] ✅ Phase 2 complete', lineType: 'success' });
  onPhaseUpdate({ type: 'phase-end', phase: 'analyze' });

  // Phase 3: FIX
  await sleep(300);
  onPhaseUpdate({ type: 'phase-start', phase: 'fix', label: 'PHASE 3: FIX (SSM Run Command)' });

  if (findings === 0) {
    onPhaseUpdate({ type: 'line', text: '[FIX] No issues to remediate — infrastructure is healthy ✅', lineType: 'success' });
  } else {
    onPhaseUpdate({ type: 'line', text: `[FIX] Attempted ${findings} remediation(s) via SSM`, lineType: 'info' });
    onPhaseUpdate({ type: 'line', text: `[FIX] ✅ Successful: ${remediated}`, lineType: 'success' });
    if (blocked > 0) {
      onPhaseUpdate({ type: 'line', text: `[FIX] 🚫 Blocked by safety: ${blocked}`, lineType: 'error' });
    }
  }

  onPhaseUpdate({ type: 'line', text: '[FIX] ✅ Phase 3 complete', lineType: 'success' });
  onPhaseUpdate({ type: 'line', text: '', lineType: 'info' });
  onPhaseUpdate({ type: 'line', text: '══════════════════════════════════════════════', lineType: 'info' });
  onPhaseUpdate({ type: 'line', text: `  Cloud_Grid Live Scan Complete`, lineType: 'info' });
  onPhaseUpdate({ type: 'line', text: `  Findings: ${findings} | Remediated: ${remediated} | Blocked: ${blocked}`, lineType: 'info' });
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
