/* ============================================
   THREATS PAGE — AWS Console Style (DB-backed)
   ============================================ */
import { fetchThreats } from '../data.js';

export async function renderThreats() {
  const findings = await fetchThreats();

  // Collect unique instances for filter dropdown
  const instanceMap = {};
  findings.forEach(f => {
    if (f.instanceId && !instanceMap[f.instanceId]) {
      instanceMap[f.instanceId] = f.instanceName || f.instanceId;
    }
  });

  return `
    <div class="page-container" id="threats-page">
      <div class="page-header">
        <h1>Threat Analysis</h1>
        <p>AI-detected security findings stored in Cloud Grid database (live from simulator & Lambda)</p>
      </div>

      <!-- Filter Bar -->
      <div class="filter-bar" style="margin-bottom: var(--space-4); flex-wrap: wrap; gap: var(--space-2);">
        <span style="font-size: var(--text-xs); color: var(--text-muted); font-weight: 700; margin-right: var(--space-2); text-transform: uppercase;">Severity:</span>
        <button class="filter-chip active" data-filter="all" onclick="window.filterThreats('all')">All (${findings.length})</button>
        <button class="filter-chip" data-filter="CRITICAL" onclick="window.filterThreats('CRITICAL')">Critical (${findings.filter(f=>f.severity==='CRITICAL').length})</button>
        <button class="filter-chip" data-filter="HIGH" onclick="window.filterThreats('HIGH')">High (${findings.filter(f=>f.severity==='HIGH').length})</button>
        <button class="filter-chip" data-filter="MEDIUM" onclick="window.filterThreats('MEDIUM')">Medium (${findings.filter(f=>f.severity==='MEDIUM').length})</button>
        <button class="filter-chip" data-filter="LOW" onclick="window.filterThreats('LOW')">Low (${findings.filter(f=>f.severity==='LOW').length})</button>

        <!-- Instance Filter -->
        ${Object.keys(instanceMap).length > 0 ? `
          <span style="font-size: var(--text-xs); color: var(--text-muted); font-weight: 700; margin-left: var(--space-4); text-transform: uppercase;">Instance:</span>
          <select id="instance-filter" onchange="window.filterByInstance(this.value)" style="
            appearance: none; -webkit-appearance: none;
            background-color: var(--bg-well); border: 1px solid var(--border-divider);
            color: var(--text-primary); font-size: var(--text-xs); font-family: var(--font-mono);
            padding: 4px 28px 4px 10px; border-radius: var(--radius-sm); outline: none; cursor: pointer;
          ">
            <option value="all">All Instances</option>
            ${Object.entries(instanceMap).map(([id, name]) =>
              `<option value="${id}">${name} (${id})</option>`
            ).join('')}
          </select>
        ` : ''}
      </div>

      ${findings.length === 0 ? `
        <div class="aws-panel">
          <div class="aws-panel-body" style="text-align: center; padding: var(--space-8);">
            <div style="font-size: 2rem; margin-bottom: var(--space-3);">✅</div>
            <div style="font-weight: 600; color: var(--success); margin-bottom: var(--space-2);">No Threats in Database</div>
            <div style="font-size: var(--text-sm); color: var(--text-muted);">Run the attack simulator or a manual scan to populate threats.</div>
          </div>
        </div>
      ` : `
        <!-- Threats Table -->
        <div class="table-wrapper">
          <table class="data-table" id="threats-table">
            <thead>
              <tr>
                <th>Severity</th>
                <th>Instance</th>
                <th>Issue</th>
                <th>Category</th>
                <th>Status</th>
                <th>Time</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              ${findings.map((f, i) => renderThreatRow(f, i)).join('')}
            </tbody>
          </table>
        </div>
      `}
    </div>
  `;
}

function renderThreatRow(finding, index) {
  const badgeClass = `badge-${finding.severity.toLowerCase()}`;
  const statusBadge = getStatusBadge(finding.status);
  const time = finding.timestamp
    ? new Date(finding.timestamp).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '—';

  return `
    <tr class="threat-row" data-severity="${finding.severity}" data-instance="${finding.instanceId || ''}">
      <td><span class="badge ${badgeClass}">${finding.severity}</span></td>
      <td style="min-width: 160px;">
        <div style="font-family: var(--font-mono); font-size: var(--text-xs); color: var(--text-primary); font-weight: 600; cursor: pointer;"
             onclick="window.navigateTo('instances')" title="Go to Instances">
          ${finding.instanceId || 'i-unknown'}
        </div>
        <div style="font-size: var(--text-xs); color: var(--text-muted); margin-top: 2px;">
          ${finding.instanceName || '—'}
        </div>
      </td>
      <td style="max-width: 280px;">
        <div style="font-weight: 600; color: var(--text-primary); font-size: var(--text-sm);">${finding.issue}</div>
      </td>
      <td>
        <span style="font-size: var(--text-xs); color: var(--text-muted); font-family: var(--font-mono); background: var(--bg-well); padding: 2px 8px; border-radius: var(--radius-sm); border: 1px solid var(--border-divider);">
          ${finding.category || '—'}
        </span>
      </td>
      <td>${statusBadge}</td>
      <td style="font-family: var(--font-mono); font-size: var(--text-xs); color: var(--text-muted); white-space: nowrap;">${time}</td>
      <td>
        <button class="btn btn-sm btn-link" onclick="window.toggleThreatDetail('${finding.id}')">
          ▸ Expand
        </button>
      </td>
    </tr>
    <tr class="threat-detail-row" id="detail-${finding.id}" style="display: none;">
      <td colspan="7" style="padding: 0;">
        <div style="padding: var(--space-5); background: var(--bg-well); border-left: 3px solid ${getSeverityColor(finding.severity)};">
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-5);">
            <div>
              <div style="font-size: var(--text-xs); color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: var(--space-2); font-weight: 700;">Evidence / Raw Log</div>
              <div style="font-family: var(--font-mono); font-size: var(--text-xs); color: var(--text-primary); background: var(--bg-card); padding: var(--space-3); border-radius: var(--radius-md); border: 1px solid var(--border-divider); word-break: break-all;">${finding.evidence || 'N/A'}</div>
            </div>
            <div>
              <div style="font-size: var(--text-xs); color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: var(--space-2); font-weight: 700;">Remediation Action</div>
              <div style="font-size: var(--text-sm); color: var(--text-secondary); margin-bottom: var(--space-3);">${finding.action || 'N/A'}</div>
              ${finding.command ? `
                <div style="font-size: var(--text-xs); color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: var(--space-2); font-weight: 700;">Command Executed</div>
                <div style="font-family: var(--font-mono); font-size: var(--text-xs); background: #1A1D21; color: #27c93f; padding: var(--space-3); border-radius: var(--radius-md); word-break: break-all;">$ ${finding.command}</div>
              ` : '<div style="font-size: var(--text-xs); color: var(--text-muted);">No command — monitoring only</div>'}
              <div style="margin-top: var(--space-3); font-size: var(--text-xs); color: var(--text-muted);">Source: <code>${finding.source || 'manual'}</code></div>
            </div>
          </div>
        </div>
      </td>
    </tr>
  `;
}

function getSeverityColor(severity) {
  const map = { CRITICAL: '#D13212', HIGH: '#FF9900', MEDIUM: '#F2C94C', LOW: '#1D8102' };
  return map[severity] || '#0073BB';
}

function getStatusBadge(status) {
  switch ((status || '').toLowerCase()) {
    case 'remediated': return '<span class="badge badge-success">✓ Remediated</span>';
    case 'blocked':    return '<span class="badge badge-error">✕ Blocked</span>';
    case 'skipped':    return '<span class="badge badge-info">⊘ Skipped</span>';
    case 'detected':   return '<span class="badge badge-warning">⚠ Detected</span>';
    default:           return '<span class="badge badge-info">— Pending</span>';
  }
}

// ── Global handlers ─────────────────────────────────────────
window.filterThreats = function(severity) {
  const rows = document.querySelectorAll('.threat-row');
  const chips = document.querySelectorAll('.filter-chip');
  const instanceFilter = document.getElementById('instance-filter')?.value || 'all';

  chips.forEach(c => c.classList.remove('active'));
  document.querySelector(`[data-filter="${severity}"]`)?.classList.add('active');

  rows.forEach(row => {
    const sevMatch = severity === 'all' || row.dataset.severity === severity;
    const instMatch = instanceFilter === 'all' || row.dataset.instance === instanceFilter;
    const show = sevMatch && instMatch;
    row.style.display = show ? '' : 'none';
    const detailRow = row.nextElementSibling;
    if (detailRow?.classList.contains('threat-detail-row')) {
      detailRow.style.display = 'none';
    }
  });
};

window.filterByInstance = function(instanceId) {
  const rows = document.querySelectorAll('.threat-row');
  const chips = document.querySelectorAll('.filter-chip');
  const activeSev = [...chips].find(c => c.classList.contains('active'))?.dataset.filter || 'all';

  rows.forEach(row => {
    const sevMatch = activeSev === 'all' || row.dataset.severity === activeSev;
    const instMatch = instanceId === 'all' || row.dataset.instance === instanceId;
    const show = sevMatch && instMatch;
    row.style.display = show ? '' : 'none';
    const detailRow = row.nextElementSibling;
    if (detailRow?.classList.contains('threat-detail-row')) {
      detailRow.style.display = 'none';
    }
  });
};

window.toggleThreatDetail = function(id) {
  const detail = document.getElementById(`detail-${id}`);
  if (detail) {
    const isVisible = detail.style.display !== 'none';
    detail.style.display = isVisible ? 'none' : 'table-row';
    const btn = detail.previousElementSibling?.querySelector('.btn');
    if (btn) btn.textContent = isVisible ? '▸ Expand' : '▾ Collapse';
  }
};
