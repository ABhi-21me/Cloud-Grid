import { fetchInstances, triggerRealScan, fetchS3Buckets, fetchDashboardStats, fetchLatestScan, clearApiCache, VULNERABILITY_SIGNATURES } from '../data.js';
import { showToast } from '../utils/toast.js';
import { timeAgo } from '../utils/date.js';

let isScanning = false;
let activeScans = 0;
let currentTargetType = 'EC2'; // 'EC2' or 'S3'

export async function renderScan() {
  const [stats, scanInfo] = await Promise.all([
    fetchDashboardStats(),
    fetchLatestScan()
  ]);

  const html = `
    <div class="page-container animate-fade-in flex flex-col max-w-[1400px] mx-auto py-10 px-6" id="scan-page">
      
      <!-- Header -->
      <header class="mb-10 flex justify-between items-end border-b border-slate-100 pb-6">
        <div>
          <h1 class="text-3xl font-black text-slate-900 uppercase tracking-tighter mb-1">Audit Operations</h1>
          <p class="text-slate-500 text-sm font-bold uppercase tracking-widest">Execute targeted security assessments on cloud infrastructure</p>
        </div>
        <div class="flex items-center gap-3 bg-[#0f1117] text-white px-4 py-2 rounded-md border border-slate-800 shadow-lg">
          <div class="relative flex h-2.5 w-2.5">
            <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#ff9900] opacity-75"></span>
            <span class="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#ff9900]"></span>
          </div>
          <span class="text-[10px] font-black uppercase tracking-widest text-slate-300">Command Engine: Online</span>
        </div>
      </header>

      <!-- Telemetry Row -->
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px;" class="mb-8">
        <!-- Last Scan -->
        <div style="background:#fff;border:1px solid #e1e4e8;border-top:3px solid #0073bb;padding:16px 20px;display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;">
            <span style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.09em;color:#68707c;">Last Assessment</span>
            <span class="material-symbols-outlined" style="font-size:16px;color:#0073bb;" data-icon="history">history</span>
          </div>
          <div>
            <div style="font-size:24px;font-weight:800;color:#16191f;font-family:'JetBrains Mono',monospace;line-height:1;" id="scan-stat-last">${timeAgo(scanInfo.lastScan).toUpperCase()}</div>
            <div style="font-size:11px;color:#68707c;margin-top:4px;">Previous sweep timestamp</div>
          </div>
        </div>
        
        <!-- Active Threats -->
        <div style="background:#fff;border:1px solid #e1e4e8;border-top:3px solid #d13212;padding:16px 20px;display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;">
            <span style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.09em;color:#68707c;">Detected Vulnerabilities</span>
            <span class="material-symbols-outlined" style="font-size:16px;color:#d13212;" data-icon="gpp_maybe">gpp_maybe</span>
          </div>
          <div>
            <div style="font-size:24px;font-weight:800;color:#d13212;font-family:'JetBrains Mono',monospace;line-height:1;" id="scan-stat-threats">${stats.threatsDetected} CRITICAL</div>
            <div style="font-size:11px;color:#68707c;margin-top:4px;">Pending remediation</div>
          </div>
        </div>

        <!-- Compliance Score -->
        <div style="background:#fff;border:1px solid #e1e4e8;border-top:3px solid #1d8102;padding:16px 20px;display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;">
            <span style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.09em;color:#68707c;">Infrastructure Health</span>
            <span class="material-symbols-outlined" style="font-size:16px;color:#1d8102;" data-icon="task_alt">task_alt</span>
          </div>
          <div>
            <div style="font-size:24px;font-weight:800;color:#16191f;font-family:'JetBrains Mono',monospace;line-height:1;" id="scan-stat-compliance">${stats.healthPercent}%</div>
            <div style="font-size:11px;color:#68707c;margin-top:4px;">Policy alignment score</div>
          </div>
        </div>
      </div>

      <!-- Main Action Area -->
      <div style="display:grid;grid-template-columns:400px 1fr;gap:20px;">
        
        <!-- Left: Resource Selection -->
        <section style="background:#fff;border:1px solid #e1e4e8;display:flex;flex-direction:column;max-height:600px;" class="rounded-md overflow-hidden">
          <div style="padding:12px 16px;border-bottom:1px solid #eaeded;display:flex;justify-content:space-between;align-items:center;background:#f8f9fa;">
            <span style="font-size:12px;font-weight:700;color:#16191f;text-transform:uppercase;letter-spacing:0.05em;">Resource Targets</span>
            <div style="display:flex;background:#eee;padding:2px;border-radius:4px;">
              <button id="target-ec2" class="px-3 py-1 text-[10px] font-black uppercase tracking-widest rounded transition-all bg-white shadow-sm border border-slate-200 text-[#ff9900]">EC2</button>
              <button id="target-s3" class="px-3 py-1 text-[10px] font-black uppercase tracking-widest rounded transition-all text-slate-500 hover:text-slate-800">S3</button>
            </div>
          </div>
          
          <div style="overflow-y:auto;flex:1;">
            <table style="width:100%;border-collapse:collapse;font-size:12px;">
              <thead>
                <tr style="background:#f8f9fa;border-bottom:1px solid #eaeded;">
                  <th style="padding:8px 16px;text-align:left;width:40px;">
                    <input type="checkbox" id="select-all-cb" class="rounded border-slate-300 text-[#ff9900] focus:ring-[#ff9900]/20" />
                  </th>
                  <th style="padding:8px 16px;text-align:left;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#68707c;">Resource</th>
                  <th style="padding:8px 16px;text-align:right;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#68707c;">Status</th>
                </tr>
              </thead>
              <tbody id="instance-grid" style="font-family:'JetBrains Mono',monospace;">
                <tr><td colspan="3" class="p-8 text-center text-slate-400 italic">Scanning resources...</td></tr>
              </tbody>
            </table>
          </div>
          
          <div style="padding:16px;background:#f8f9fa;border-top:1px solid #eaeded;">
            <button id="scan-btn" class="w-full h-11 bg-[#ff9900] hover:bg-[#ec8b00] text-white font-black rounded-md flex items-center justify-center gap-2 transition-all shadow-lg shadow-orange-100 uppercase tracking-widest text-[12px]">
              <span class="material-symbols-outlined" data-icon="rocket_launch">rocket_launch</span>
              Execute Assessment
            </button>
            <p style="font-size:10px;text-align:center;margin-top:12px;color:#68707c;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;">Operation will consume <span id="credit-cost" style="color:#16191f;">0</span> computation units</p>
          </div>
        </section>

        <!-- Right: Operations Console (Terminal) -->
        <section style="display:flex;flex-direction:column;">
          <div style="background:#1a1c21;border:1px solid #2d3139;box-shadow:0 10px 40px -10px rgba(0,0,0,0.5);display:flex;flex-direction:column;flex:1;" class="rounded-md overflow-hidden">
            <!-- Console Header with Tabs -->
            <div style="background:#23272e;border-bottom:1px solid #2d3139;padding:0 16px;display:flex;justify-content:space-between;align-items:center;height:44px;">
              <div style="display:flex;align-items:center;height:100%;gap:4px;">
                <button id="tab-output" class="px-4 h-full border-b-2 border-[#ff9900] text-[#ff9900] font-black text-[10px] uppercase tracking-widest transition-all">
                  SYSTEM_OUTPUT
                </button>
                <button id="tab-vectors" class="px-4 h-full border-b-2 border-transparent text-[#9aa3ac] hover:text-white font-black text-[10px] uppercase tracking-widest transition-all">
                  SIGNATURE_LIBRARY
                </button>
              </div>
              
              <div style="display:flex;align-items:center;gap:12px;">
                <button id="refresh-logs" style="background:#2d3139;border:1px solid #3e4451;color:#9aa3ac;font-size:10px;font-weight:700;padding:4px 10px;cursor:pointer;display:flex;align-items:center;gap:6px;" class="rounded hover:text-white hover:bg-[#3e4451] transition-all uppercase tracking-widest">
                  <span class="material-symbols-outlined" style="font-size:14px;" data-icon="delete_sweep">delete_sweep</span> Clear Console
                </button>
              </div>
            </div>
            
            <!-- Terminal Content (Output Tab) -->
            <div id="terminal-body-default" style="height:460px;padding:20px;font-family:'JetBrains Mono',monospace;font-size:13px;overflow-y:auto;background:#1a1c21;color:#abb2bf;line-height:1.6;" class="custom-scrollbar relative">
              <div style="position:absolute;inset:0;background:linear-gradient(rgba(18,16,16,0) 50%, rgba(0,0,0,0.05) 50%);background-size:100% 4px;pointer-events:none;z-index:1;"></div>
              <div class="space-y-1">
                <p style="color:#ff9900;font-weight:700;font-size:11px;letter-spacing:0.1em;">CLOUDGRID MISSION CONTROL V3.1.2_STABLE</p>
                <div style="height:1px;background:#2d3139;margin:10px 0;"></div>
                <div style="display:flex;gap:12px;">
                  <span style="color:#5c6370;flex-shrink:0;">[${new Date().toISOString().substring(11, 19)}]</span>
                  <span style="color:#98c379;">READY: Standing by for operation parameters...</span>
                </div>
                <div class="mt-4 flex items-center gap-2">
                  <span style="color:#61afef;font-weight:700;">root@cloudgrid:~$</span>
                  <span style="width:8px;height:16px;background:#abb2bf;animation:blink 1s infinite;"></span>
                </div>
              </div>
            </div>

            <!-- Signature Library Content (Vectors Tab - Hidden by Default) -->
            <div id="signature-library" style="height:460px;padding:20px;font-family:'JetBrains Mono',monospace;font-size:12px;overflow-y:auto;background:#121418;color:#abb2bf;display:none;" class="custom-scrollbar">
              <div class="flex justify-between items-center mb-6 border-b border-slate-800 pb-4">
                <div>
                  <h3 style="color:#ff9900;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;">Vulnerability Signature Repository</h3>
                  <p style="color:#5c6370;font-size:10px;text-transform:uppercase;font-weight:700;">Active Threat Detection Patterns (30 Vectors Detected)</p>
                </div>
                <div style="background:#2d3139;padding:4px 10px;border-radius:4px;color:#9aa3ac;font-size:10px;font-weight:700;text-transform:uppercase;border:1px solid #3e4451;">v2026.04.R2</div>
              </div>

              <!-- EC2 Vectors -->
              <div class="mb-8">
                <div class="flex items-center gap-2 mb-4">
                  <div style="width:12px;height:12px;background:#ff9900;border-radius:2px;"></div>
                  <span style="color:white;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;">EC2 Compute Signatures (15)</span>
                </div>
                <div id="ec2-sigs-list" class="grid grid-cols-1 gap-2">
                  ${VULNERABILITY_SIGNATURES.EC2.map(sig => `
                    <div style="background:#1a1c21;border:1px solid #2d3139;padding:10px 14px;display:flex;justify-content:space-between;align-items:center;" class="rounded hover:border-[#ff9900]/30 transition-all group">
                      <div class="flex flex-col gap-1">
                        <span style="color:#e0e0e0;font-weight:700;">${sig.name}</span>
                        <span style="color:#5c6370;font-size:9px;text-transform:uppercase;">CATEGORY: ${sig.category}</span>
                      </div>
                      <div class="flex items-center gap-3">
                        <span style="font-size:9px;font-weight:900;padding:2px 6px;border-radius:2px;background:${sig.severity === 'CRITICAL' ? '#d13212' : sig.severity === 'HIGH' ? '#ff9900' : '#e5c07b'};color:white;">${sig.severity}</span>
                        <span class="material-symbols-outlined text-slate-700 group-hover:text-[#ff9900] transition-colors" style="font-size:16px;" data-icon="verified_user">verified_user</span>
                      </div>
                    </div>
                  `).join('')}
                </div>
              </div>

              <!-- S3 Vectors -->
              <div class="mb-4">
                <div class="flex items-center gap-2 mb-4">
                  <div style="width:12px;height:12px;background:#ff9900;border-radius:2px;"></div>
                  <span style="color:white;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;">S3 Storage Signatures (15)</span>
                </div>
                <div id="s3-sigs-list" class="grid grid-cols-1 gap-2">
                  ${VULNERABILITY_SIGNATURES.S3.map(sig => `
                    <div style="background:#1a1c21;border:1px solid #2d3139;padding:10px 14px;display:flex;justify-content:space-between;align-items:center;" class="rounded hover:border-[#ff9900]/30 transition-all group">
                      <div class="flex flex-col gap-1">
                        <span style="color:#e0e0e0;font-weight:700;">${sig.name}</span>
                        <span style="color:#5c6370;font-size:9px;text-transform:uppercase;">CATEGORY: ${sig.category}</span>
                      </div>
                      <div class="flex items-center gap-3">
                        <span style="font-size:9px;font-weight:900;padding:2px 6px;border-radius:2px;background:${sig.severity === 'CRITICAL' ? '#d13212' : sig.severity === 'HIGH' ? '#ff9900' : '#e5c07b'};color:white;">${sig.severity}</span>
                        <span class="material-symbols-outlined text-slate-700 group-hover:text-[#ff9900] transition-colors" style="font-size:16px;" data-icon="verified_user">verified_user</span>
                      </div>
                    </div>
                  `).join('')}
                </div>
              </div>
            </div>
            
            <!-- Console Footer -->
            <div style="background:#1a1c21;border-top:1px solid #2d3139;padding:6px 16px;display:flex;justify-content:space-between;align-items:center;font-family:'JetBrains Mono',monospace;font-size:10px;color:#5c6370;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;">
              <span id="console-status-left">CONNECTED :: AWS_IAM_SESSION_SECURE</span>
              <span id="console-status-right">BUFFER_STATUS :: OPTIMAL</span>
            </div>
          </div>
        </section>

      </div>
    </div>
    
    <style>
      @keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0; } }
      .custom-scrollbar::-webkit-scrollbar { width: 6px; }
      .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
      .custom-scrollbar::-webkit-scrollbar-thumb { background: #3e4451; border-radius: 10px; }
      .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #4b5263; }
    </style>
  `;

  setTimeout(() => initScanLogic(), 50);

  return html;
}

async function initScanLogic() {
  // Bind target type selectors
  document.getElementById('target-ec2')?.addEventListener('click', () => switchTargetType('EC2'));
  document.getElementById('target-s3')?.addEventListener('click', () => switchTargetType('S3'));

  const params = window.navigationParams;
  if (params && params.resourceType) {
    const type = params.resourceType.toUpperCase();
    await switchTargetType(type, params.resourceId);
    
    // Auto-start scan if requested
    if (params.autoStart) {
      // Small delay to ensure table is rendered and checkboxes are processed
      setTimeout(() => startBatchScan(), 500);
    }
    
    // Clear params after use
    window.navigationParams = null;
  } else if (params && params.autoStart) {
    // Rapid Scan from threats page (usually both or default)
    await loadTargets('EC2');
    setTimeout(() => {
      // Select all for rapid scan
      document.querySelectorAll('.target-checkbox').forEach(cb => cb.checked = true);
      updateCreditCost();
      startBatchScan();
    }, 500);
    window.navigationParams = null;
  } else {
    await loadTargets('EC2');
  }

  // Bind buttons
  document.getElementById('scan-btn')?.addEventListener('click', startBatchScan);
  document.getElementById('select-all-cb')?.addEventListener('change', toggleAll);
  document.getElementById('refresh-logs')?.addEventListener('click', clearDefaultTerminal);

  // Bind Tabs
  document.getElementById('tab-output')?.addEventListener('click', () => switchConsoleTab('output'));
  document.getElementById('tab-vectors')?.addEventListener('click', () => switchConsoleTab('vectors'));
}

function switchConsoleTab(tab) {
  const outputBody = document.getElementById('terminal-body-default');
  const vectorsBody = document.getElementById('signature-library');
  const outputTab = document.getElementById('tab-output');
  const vectorsTab = document.getElementById('tab-vectors');
  const statusLeft = document.getElementById('console-status-left');
  const statusRight = document.getElementById('console-status-right');
  const clearBtn = document.getElementById('refresh-logs');

  const activeTabClass = 'px-4 h-full border-b-2 border-[#ff9900] text-[#ff9900] font-black text-[10px] uppercase tracking-widest transition-all';
  const inactiveTabClass = 'px-4 h-full border-b-2 border-transparent text-[#9aa3ac] hover:text-white font-black text-[10px] uppercase tracking-widest transition-all';

  if (tab === 'output') {
    outputBody.style.display = 'block';
    vectorsBody.style.display = 'none';
    outputTab.className = activeTabClass;
    vectorsTab.className = inactiveTabClass;
    statusLeft.textContent = 'CONNECTED :: AWS_IAM_SESSION_SECURE';
    statusRight.textContent = 'BUFFER_STATUS :: OPTIMAL';
    clearBtn.style.visibility = 'visible';
  } else {
    outputBody.style.display = 'none';
    vectorsBody.style.display = 'block';
    outputTab.className = inactiveTabClass;
    vectorsTab.className = activeTabClass;
    statusLeft.textContent = 'REPOSITORY :: VULNERABILITY_SIGNATURES';
    statusRight.textContent = 'VERSION :: 2026.04.R2';
    clearBtn.style.visibility = 'hidden';
  }
}

async function switchTargetType(type, preselectId = null) {
  if (currentTargetType === type && !preselectId) return;
  currentTargetType = type;
  
  const ec2Btn = document.getElementById('target-ec2');
  const s3Btn = document.getElementById('target-s3');
  
  const activeClass = 'px-3 py-1 text-[10px] font-black uppercase tracking-widest rounded transition-all bg-white shadow-sm border border-slate-200 text-[#ff9900] target-type-btn';
  const inactiveClass = 'px-3 py-1 text-[10px] font-black uppercase tracking-widest rounded transition-all text-slate-500 hover:text-slate-800 target-type-btn';

  if (type === 'EC2') {
    if (ec2Btn) ec2Btn.className = activeClass;
    if (s3Btn) s3Btn.className = inactiveClass;
  } else {
    if (s3Btn) s3Btn.className = activeClass;
    if (ec2Btn) ec2Btn.className = inactiveClass;
  }
  
  await loadTargets(type, preselectId);
}

async function loadTargets(type, preselectId = null) {
  const grid = document.getElementById('instance-grid');
  if (!grid) return;
  
  grid.innerHTML = '<tr><td colspan="4" class="p-xl text-center text-secondary font-medium">Scanning region for targets...</td></tr>';
  const selectAllCb = document.getElementById('select-all-cb');
  if (selectAllCb) selectAllCb.checked = false;
  
  try {
    let targets = [];
    if (type === 'EC2') {
      const instances = await fetchInstances();
      if (instances.error) throw new Error(instances.error);
      targets = instances.map(i => ({ id: i.id, name: i.name || 'Unnamed Instance', status: i.state || 'RUNNING' }));
    } else {
      const buckets = await fetchS3Buckets();
      if (buckets.error) throw new Error(buckets.error);
      targets = buckets.map(b => ({ id: `arn:aws:s3:::${b.name}`, name: b.name, status: 'ACTIVE' }));
    }
    
    if (targets.length === 0) {
       grid.innerHTML = '<tr><td colspan="4" class="p-xl text-center text-secondary font-medium">No targets found in current region.</td></tr>';
       updateCreditCost();
       return;
    }

    grid.innerHTML = targets.map((t, i) => {
      const isRunning = t.status.toUpperCase() === 'RUNNING' || t.status.toUpperCase() === 'ACTIVE';
      
      // Pre-selection logic
      let isChecked = '';
      if (preselectId) {
        // Match by ID or Name (for S3, preselectId might be bucket name)
        if (t.id === preselectId || t.name === preselectId || t.id.includes(preselectId)) {
          isChecked = 'checked';
        }
      } else if (!preselectId && (i === 0 || i === 2)) {
        isChecked = 'checked'; // Default pre-check some for demo
      }
      
      return `
      <tr class="border-b border-[#eaeded] hover:bg-[#f8f9fa] transition-colors instance-row cursor-pointer" data-id="${t.id}" onclick="toggleRowCheckbox(this)">
        <td class="px-4 py-3">
          <input type="checkbox" class="rounded border-slate-300 text-[#ff9900] focus:ring-[#ff9900]/20 cursor-pointer target-checkbox" ${isChecked} onclick="event.stopPropagation(); updateCreditCost()" />
        </td>
        <td class="px-4 py-3 text-[#0073bb] font-bold">${t.id.length > 25 ? t.id.substring(0,25)+'...' : t.id}</td>
        <td class="px-4 py-3 font-bold text-[#16191f]">${t.name}</td>
        <td class="px-4 py-3 text-right">
          <span class="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-black ${isRunning ? 'bg-[#1d8102]/10 text-[#1d8102] border border-[#1d8102]/20' : 'bg-slate-100 text-slate-500 border border-slate-200'} uppercase tracking-widest">
            ${t.status}
          </span>
        </td>
      </tr>
      `;
    }).join('');
    
    updateCreditCost();
    
  } catch (err) {
    grid.innerHTML = `<tr><td colspan="4" class="p-xl text-center text-error bg-error/10 font-medium border-y border-error/20">Error: ${err.message}</td></tr>`;
    updateCreditCost();
  }
}

window.toggleRowCheckbox = function(row) {
  const cb = row.querySelector('.target-checkbox');
  cb.checked = !cb.checked;
  updateCreditCost();
};

function updateCreditCost() {
  const selectedCount = document.querySelectorAll('.target-checkbox:checked').length;
  document.getElementById('credit-cost').textContent = selectedCount * 2;
  
  // Sync select all checkbox
  const totalCount = document.querySelectorAll('.target-checkbox').length;
  const selectAllCb = document.getElementById('select-all-cb');
  if (selectAllCb) {
    selectAllCb.checked = totalCount > 0 && selectedCount === totalCount;
    selectAllCb.indeterminate = selectedCount > 0 && selectedCount < totalCount;
  }
}

function toggleAll(e) {
  const isChecked = e.target.checked;
  document.querySelectorAll('.target-checkbox').forEach(cb => {
    cb.checked = isChecked;
  });
  updateCreditCost();
}

function clearDefaultTerminal() {
  const t = document.getElementById('terminal-body-default');
  if(t) {
    t.innerHTML = `
      <div style="position:absolute;inset:0;background:linear-gradient(rgba(18,16,16,0) 50%, rgba(0,0,0,0.05) 50%);background-size:100% 4px;pointer-events:none;z-index:1;"></div>
      <div class="terminal-line" style="color:#5c6370;"><span style="color:#5c6370;margin-right:8px;">[${new Date().toISOString().substring(11, 19)}]</span> Console buffer cleared by operator.</div>
      <div class="terminal-line mt-4 flex items-center">
        <span style="color:#61afef;font-weight:700;margin-right:8px;">root@cloudgrid:~$</span><span style="width:8px;height:16px;background:#abb2bf;animation:blink 1s infinite;"></span>
      </div>
    `;
  }
}

async function startBatchScan() {
  if (activeScans > 0) return;
  
  const checkboxes = document.querySelectorAll('.target-checkbox:checked');
  const targetIds = Array.from(checkboxes).map(cb => cb.closest('tr').dataset.id);
  
  if (targetIds.length === 0) {
    showToast('Please select at least one target to scan.', 'warning');
    return;
  }

  const btn = document.getElementById('scan-btn');
  const terminalBody = document.getElementById('terminal-body-default');

  btn.disabled = true;
  btn.innerHTML = `<span class="material-symbols-outlined animate-spin mr-2" data-icon="sync">sync</span> Scanning...`;
  btn.style.opacity = '0.8';
  
  activeScans = targetIds.length;
  
  // Terminal initialization text
  terminalBody.innerHTML = `
    <div style="position:absolute;inset:0;background:linear-gradient(rgba(18,16,16,0) 50%, rgba(0,0,0,0.05) 50%);background-size:100% 4px;pointer-events:none;z-index:1;"></div>
    <div class="terminal-line" style="color:#ff9900;font-weight:700;font-size:11px;letter-spacing:0.1em;margin-bottom:8px;">CLOUDGRID MISSION CONTROL V3.1.2_STABLE</div>
    <div class="terminal-line" style="color:#2d3139;margin-bottom:12px;">---</div>
    <div class="terminal-line" style="color:#abb2bf;"><span style="color:#5c6370;margin-right:8px;">[${new Date().toISOString().substring(11, 19)}]</span> INITIALIZING CORE AUDIT ENGINE...</div>
    <div class="terminal-line" style="color:#61afef;"><span style="color:#5c6370;margin-right:8px;">[${new Date().toISOString().substring(11, 19)}]</span> INFO: ESTABLISHING SECURE CONNECTION TO AWS-EAST-1...</div>
    <div class="terminal-line" style="color:#abb2bf;"><span style="color:#5c6370;margin-right:8px;">[${new Date().toISOString().substring(11, 19)}]</span> AUTHENTICATION VERIFIED. OPERATOR: AWS_SYSTEM_ADMIN</div>
    <div class="terminal-line" style="color:#e5c07b;"><span style="color:#5c6370;margin-right:8px;">[${new Date().toISOString().substring(11, 19)}]</span> WARN: ${targetIds.length} TARGETS IDENTIFIED IN SCAN SCOPE.</div>
    <div class="terminal-line" style="color:#abb2bf;"><span style="color:#5c6370;margin-right:8px;">[${new Date().toISOString().substring(11, 19)}]</span> LOADING VULNERABILITY SIGNATURES V2026.04...</div>
    <div class="terminal-line" style="color:#abb2bf;margin-bottom:8px;"><span style="color:#5c6370;margin-right:8px;">[${new Date().toISOString().substring(11, 19)}]</span> COMMENCING PARALLEL EXECUTION ON ${targetIds.length} TARGETS...</div>
  `;

  showToast(`Initiating ${currentTargetType} sweep on ${targetIds.length} targets`, 'info');

  const scanPromises = targetIds.map(async (instanceId, index) => {
    try {
      const result = await triggerRealScan((update) => {
        if (update.type === 'line') {
          const l = document.createElement('div');
          let colorClass = 'text-[#27c93f]';
          if(update.lineType === 'error') colorClass = 'text-error font-bold';
          else if(update.lineType === 'warning') colorClass = 'text-primary';
          
          l.className = `terminal-line ${colorClass}`;
          const ts = new Date().toISOString().substring(11, 19);
          l.innerHTML = `<span class="text-[#666] mr-sm">[${ts}]</span> [${instanceId.substring(0,10)}] ${update.text}`;
          terminalBody.appendChild(l);
          terminalBody.scrollTop = terminalBody.scrollHeight;
        }
      }, instanceId);

    } catch (err) {
      const l = document.createElement('div');
      l.className = 'terminal-line text-error font-bold';
      l.innerHTML = `<span class="text-[#666] mr-sm">[${new Date().toISOString().substring(11, 19)}]</span> [CRITICAL FAULT] ${instanceId.substring(0,10)} - ${err.message}`;
      terminalBody.appendChild(l);
    } finally {
      activeScans--;
      if (activeScans === 0) {
        finishScan(btn, terminalBody);
      }
    }
  });

  await Promise.all(scanPromises);
}

async function finishScan(btn, terminalBody) {
  btn.disabled = false;
  btn.innerHTML = `<span class="material-symbols-outlined mr-2" data-icon="rocket_launch">rocket_launch</span> Initialize Scan`;
  btn.style.opacity = '1';
  
  showToast('Audit operations completed successfully', 'success');
  
  const l = document.createElement('div');
  l.className = 'terminal-line text-[#ff9900] font-bold mt-md';
  l.innerHTML = `<span class="text-[#666] mr-sm">[${new Date().toISOString().substring(11, 19)}]</span> SCAN COMPLETE. All targeted instances evaluated.`;
  terminalBody.appendChild(l);
  
  const prompt = document.createElement('div');
  prompt.className = 'terminal-line mt-sm flex items-center';
  prompt.innerHTML = `<span class="text-primary mr-sm">cloudgrid_admin:~$</span><span class="w-2 h-4 bg-slate-300 animate-pulse block"></span>`;
  terminalBody.appendChild(prompt);
  
  terminalBody.scrollTop = terminalBody.scrollHeight;

  // Refresh dynamic stats
  try {
    clearApiCache();
    const [stats, scanInfo] = await Promise.all([
      fetchDashboardStats(),
      fetchLatestScan()
    ]);
    
    console.log('[Scan] Refreshing stats:', { stats, scanInfo });
    
    const lastScanEl = document.getElementById('scan-stat-last');
    const threatsEl = document.getElementById('scan-stat-threats');
    const complianceEl = document.getElementById('scan-stat-compliance');
    
    if (lastScanEl) lastScanEl.textContent = timeAgo(scanInfo.lastScan);
    if (threatsEl) threatsEl.textContent = `${stats.threatsDetected} detected`;
    if (complianceEl) complianceEl.textContent = `${stats.healthPercent}%`;
  } catch (err) {
    console.error('Failed to refresh scan stats:', err);
  }
}
