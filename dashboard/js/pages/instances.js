/* ============================================
   INSTANCES PAGE — AWS Console Style (Live Data)
   ============================================ */
import { fetchInstances } from '../data.js';

export async function renderInstances() {
  const instances = await fetchInstances();

  return `
    <div class="page-container">
      <div class="page-header">
        <h1>EC2 Instances</h1>
        <p>Live instance data from AWS EC2 and SSM</p>
      </div>

      <!-- AWS Info -->
      <div class="aws-info-box" style="margin-bottom: var(--space-6);">
        <div class="aws-info-box-icon">ℹ️</div>
        <div><strong>${instances.error ? '0' : instances.length} instance${instances.length !== 1 ? 's' : ''}</strong> monitored by Cloud Grid with SSM Agent connected.</div>
      </div>

      ${instances.error ? `
        <div class="aws-panel" style="border-left: 4px solid var(--error);">
          <div class="aws-panel-body" style="padding: var(--space-6); color: var(--error);">
            <strong>AWS Connection Error:</strong> ${instances.error}
            <br/><br/>
            <span style="color: var(--text-muted); font-size: var(--text-sm);">Please verify your AWS Access Key, Secret Key, and Region in the <a href="#" onclick="window.navigateTo('credentials')">Credentials</a> tab. Make sure the IAM user has EC2 Describe permissions.</span>
          </div>
        </div>
      ` : instances.length === 0 ? `
        <div class="aws-panel">
          <div class="aws-panel-body" style="text-align: center; padding: var(--space-8); color: var(--text-muted);">
            No EC2 instances found in the configured AWS region. Create an instance in AWS exactly in that region.
          </div>
        </div>
      ` : `
        <div class="grid-2">
          ${instances.map((inst, i) => renderInstanceCard(inst, i)).join('')}
        </div>
      `}
    </div>
  `;
}

function renderInstanceCard(inst, index) {
  const uptime = getUptime(inst.launchTime);
  const healthScore = 100 - Math.floor(inst.cpu * 0.3 + inst.memory * 0.4 + inst.disk * 0.3);
  const healthColor = healthScore >= 80 ? '#1D8102' : healthScore >= 60 ? '#FF9900' : '#D13212';
  const circumference = 2 * Math.PI * 18;
  const dashLen = (healthScore / 100) * circumference;
  const stateColor = inst.state === 'running' ? 'badge-success' : inst.state === 'stopped' ? 'badge-error' : 'badge-info';
  const ssmColor = inst.ssmStatus === 'Online' ? 'badge-success' : 'badge-error';

  return `
    <div class="instance-card">
      <div class="instance-card-header">
        <div>
          <div class="instance-card-id">${inst.id}</div>
          <div style="font-size: var(--text-xs); color: var(--text-muted); margin-top: 2px;">${inst.name}</div>
        </div>
        <div class="health-ring">
          <svg viewBox="0 0 44 44">
            <circle cx="22" cy="22" r="18" stroke="#EAEDED" stroke-width="4" />
            <circle cx="22" cy="22" r="18" stroke="${healthColor}" stroke-width="4" 
              stroke-dasharray="${dashLen} ${circumference - dashLen}" 
              stroke-linecap="round" />
          </svg>
          <div class="health-ring-value">${healthScore}</div>
        </div>
      </div>

      <div style="display: flex; gap: var(--space-2); margin-bottom: var(--space-4);">
        <span class="badge ${stateColor}">● ${inst.state}</span>
        <span class="badge badge-info">${inst.type}</span>
        <span class="badge ${ssmColor}">SSM: ${inst.ssmStatus}</span>
      </div>

      <div class="instance-card-details">
        <div class="instance-detail">
          <span class="instance-detail-label">Public IP</span>
          <span class="instance-detail-value">${inst.publicIp}</span>
        </div>
        <div class="instance-detail">
          <span class="instance-detail-label">Private IP</span>
          <span class="instance-detail-value">${inst.privateIp}</span>
        </div>
        <div class="instance-detail">
          <span class="instance-detail-label">AZ</span>
          <span class="instance-detail-value">${inst.az}</span>
        </div>
        <div class="instance-detail">
          <span class="instance-detail-label">OS</span>
          <span class="instance-detail-value">${inst.os}</span>
        </div>
        <div class="instance-detail">
          <span class="instance-detail-label">Uptime</span>
          <span class="instance-detail-value">${uptime}</span>
        </div>
      </div>

      <!-- Resource Bars -->
      <div style="margin-top: var(--space-4); display: flex; flex-direction: column; gap: var(--space-3);">
        ${renderResourceBar('CPU', inst.cpu, '#0073BB')}
        ${renderResourceBar('Memory', inst.memory, '#8B5CF6')}
        ${renderResourceBar('Disk', inst.disk, '#1D8102')}
      </div>

      <div class="instance-card-actions">
        <button class="btn btn-sm btn-primary" onclick="window.navigateTo('scan')">⚡ Scan Now</button>
        <button class="btn btn-sm" onclick="window.navigateTo('threats')">🔍 View Threats</button>
        <button class="btn btn-sm" onclick="window.navigateTo('remediation')">📋 Logs</button>
      </div>
    </div>
  `;
}

function renderResourceBar(label, percent, color) {
  return `
    <div>
      <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
        <span style="font-size: var(--text-xs); color: var(--text-muted); font-weight: 600;">${label}</span>
        <span style="font-size: var(--text-xs); font-weight: 700; font-family: var(--font-mono); color: ${color};">${percent}%</span>
      </div>
      <div class="progress-bar">
        <div class="progress-fill" style="width: ${percent}%; background: ${color};"></div>
      </div>
    </div>
  `;
}

function getUptime(launchTime) {
  if (!launchTime) return 'N/A';
  const now = new Date();
  const launch = new Date(launchTime);
  const diff = now - launch;
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  return `${days}d ${hours}h`;
}
