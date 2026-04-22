/* ============================================
   OVERVIEW PAGE — AWS Console Style (Live Data)
   ============================================ */
import { fetchDashboardStats, fetchActivityFeed, fetchServiceStatus } from '../data.js';

export async function renderOverview() {
  const [stats, activity, services] = await Promise.all([
    fetchDashboardStats(),
    fetchActivityFeed(),
    fetchServiceStatus(),
  ]);

  const healthyCount = services.filter(s => s.status === 'healthy').length;
  const allHealthy = healthyCount === services.length;

  return `
    <div class="page-container animate-fade-in">
      <div class="page-header">
        <h1>Dashboard Overview</h1>
        <p>Real-time monitoring of your AI-driven self-healing infrastructure</p>
      </div>

      <!-- AWS Info Banner -->
      <div class="aws-info-box" style="margin-bottom: var(--space-6);">
        <div class="aws-info-box-icon">ℹ️</div>
        <div>Cloud Grid is connected to <strong>live AWS services</strong> with automated Scan → Analyze → Fix cycles running every <strong>5 minutes</strong>. ${allHealthy ? 'All systems operational.' : `${healthyCount}/${services.length} services healthy.`}</div>
      </div>

      <!-- Stats Row -->
      <div class="grid-4 animate-stagger-1" style="margin-bottom: var(--space-6);">
        <div class="stat-card">
          <div class="stat-card-header">
            <div class="stat-card-icon" style="background: var(--info-bg); color: var(--info);">🔍</div>
            <div class="stat-card-trend up">▲ active</div>
          </div>
          <div class="stat-card-value text-gradient">${stats.totalScans}</div>
          <div class="stat-card-label">Total Scans (24h)</div>
        </div>

        <div class="stat-card">
          <div class="stat-card-header">
            <div class="stat-card-icon" style="background: var(--critical-bg); color: var(--critical);">🚨</div>
          </div>
          <div class="stat-card-value text-gradient-accent">${stats.threatsDetected}</div>
          <div class="stat-card-label">Threats Detected</div>
        </div>

        <div class="stat-card">
          <div class="stat-card-header">
            <div class="stat-card-icon" style="background: var(--success-bg); color: var(--success);">🔧</div>
          </div>
          <div class="stat-card-value text-gradient">${stats.autoRemediated}</div>
          <div class="stat-card-label">Auto-Remediated</div>
        </div>

        <div class="stat-card">
          <div class="stat-card-header">
            <div class="stat-card-icon" style="background: var(--success-bg); color: var(--success);">💚</div>
          </div>
          <div class="stat-card-value text-gradient">${stats.healthPercent}%</div>
          <div class="stat-card-label">System Health</div>
        </div>
      </div>

      <div class="grid-2 animate-stagger-2" style="margin-bottom: var(--space-6);">
        <!-- Severity Chart -->
        <div class="aws-panel">
          <div class="aws-panel-header">
            <h3>Threat Severity Breakdown</h3>
          </div>
          <div class="aws-panel-body" style="display: flex; align-items: center; gap: var(--space-8);">
            <div class="donut-chart">
              <svg viewBox="0 0 64 64">
                <circle cx="32" cy="32" r="25" stroke="#EAEDED" />
                ${renderDonutSegments(stats.severityCounts)}
              </svg>
              <div class="donut-center">
                <div class="donut-center-value">${stats.threatsDetected}</div>
                <div class="donut-center-label">Total</div>
              </div>
            </div>
            <div style="display: flex; flex-direction: column; gap: var(--space-3); flex: 1;">
              ${renderSeverityLegend(stats.severityCounts)}
            </div>
          </div>
        </div>

        <!-- Category Chart -->
        <div class="aws-panel">
          <div class="aws-panel-header">
            <h3>Threats by Category</h3>
          </div>
          <div class="aws-panel-body">
            <div class="bar-chart">
              ${renderBarChart(stats.categoryCounts)}
            </div>
          </div>
        </div>
      </div>

      <div class="grid-2 animate-stagger-3">
        <!-- Activity Feed -->
        <div class="aws-panel" style="max-height: 420px; display: flex; flex-direction: column;">
          <div class="aws-panel-header">
            <h3>Recent Activity (Live)</h3>
          </div>
          <div class="activity-list" style="overflow-y: auto; flex: 1;">
            ${activity.map(a => `
              <div class="activity-item">
                <div class="activity-dot" style="background: ${getActivityDotColor(a.type)};"></div>
                <div class="activity-content">
                  <div class="activity-text">${a.icon} ${a.text}</div>
                  <div class="activity-time">${a.time}</div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Service Status -->
        <div class="aws-panel">
          <div class="aws-panel-header">
            <h3>Service Health</h3>
            <span class="badge ${allHealthy ? 'badge-success' : 'badge-warning'}">${allHealthy ? 'All Healthy' : 'Issues Detected'}</span>
          </div>
          <div style="padding: 0;">
            ${services.map(s => `
              <div style="display: flex; align-items: center; justify-content: space-between; padding: var(--space-3) var(--space-5); border-bottom: 1px solid var(--border-divider);">
                <div style="display: flex; align-items: center; gap: var(--space-3);">
                  <span style="font-size: 1rem;">${s.icon}</span>
                  <div>
                    <div style="font-size: var(--text-sm); font-weight: 600; color: var(--text-primary);">${s.name}</div>
                    <div style="font-size: var(--text-xs); color: var(--text-muted);">${s.detail}</div>
                  </div>
                </div>
                <span class="badge ${s.status === 'healthy' ? 'badge-success' : 'badge-error'}">● ${s.status === 'healthy' ? 'Healthy' : s.status}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderDonutSegments(counts) {
  const total = Object.values(counts).reduce((a, v) => a + v, 0);
  if (total === 0) return '';
  const circumference = 2 * Math.PI * 25;
  const colors = { critical: '#D13212', high: '#FF9900', medium: '#F2C94C', low: '#1D8102' };
  let offset = 0;
  let segments = '';

  for (const [key, count] of Object.entries(counts)) {
    if (count === 0) continue;
    const percent = count / total;
    const strokeLen = percent * circumference;
    segments += `<circle cx="32" cy="32" r="25" stroke="${colors[key]}" stroke-dasharray="${strokeLen} ${circumference - strokeLen}" stroke-dashoffset="${-offset}" />`;
    offset += strokeLen;
  }
  return segments;
}

function renderSeverityLegend(counts) {
  const total = Object.values(counts).reduce((a, v) => a + v, 0);
  const labels = { critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low' };
  const colors = { critical: '#D13212', high: '#FF9900', medium: '#F2C94C', low: '#1D8102' };

  return Object.entries(counts).map(([key, count]) => `
    <div style="display: flex; align-items: center; justify-content: space-between;">
      <div style="display: flex; align-items: center; gap: var(--space-2);">
        <div style="width: 12px; height: 12px; border-radius: 2px; background: ${colors[key]};"></div>
        <span style="font-size: var(--text-sm); color: var(--text-secondary);">${labels[key]}</span>
      </div>
      <div style="display: flex; align-items: center; gap: var(--space-3);">
        <span style="font-size: var(--text-sm); font-weight: 700; color: var(--text-heading);">${count}</span>
        <span style="font-size: var(--text-xs); color: var(--text-muted);">${total > 0 ? Math.round(count / total * 100) : 0}%</span>
      </div>
    </div>
  `).join('');
}

function renderBarChart(categoryCounts) {
  const max = Math.max(...Object.values(categoryCounts), 1);
  const labels = {
    brute_force: 'Brute Force',
    misconfiguration: 'Misconfig',
    vulnerability: 'Vuln',
    unauthorized_access: 'Unauth',
    anomaly: 'Anomaly',
  };
  const colors = ['#D13212', '#FF9900', '#F2C94C', '#0073BB', '#8B5CF6'];

  return Object.entries(categoryCounts).map(([key, count], i) => `
    <div class="bar-chart-col">
      <div style="font-size: var(--text-xs); font-weight: 700; color: ${colors[i]};">${count}</div>
      <div class="bar-chart-bar" style="height: ${(count / max) * 100}%; background: ${colors[i]};"></div>
      <div class="bar-chart-label">${labels[key]}</div>
    </div>
  `).join('');
}

function getActivityDotColor(type) {
  const map = {
    critical: '#D13212', high: '#FF9900', medium: '#F2C94C',
    low: '#1D8102', success: '#1D8102', info: '#0073BB', error: '#D13212'
  };
  return map[type] || '#0073BB';
}
