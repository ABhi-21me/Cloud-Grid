/* ============================================
   OVERVIEW PAGE — Professional AWS Ops Command Style
   ============================================ */
import { fetchCredentials, fetchDashboardStats, fetchActivityFeed, fetchServiceStatus } from '../data.js';
import { escapeHTML } from '../utils/security.js';

export async function renderOverview() {
  const [credentials, stats, activity, services] = await Promise.all([
    fetchCredentials(),
    fetchDashboardStats(),
    fetchActivityFeed(),
    fetchServiceStatus(),
  ]);

  const healthyCount = services.filter(s => s.status === 'healthy').length;
  const notConfiguredCount = services.filter(s => s.status === 'not_configured').length;
  const allHealthy = (healthyCount + notConfiguredCount) === services.length;

  // 1. Connection check:
  // Reuses the EXACT SAME credentials list signal that the sidebar account selector uses.
  const isConnected = Array.isArray(credentials) && credentials.length > 0;
  const totalThreats = Object.values(stats.severityCounts || {}).reduce((a, b) => a + b, 0) || (stats.threatsDetected || 0);

  // 2. Safety Rating Calculation Logic:
  let safetyRatingDisplay = 'N/A';
  let safetySubtitle = 'No account connected';
  let safetyPercentValue = 0;
  let safetyColor = '#9aa3ac';

  if (!isConnected) {
    safetyRatingDisplay = 'N/A';
    safetySubtitle = 'No account connected';
    safetyPercentValue = 0;
    safetyColor = '#9aa3ac';
  } else {
    const remediatedThreats = (stats.autoRemediated || 0) + (stats.blocked || 0);

    if (totalThreats === 0) {
      // EXPLICIT LOGIC:
      // When zero threats are detected across connected AWS resources, 
      // 0/0 division is avoided and 100% is explicitly shown representing a clean/safe posture.
      safetyRatingDisplay = '100%';
      safetySubtitle = 'Zero threats detected';
      safetyPercentValue = 100;
      safetyColor = '#1d8102';
    } else {
      // Live dynamic safety rating: (remediatedThreats / totalThreats) * 100
      // Dynamically moves up/down as threats are detected or remediated.
      const rawPercent = (remediatedThreats / totalThreats) * 100;
      const safetyRating = Math.min(100, Math.max(0, Math.round(rawPercent)));
      
      safetyRatingDisplay = `${safetyRating}%`;
      safetySubtitle = `${remediatedThreats} of ${totalThreats} remediated`;
      safetyPercentValue = safetyRating;
      safetyColor = safetyRating >= 70 ? '#1d8102' : safetyRating >= 40 ? '#FF9900' : '#d13212';
    }
  }

  return `
    <style>
      @keyframes barGrow { from { width: 0; } to { width: var(--bar-w); } }
      @keyframes countUp { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
      .stat-card { animation: countUp 0.35s ease both; }
      .stat-card:nth-child(1) { animation-delay: 0.05s; }
      .stat-card:nth-child(2) { animation-delay: 0.1s; }
      .stat-card:nth-child(3) { animation-delay: 0.15s; }
      .stat-card:nth-child(4) { animation-delay: 0.2s; }
      .cat-bar-fill { animation: barGrow 0.7s cubic-bezier(0.4,0,0.2,1) both; }
      .cat-bar-fill:nth-child(1) { animation-delay: 0.1s; }
      .cat-bar-fill:nth-child(2) { animation-delay: 0.15s; }
      .cat-bar-fill:nth-child(3) { animation-delay: 0.2s; }
      .cat-bar-fill:nth-child(4) { animation-delay: 0.25s; }
      .cat-bar-fill:nth-child(5) { animation-delay: 0.3s; }
      .ov-table tr:hover td { background: #f8f9fa; }
    </style>

    <div style="display:flex;flex-direction:column;gap:20px;" class="animate-fade-in">

      <!-- ── Stat Cards Row ────────────────────────────────────── -->
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:14px;">

        <!-- Total Scans -->
        <div class="stat-card" style="background:#fff;border:1px solid #e1e4e8;border-top:3px solid #0073bb;padding:16px 20px;display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;">
            <span style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.09em;color:#68707c;">Total Scans</span>
            <div style="width:28px;height:28px;background:#e8f4fc;display:flex;align-items:center;justify-content:center;">
              <span class="material-symbols-outlined" style="font-size:15px;color:#0073bb;" data-icon="radar">radar</span>
            </div>
          </div>
          <div>
            <div style="font-size:32px;font-weight:800;color:#16191f;font-family:'JetBrains Mono',monospace;line-height:1;">${(stats.totalScans || 0).toLocaleString()}</div>
            <div style="font-size:11px;color:#68707c;margin-top:4px;">Across monitored resources</div>
          </div>
        </div>

        <!-- Threats Detected -->
        <div class="stat-card" style="background:#fff;border:1px solid #e1e4e8;border-top:3px solid #d13212;padding:16px 20px;display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;">
            <span style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.09em;color:#68707c;">Threats Detected</span>
            <div style="width:28px;height:28px;background:#fcebe8;display:flex;align-items:center;justify-content:center;">
              <span class="material-symbols-outlined" style="font-size:15px;color:#d13212;" data-icon="security_update_warning">security_update_warning</span>
            </div>
          </div>
          <div>
            <div style="font-size:32px;font-weight:800;color:#d13212;font-family:'JetBrains Mono',monospace;line-height:1;">${stats.threatsDetected || 0}</div>
            <div style="font-size:11px;color:#68707c;margin-top:4px;">${stats.severityCounts?.critical || 0} critical &bull; ${stats.severityCounts?.high || 0} high</div>
          </div>
        </div>

        <!-- Remediations -->
        <div class="stat-card" style="background:#fff;border:1px solid #e1e4e8;border-top:3px solid #FF9900;padding:16px 20px;display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;">
            <span style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.09em;color:#68707c;">Remediations</span>
            <div style="width:28px;height:28px;background:#fff3cd;display:flex;align-items:center;justify-content:center;">
              <span class="material-symbols-outlined" style="font-size:15px;color:#FF9900;" data-icon="auto_fix_high">auto_fix_high</span>
            </div>
          </div>
          <div>
            <div style="font-size:32px;font-weight:800;color:#16191f;font-family:'JetBrains Mono',monospace;line-height:1;">${stats.autoRemediated || 0}</div>
            <div style="font-size:11px;color:#68707c;margin-top:4px;">${stats.threatsDetected > 0 ? Math.round((stats.autoRemediated / stats.threatsDetected) * 100) : 0}% automated resolution</div>
          </div>
        </div>

        <!-- Overall Health / Safety Rating -->
        <div class="stat-card" style="background:#fff;border:1px solid #e1e4e8;border-top:3px solid ${safetyColor};padding:16px 20px;display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;">
            <span style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.09em;color:#68707c;">Overall Health</span>
            <div style="width:28px;height:28px;background:${!isConnected ? '#f2f3f3' : '#ebf6ea'};display:flex;align-items:center;justify-content:center;">
              <span class="material-symbols-outlined" style="font-size:15px;color:${safetyColor};" data-icon="verified_user">verified_user</span>
            </div>
          </div>
          <div>
            <div style="font-size:32px;font-weight:800;color:${safetyColor};font-family:'JetBrains Mono',monospace;line-height:1;">${safetyRatingDisplay}</div>
            ${!isConnected
              ? `<div style="font-size:11px;color:#9aa3ac;margin-top:4px;">${safetySubtitle}</div>`
              : `<div style="display:flex;align-items:center;gap:6px;margin-top:6px;">
                  <div style="flex:1;height:3px;background:#e1e4e8;overflow:hidden;">
                    <div style="height:100%;width:${safetyPercentValue}%;background:${safetyColor};transition:width 1s ease;"></div>
                  </div>
                  <span style="font-size:10px;color:#68707c;">${safetySubtitle}</span>
                </div>`
            }
          </div>
        </div>

      </div>

      <!-- ── Middle Row: Donut + Category Bars ─────────────────── -->
      <div style="display:grid;grid-template-columns:340px 1fr;gap:14px;">

        <!-- Threat Severity Donut -->
        <div style="background:#fff;border:1px solid #e1e4e8;">
          <div style="padding:12px 16px;border-bottom:1px solid #eaeded;display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:12px;font-weight:700;color:#16191f;text-transform:uppercase;letter-spacing:0.05em;">Severity Breakdown</span>
            <span style="font-size:10px;font-family:'JetBrains Mono',monospace;color:#68707c;">${totalThreats} total</span>
          </div>
          <div style="padding:20px;display:flex;flex-direction:column;align-items:center;">
            <div style="position:relative;width:160px;height:160px;margin-bottom:20px;">
              <svg style="width:100%;height:100%;transform:rotate(-90deg);" viewBox="0 0 100 100">
                <circle cx="50" cy="50" fill="transparent" r="38" stroke="#f1f5f9" stroke-width="14"></circle>
                ${renderDonutSegments(stats.severityCounts)}
              </svg>
              <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;">
                <span style="font-size:28px;font-weight:800;color:#16191f;font-family:'JetBrains Mono',monospace;line-height:1;">${totalThreats}</span>
                <span style="font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#9aa3ac;margin-top:2px;">THREATS</span>
              </div>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px 24px;width:100%;">
              ${[
                { key: 'critical', color: '#d13212', label: 'Critical' },
                { key: 'high',     color: '#FF9900', label: 'High' },
                { key: 'medium',   color: '#f5b800', label: 'Medium' },
                { key: 'low',      color: '#1d8102', label: 'Low' },
              ].map(({ key, color, label }) => `
                <div style="display:flex;align-items:center;gap:6px;">
                  <span style="width:8px;height:8px;background:${color};flex-shrink:0;"></span>
                  <span style="font-size:11px;color:#414750;flex:1;">${label}</span>
                  <span style="font-size:12px;font-weight:700;color:#16191f;font-family:'JetBrains Mono',monospace;">${stats.severityCounts?.[key] || 0}</span>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <!-- Threats by Category -->
        <div style="background:#fff;border:1px solid #e1e4e8;">
          <div style="padding:12px 16px;border-bottom:1px solid #eaeded;display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:12px;font-weight:700;color:#16191f;text-transform:uppercase;letter-spacing:0.05em;">Threats by Category</span>
            <div style="display:flex;align-items:center;gap:5px;">
              <span style="width:6px;height:6px;border-radius:50%;background:#1d8102;animation:pulse 2s infinite;display:inline-block;"></span>
              <span style="font-size:10px;color:#68707c;font-family:'JetBrains Mono',monospace;">LIVE</span>
            </div>
          </div>
          <div style="padding:16px;">
            ${renderCategoryGrid(stats.categoryCounts)}
          </div>
        </div>

      </div>

      <!-- ── Bottom Row: Activity + Service Health ──────────────── -->
      <div style="display:grid;grid-template-columns:1fr 320px;gap:14px;">

        <!-- Recent Activity Table -->
        <div style="background:#fff;border:1px solid #e1e4e8;overflow:hidden;">
          <div style="padding:12px 16px;border-bottom:1px solid #eaeded;display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:12px;font-weight:700;color:#16191f;text-transform:uppercase;letter-spacing:0.05em;">Recent Activity</span>
            <button style="font-size:11px;color:#0073bb;background:none;border:none;cursor:pointer;font-weight:600;">View all logs →</button>
          </div>
          <table class="ov-table" style="width:100%;border-collapse:collapse;font-size:12px;">
            <thead>
              <tr style="background:#f8f9fa;border-bottom:1px solid #eaeded;">
                <th style="padding:8px 16px;text-align:left;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#68707c;font-family:'JetBrains Mono',monospace;">Time</th>
                <th style="padding:8px 16px;text-align:left;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#68707c;">Event</th>
                <th style="padding:8px 16px;text-align:left;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#68707c;">Severity</th>
                <th style="padding:8px 16px;text-align:left;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#68707c;">Status</th>
              </tr>
            </thead>
            <tbody>
              ${renderActivityRows(activity)}
            </tbody>
          </table>
        </div>

        <!-- Service Health Panel -->
        <div style="background:#fff;border:1px solid #e1e4e8;display:flex;flex-direction:column;">
          <div style="padding:12px 16px;border-bottom:1px solid #eaeded;display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:12px;font-weight:700;color:#16191f;text-transform:uppercase;letter-spacing:0.05em;">Service Health</span>
            <span style="font-size:9px;font-weight:700;padding:2px 8px;border:1px solid;${allHealthy ? 'background:#ebf6ea;color:#1d8102;border-color:#a9d49a;' : 'background:#fcebe8;color:#d13212;border-color:#f5bcae;'}">
              ${allHealthy ? 'ALL HEALTHY' : 'DEGRADED'}
            </span>
          </div>
          <div style="padding:8px;display:flex;flex-direction:column;gap:4px;flex:1;">
            ${renderServiceHealthList(services)}
          </div>
        </div>

      </div>
    </div>
  `;
}

function renderDonutSegments(counts) {
  if (!counts) return '';
  const total = Object.values(counts).reduce((a, v) => a + v, 0);
  if (total === 0) return '<circle cx="50" cy="50" fill="transparent" r="38" stroke="#F1F5F9" stroke-width="14"></circle>';
  
  const circumference = 2 * Math.PI * 38; // ~238.76
  const colors = {
    critical: '#D13212',
    high:     '#FF9900',
    medium:   '#F5B800',
    low:      '#248814'
  };
  
  let offset = 0;
  let segments = '';

  const order = ['critical', 'high', 'medium', 'low'];
  for (const key of order) {
    const count = counts[key] || 0;
    if (count === 0) continue;
    const percent = count / total;
    const strokeLen = percent * circumference;
    const gap = circumference - strokeLen;
    const rotation = (offset / circumference) * 360;
    
    segments += `
      <circle 
        cx="50" cy="50" fill="transparent" r="38" 
        stroke="${colors[key]}" 
        stroke-dasharray="${strokeLen} ${gap}" 
        stroke-dashoffset="0"
        stroke-width="14" 
        stroke-linecap="butt"
        style="transform: rotate(${rotation}deg); transform-origin: 50px 50px;" 
      />`;
    offset += strokeLen;
  }
  return segments;
}

function renderCategoryGrid(categoryCounts) {
  const categories = [
    { key: 'brute_force', label: 'Brute Force / SSH' },
    { key: 'misconfiguration', label: 'Misconfiguration' },
    { key: 'vulnerability', label: 'Software Vulnerabilities' },
    { key: 'unauthorized_access', label: 'Unauthorized Access' },
    { key: 'anomaly', label: 'Behavioral Anomaly' },
    { key: 'data_breach', label: 'Data Exfiltration / Breach' },
    { key: 'data_destruction', label: 'Data Destruction / Ransom' },
    { key: 'defense_evasion', label: 'Defense Evasion' }
  ];

  const counts = categoryCounts || {};

  return `
    <div style="display:grid;grid-template-columns:repeat(4, 1fr);gap:12px;">
      ${categories.map(cat => {
        const count = counts[cat.key] || 0;
        const countColor = count === 0 ? '#9aa3ac' : '#16191f';
        return `
          <div style="background:#fff;border:1px solid #e1e4e8;border-radius:12px;padding:16px;box-shadow:none;display:flex;flex-direction:column;justify-content:space-between;gap:8px;">
            <span style="font-size:13px;color:#68707c;font-weight:500;line-height:1.2;">${cat.label}</span>
            <span style="font-size:28px;font-weight:800;color:${countColor};font-family:'JetBrains Mono',monospace;line-height:1;">${count}</span>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderActivityRows(activity) {
  if (!activity || activity.length === 0) {
    return `<tr><td colspan="4" style="padding:24px;text-align:center;color:#9aa3ac;font-size:12px;">No recent activity found.</td></tr>`;
  }

  return activity.slice(0, 6).map(a => {
    let severityBadge, statusText, statusColor;
    
    if (a.type === 'critical' || a.type === 'error') {
      severityBadge = `<span style="font-size:10px;font-weight:700;padding:1px 7px;background:#fcebe8;color:#d13212;border:1px solid #f5bcae;font-family:'JetBrains Mono',monospace;">CRIT</span>`;
      statusText = 'Detected'; statusColor = '#d13212';
    } else if (a.type === 'high' || a.type === 'warning') {
      severityBadge = `<span style="font-size:10px;font-weight:700;padding:1px 7px;background:#fff3cd;color:#7a4f00;border:1px solid #ffdb6d;font-family:'JetBrains Mono',monospace;">HIGH</span>`;
      statusText = 'Detected'; statusColor = '#FF9900';
    } else if (a.type === 'medium') {
      severityBadge = `<span style="font-size:10px;font-weight:700;padding:1px 7px;background:#d3e7f5;color:#0073bb;border:1px solid #8ec8f0;font-family:'JetBrains Mono',monospace;">MED</span>`;
      statusText = 'Detected'; statusColor = '#0073bb';
    } else {
      severityBadge = `<span style="font-size:10px;font-weight:700;padding:1px 7px;background:#ebf6ea;color:#1d8102;border:1px solid #a9d49a;font-family:'JetBrains Mono',monospace;">LOW</span>`;
      statusText = 'Resolved'; statusColor = '#1d8102';
    }

    const isResolved = a.type === 'success' || a.text?.includes('Remediated') || a.text?.includes('Resolved');
    if (isResolved) { statusText = 'Resolved'; statusColor = '#1d8102'; }

    return `
      <tr style="border-bottom:1px solid #eaeded;cursor:default;">
        <td style="padding:9px 16px;font-size:11px;color:#68707c;font-family:'JetBrains Mono',monospace;white-space:nowrap;">${a.time}</td>
        <td style="padding:9px 16px;font-size:12px;color:#16191f;max-width:280px;">
          <span title="${escapeHTML(a.text)}">${escapeHTML(a.text.substring(0, 45))}${a.text.length > 45 ? '…' : ''}</span>
        </td>
        <td style="padding:9px 16px;">${severityBadge}</td>
        <td style="padding:9px 16px;font-size:11px;font-weight:700;color:${statusColor};font-family:'JetBrains Mono',monospace;">${statusText}</td>
      </tr>
    `;
  }).join('');
}

function renderServiceHealthList(services) {
  if (!services || services.length === 0) return '<p style="font-size:12px;color:#9aa3ac;padding:8px;">No services configured.</p>';
  
  return services.map(s => {
    const isHealthy = s.status === 'healthy';
    const isNotConfigured = s.status === 'not_configured';

    let dotColor, labelColor, labelText, rowBg;
    if (isHealthy) {
      dotColor = '#1d8102'; labelColor = '#1d8102'; labelText = 'OK'; rowBg = '#fff';
    } else if (isNotConfigured) {
      dotColor = '#9aa3ac'; labelColor = '#9aa3ac'; labelText = 'N/A'; rowBg = '#f8f9fa';
    } else {
      dotColor = '#d13212'; labelColor = '#d13212'; labelText = 'ERR'; rowBg = '#fcebe8';
    }

    return `
      <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px;border:1px solid #eaeded;background:${rowBg};">
        <div style="display:flex;align-items:center;gap:8px;">
          <span class="material-symbols-outlined" style="font-size:14px;color:${isNotConfigured ? '#9aa3ac' : (isHealthy ? '#FF9900' : '#d13212')};" data-icon="${(s.icon || 'dns').replace(/[^\w]/g, '')}">${(s.icon || 'dns').replace(/[^\w]/g, '')}</span>
          <span style="font-size:12px;font-weight:600;color:${isNotConfigured ? '#9aa3ac' : '#16191f'};">${escapeHTML(s.name)}</span>
        </div>
        <div style="display:flex;align-items:center;gap:5px;">
          <span style="width:6px;height:6px;border-radius:50%;background:${dotColor};"></span>
          <span style="font-size:10px;font-weight:700;color:${labelColor};font-family:'JetBrains Mono',monospace;">${labelText}</span>
        </div>
      </div>
    `;
  }).join('');
}

