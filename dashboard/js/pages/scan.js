/* ============================================
   MANUAL SCAN PAGE — Live Lambda Invocation
   ============================================ */
import { triggerRealScan } from '../data.js';

let isScanning = false;

export async function renderScan() {
  const instances = await fetchInstances();
  const options = instances.map(inst => `<option value="${inst.id}">${inst.name || inst.id}</option>`).join('');

  return `
    <style>
      .scan-controls {
        display: flex;
        flex-direction: column;
        gap: var(--space-5);
        margin-bottom: var(--space-6);
        background: var(--bg-card);
        padding: var(--space-5);
        border-radius: var(--radius-lg);
        border: 1px solid var(--border-divider);
        box-shadow: var(--shadow-lg);
        backdrop-filter: blur(10px);
      }
      .instance-grid-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: var(--space-3);
      }
      .instance-grid-header label {
        font-size: var(--text-xs);
        font-weight: 700;
        color: var(--text-muted);
        text-transform: uppercase;
        letter-spacing: 0.05em;
      }
      .instance-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
        gap: var(--space-3);
        max-height: 250px;
        overflow-y: auto;
        padding-right: var(--space-2);
      }
      .instance-card {
        background: var(--bg-secondary);
        border: 1px solid var(--border-divider);
        border-radius: var(--radius-md);
        padding: var(--space-3) var(--space-4);
        display: flex;
        align-items: center;
        gap: var(--space-3);
        cursor: pointer;
        transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
        user-select: none;
        box-shadow: var(--shadow-sm);
      }
      .instance-card:hover {
        border-color: var(--aws-smile);
        background: var(--bg-card-hover);
        transform: translateY(-2px);
        box-shadow: var(--shadow-md);
      }
      .instance-card.selected {
        border-color: var(--aws-smile);
        background: var(--bg-sidebar-active);
        box-shadow: 0 0 15px var(--critical-border);
      }
      .instance-card-checkbox {
        width: 18px;
        height: 18px;
        border: 2px solid var(--border-divider);
        border-radius: 4px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.2s;
        flex-shrink: 0;
      }
      .instance-card.selected .instance-card-checkbox {
        background: var(--aws-smile);
        border-color: var(--aws-smile);
      }
      .instance-card.selected .instance-card-checkbox::after {
        content: '✓';
        color: #000;
        font-size: 12px;
        font-weight: 900;
      }
      .instance-card-info {
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }
      .instance-card-name {
        font-size: var(--text-sm);
        font-weight: 600;
        color: var(--text-primary);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .instance-card-id {
        font-size: 10px;
        font-family: var(--font-mono);
        color: var(--text-muted);
      }

      .terminal-tabs {
        display: flex;
        gap: 2px;
        margin-bottom: -1px;
        overflow-x: auto;
      }
      .terminal-tab {
        padding: 8px 16px;
        background: var(--bg-well);
        border: 1px solid var(--border-divider);
        border-bottom: none;
        border-radius: 8px 8px 0 0;
        font-size: 11px;
        font-family: var(--font-mono);
        color: var(--text-muted);
        cursor: pointer;
        white-space: nowrap;
        transition: all 0.2s;
      }
      .terminal-tab.active {
        background: var(--bg-card);
        color: var(--aws-smile);
        border-top: 2px solid var(--aws-smile);
        font-weight: 600;
      }
      
      .terminal-container {
        display: none;
      }
      .terminal-container.active {
        display: block;
      }
      
      /* Scrollbar for instance grid */
      .instance-grid::-webkit-scrollbar { width: 6px; }
      .instance-grid::-webkit-scrollbar-track { background: transparent; }
      .instance-grid::-webkit-scrollbar-thumb { background: var(--border-divider); border-radius: 10px; }
      .instance-grid::-webkit-scrollbar-thumb:hover { background: var(--text-muted); }
    </style>

    <div class="page-container">
      <div class="page-header">
        <h1>Manual Scan</h1>
        <p>Trigger a live Scan → Analyze → Fix cycle on your infrastructure</p>
      </div>

      <div class="aws-info-box" style="margin-bottom: var(--space-5);">
        <div class="aws-info-box-icon">ℹ️</div>
        <div>Select one or more instances to perform a real-time scan using the <strong>CloudGridAnalyzer Lambda</strong>.</div>
      </div>

      <div class="scan-controls">
        <div class="instance-selector-group">
          <div class="instance-grid-header">
            <label>Target Instances</label>
            <button class="btn btn-sm" onclick="window.toggleAllInstances()" style="font-size: 10px; padding: 2px 8px; border-radius: 4px;">Select All</button>
          </div>
          <div id="instance-grid" class="instance-grid">
            ${instances.map(inst => `
              <div class="instance-card" onclick="this.classList.toggle('selected')" data-id="${inst.id}">
                <div class="instance-card-checkbox"></div>
                <div class="instance-card-info">
                  <div class="instance-card-name">${inst.name || 'Unnamed Instance'}</div>
                  <div class="instance-card-id">${inst.id}</div>
                </div>
              </div>
            `).join('')}
          </div>
          <p class="text-xs text-muted" style="margin-top: var(--space-2);">Click cards to select multiple instances for parallel scanning.</p>
        </div>

        <div style="display: flex; gap: var(--space-4); align-items: center; padding-top: var(--space-2); border-top: 1px solid rgba(255,255,255,0.05);">
          <button class="btn btn-primary btn-lg" id="scan-btn" onclick="window.startScan()" style="min-width: 180px;">⚡ Run Live Scan</button>
          <span id="scan-status" style="font-size: var(--text-sm); color: var(--text-muted); font-weight: 500;"></span>
        </div>
      </div>

      <div id="terminal-tabs-container" class="terminal-tabs">
        <!-- Tabs will be injected here -->
      </div>

      <div id="terminals-wrapper">
         <div class="terminal active" id="default-terminal">
            <div class="terminal-header">
              <div class="terminal-dot red"></div><div class="terminal-dot yellow"></div><div class="terminal-dot green"></div>
              <span class="terminal-title">CloudShell — cloud_grid live scan</span>
            </div>
            <div class="terminal-body" id="terminal-body-default" style="min-height: 300px;">
              <div class="terminal-line" style="color: #888;">Select instances above and click "Run Live Scan" to begin parallel processing.</div>
              <div class="terminal-line prompt" style="margin-top: var(--space-2);">$ <span class="terminal-cursor"></span></div>
            </div>
          </div>
      </div>

      <div id="scan-results" style="display: none; margin-top: var(--space-6);">
        <div class="aws-panel"><div class="aws-panel-header"><h3>Consolidated Scan Results</h3></div>
        <div class="aws-panel-body"><div class="grid-3" id="scan-results-cards"></div></div></div>
      </div>
    </div>
  `;
}

import { fetchInstances } from '../data.js';

let activeScans = 0;

window.switchTab = function(instanceId) {
  document.querySelectorAll('.terminal-tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.terminal').forEach(t => t.classList.remove('active'));
  
  document.querySelector(`.terminal-tab[data-instance="${instanceId}"]`)?.classList.add('active');
  document.getElementById(`terminal-${instanceId}`)?.classList.add('active');
};

window.toggleAllInstances = function() {
  const cards = document.querySelectorAll('.instance-card');
  const allSelected = Array.from(cards).every(c => c.classList.contains('selected'));
  cards.forEach(c => {
    if (allSelected) c.classList.remove('selected');
    else c.classList.add('selected');
  });
};

window.startScan = async function() {
  if (activeScans > 0) return;
  
  const selectedCards = document.querySelectorAll('.instance-card.selected');
  const targetIds = Array.from(selectedCards).map(card => card.dataset.id);
  
  if (targetIds.length === 0) {
    alert('Please select at least one instance to scan.');
    return;
  }

  const btn = document.getElementById('scan-btn');
  const statusEl = document.getElementById('scan-status');
  const tabsContainer = document.getElementById('terminal-tabs-container');
  const terminalsWrapper = document.getElementById('terminals-wrapper');
  const resultsEl = document.getElementById('scan-results');

  btn.disabled = true;
  btn.innerHTML = `⏳ Scanning ${targetIds.length} instances...`;
  statusEl.textContent = 'Batch scan in progress...';
  statusEl.style.color = 'var(--info)';
  
  tabsContainer.innerHTML = '';
  terminalsWrapper.innerHTML = '';
  resultsEl.style.display = 'none';

  let totalFindings = 0;
  let totalRemediated = 0;
  let totalBlocked = 0;
  activeScans = targetIds.length;

  const scanPromises = targetIds.map(async (instanceId, index) => {
    // Create Tab
    const tab = document.createElement('div');
    tab.className = `terminal-tab ${index === 0 ? 'active' : ''}`;
    tab.dataset.instance = instanceId;
    tab.innerHTML = `<span>${instanceId}</span>`;
    tab.onclick = () => window.switchTab(instanceId);
    tabsContainer.appendChild(tab);

    // Create Terminal
    const terminal = document.createElement('div');
    terminal.className = `terminal ${index === 0 ? 'active' : ''}`;
    terminal.id = `terminal-${instanceId}`;
    terminal.innerHTML = `
      <div class="terminal-header">
        <div class="terminal-dot red"></div><div class="terminal-dot yellow"></div><div class="terminal-dot green"></div>
        <span class="terminal-title">CloudShell — ${instanceId} scan</span>
      </div>
      <div class="terminal-body" id="terminal-body-${instanceId}"></div>
    `;
    terminalsWrapper.appendChild(terminal);

    const terminalBody = document.getElementById(`terminal-body-${instanceId}`);

    try {
      const result = await triggerRealScan((update) => {
        if (update.type === 'line') {
          const l = document.createElement('div');
          l.className = `terminal-line ${update.lineType}`;
          l.textContent = update.text;
          terminalBody.appendChild(l);
          terminalBody.scrollTop = terminalBody.scrollHeight;
        }
      }, instanceId);

      totalFindings += result.findings || 0;
      totalRemediated += result.remediated || 0;
      totalBlocked += result.blocked || 0;
      
      const c = document.createElement('div'); c.className = 'terminal-line prompt'; c.style.marginTop = 'var(--space-2)';
      c.innerHTML = '$ <span class="terminal-cursor"></span>'; terminalBody.appendChild(c);
      
      tab.innerHTML += ' ✅';
    } catch (err) {
      const l = document.createElement('div');
      l.className = 'terminal-line error';
      l.textContent = `[ERROR] ${err.message}`;
      terminalBody.appendChild(l);
    } finally {
      activeScans--;
      if (activeScans === 0) {
        btn.disabled = false;
        btn.innerHTML = '⚡ Run Live Scan';
        statusEl.textContent = '✅ Batch scan complete';
        statusEl.style.color = 'var(--success)';
        
        document.getElementById('scan-results-cards').innerHTML = `
          <div class="stat-card"><div class="stat-card-header"><div class="stat-card-icon" style="background:var(--critical-bg);color:var(--critical);">🚨</div></div><div class="stat-card-value" style="color:var(--critical);">${totalFindings}</div><div class="stat-card-label">Total Threats</div></div>
          <div class="stat-card"><div class="stat-card-header"><div class="stat-card-icon" style="background:var(--success-bg);color:var(--success);">🔧</div></div><div class="stat-card-value" style="color:var(--success);">${totalRemediated}</div><div class="stat-card-label">Total Remedied</div></div>
          <div class="stat-card"><div class="stat-card-header"><div class="stat-card-icon" style="background:var(--critical-bg);color:var(--critical);">🚫</div></div><div class="stat-card-value" style="color:var(--error);">${totalBlocked}</div><div class="stat-card-label">Total Blocked</div></div>`;
        resultsEl.style.display = 'block';
      }
    }
  });

  await Promise.all(scanPromises);
};
