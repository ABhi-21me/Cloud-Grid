/* ============================================
   REMEDIATION PAGE — AWS Console Style (Live)
   ============================================ */
import { fetchRemediationLogs } from '../data.js';

export async function renderRemediation() {
  const remediationLogs = await fetchRemediationLogs();

  const successCount = remediationLogs.filter(r => r.displayStatus === 'Success').length;
  const blockedCount = remediationLogs.filter(r => r.displayStatus === 'Blocked').length;

  return `
    <div class="page-container">
      <div class="page-header">
        <h1>Remediation History</h1>
        <p>Log of all automated remediation actions executed by Cloud Grid (live from CloudWatch)</p>
      </div>

      <!-- Summary Cards -->
      <div class="grid-3" style="margin-bottom: var(--space-6);">
        <div class="stat-card">
          <div class="stat-card-header">
            <div class="stat-card-icon" style="background: var(--success-bg); color: var(--success);">✅</div>
          </div>
          <div class="stat-card-value" style="color: var(--success);">${successCount}</div>
          <div class="stat-card-label">Successful</div>
        </div>
        <div class="stat-card">
          <div class="stat-card-header">
            <div class="stat-card-icon" style="background: var(--critical-bg); color: var(--critical);">🚫</div>
          </div>
          <div class="stat-card-value" style="color: var(--error);">${blockedCount}</div>
          <div class="stat-card-label">Blocked by Safety</div>
        </div>
        <div class="stat-card">
          <div class="stat-card-header">
            <div class="stat-card-icon" style="background: var(--info-bg); color: var(--info);">📊</div>
          </div>
          <div class="stat-card-value">${remediationLogs.length}</div>
          <div class="stat-card-label">Total Actions</div>
        </div>
      </div>

      ${remediationLogs.length === 0 ? `
        <div class="aws-panel">
          <div class="aws-panel-body" style="text-align: center; padding: var(--space-8);">
            <div style="font-size: 2rem; margin-bottom: var(--space-3);">📋</div>
            <div style="font-weight: 600; color: var(--text-primary); margin-bottom: var(--space-2);">No Remediation Actions Yet</div>
            <div style="font-size: var(--text-sm); color: var(--text-muted);">Remediation logs will appear here once the Lambda detects and fixes threats.</div>
          </div>
        </div>
      ` : `
        <!-- Remediation Table -->
        <div class="aws-panel" style="margin-bottom: var(--space-8);">
          <div class="aws-panel-header">
            <h3>Action Log</h3>
            <span class="badge badge-info">${remediationLogs.length} entries</span>
          </div>
          <div style="overflow-x: auto;">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Severity</th>
                  <th>Issue</th>
                  <th>Command</th>
                  <th>Status</th>
                  <th>Command ID</th>
                </tr>
              </thead>
              <tbody>
                ${remediationLogs.map((log, i) => renderRemediationRow(log, i)).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Timeline View -->
        <div class="aws-panel">
          <div class="aws-panel-header">
            <h3>Timeline</h3>
          </div>
          <div class="aws-panel-body">
            <div style="position: relative; padding-left: var(--space-8);">
              <div style="position: absolute; left: 15px; top: 0; bottom: 0; width: 2px; background: var(--border-color);"></div>
              ${remediationLogs.map((log, i) => renderTimelineItem(log, i)).join('')}
            </div>
          </div>
        </div>
      `}
    </div>
  `;
}

function renderRemediationRow(log, index) {
  const time = new Date(log.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  const statusBadge = log.displayStatus === 'Success' 
    ? '<span class="badge badge-success">✓ Success</span>'
    : '<span class="badge badge-error">✕ Blocked</span>';

  return `
    <tr>
      <td style="font-family: var(--font-mono); font-size: var(--text-xs); white-space: nowrap;">${time}</td>
      <td><span class="badge badge-${log.severity.toLowerCase()}">${log.severity}</span></td>
      <td style="max-width: 250px;">
        <div style="font-size: var(--text-sm); color: var(--text-primary); font-weight: 500;" class="truncate">${log.issue}</div>
      </td>
      <td style="max-width: 200px;">
        <code style="font-size: var(--text-xs); color: var(--text-link); background: var(--bg-well); padding: 2px 6px; border-radius: var(--radius-sm); border: 1px solid var(--border-divider); display: inline-block; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
          ${log.command || 'N/A'}
        </code>
      </td>
      <td>${statusBadge}</td>
      <td style="font-family: var(--font-mono); font-size: var(--text-xs); color: var(--text-muted);">${log.commandId}</td>
    </tr>
  `;
}

function renderTimelineItem(log, index) {
  const time = new Date(log.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  const dotColor = log.displayStatus === 'Success' ? '#1D8102' : '#D13212';

  return `
    <div style="position: relative; padding-bottom: var(--space-5);">
      <div style="position: absolute; left: -25px; top: 4px; width: 12px; height: 12px; border-radius: 50%; background: ${dotColor}; border: 2px solid var(--bg-primary);"></div>
      <div class="card" style="margin-left: var(--space-4); padding: var(--space-4);">
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: var(--space-2);">
          <div style="display: flex; align-items: center; gap: var(--space-2);">
            <span class="badge badge-${log.severity.toLowerCase()}">${log.severity}</span>
            <span style="font-size: var(--text-xs); font-family: var(--font-mono); color: var(--text-muted);">${time}</span>
          </div>
          <span class="badge ${log.displayStatus === 'Success' ? 'badge-success' : 'badge-error'}">${log.displayStatus === 'Success' ? '✓ ' : '✕ '}${log.displayStatus}</span>
        </div>
        <div style="font-size: var(--text-sm); color: var(--text-primary); font-weight: 500; margin-bottom: var(--space-2);">${log.issue}</div>
        ${log.command ? `<code style="font-size: var(--text-xs); font-family: var(--font-mono); color: var(--text-link);">$ ${log.command}</code>` : ''}
      </div>
    </div>
  `;
}
