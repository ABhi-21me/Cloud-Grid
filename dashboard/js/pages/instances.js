/* ============================================
   INSTANCES PAGE — AWS Console Style (Live Data)
   ============================================ */
import { fetchInstances, fetchDashboardStats } from '../data.js';
import { escapeHTML } from '../utils/security.js';

// Expose functions to window for inline event handlers
window.setEc2View = function(mode) {
  const tableView = document.getElementById('ec2-table-view');
  const cardView = document.getElementById('ec2-card-view');
  const btnTable = document.getElementById('view-mode-table');
  const btnCard = document.getElementById('view-mode-card');
  
  if (!tableView || !cardView) return;

  if (mode === 'card') {
    tableView.classList.add('hidden');
    cardView.classList.remove('hidden');
    if (btnCard) btnCard.classList.add('bg-white', 'shadow-sm', 'text-primary');
    if (btnTable) {
      btnTable.classList.remove('bg-white', 'shadow-sm', 'text-primary');
      btnTable.classList.add('text-slate-500');
    }
  } else {
    cardView.classList.add('hidden');
    tableView.classList.remove('hidden');
    if (btnTable) btnTable.classList.add('bg-white', 'shadow-sm', 'text-primary');
    if (btnCard) {
      btnCard.classList.remove('bg-white', 'shadow-sm', 'text-primary');
      btnCard.classList.add('text-slate-500');
    }
  }
  localStorage.setItem('ec2_view_mode', mode);
};

window.applyEc2Filters = function() {
  const statusSelect = document.querySelector('.ec2-filter-select-status');
  const searchInput = document.getElementById('ec2-search-input');

  if (!statusSelect || !searchInput) return;

  const selectedStatus = statusSelect.value;
  const searchString = searchInput.value.toLowerCase().trim();

  // Persist to localStorage
  localStorage.setItem('ec2_filter_status', selectedStatus);
  
  const items = document.querySelectorAll('.ec2-list-item');
  items.forEach(item => {
    const text = item.getAttribute('data-search-text') || '';
    const statusMatch = !selectedStatus || text.includes('status:' + selectedStatus);
    const searchMatch = !searchString || text.includes('name:' + searchString);
    
    if (statusMatch && searchMatch) {
      item.classList.remove('hidden');
    } else {
      item.classList.add('hidden');
    }
  });
};

export async function renderInstances() {
  const [instances, stats] = await Promise.all([
    fetchInstances(),
    fetchDashboardStats()
  ]);
  
  const total = instances.error ? 0 : instances.length;
  const running = instances.error ? 0 : instances.filter(i => i.state === 'running').length;
  const avgCpu = instances.error || total === 0 ? 0 : (instances.reduce((acc, i) => acc + (i.cpu || 0), 0) / total).toFixed(1);

  // Apply saved states after a short delay to ensure DOM is ready
  setTimeout(() => {
    const savedMode = localStorage.getItem('ec2_view_mode') || 'table';
    if (window.setEc2View) window.setEc2View(savedMode);
    if (window.applyEc2Filters) window.applyEc2Filters();
  }, 50);

  return `
    <div class="page-container animate-fade-in max-w-[1400px] mx-auto py-10 px-6">
      <!-- Page Header -->
      <div class="flex justify-between items-end mb-10 border-b border-slate-100 pb-6">
        <div>
          <nav class="flex text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">
            <span class="hover:text-slate-800 cursor-pointer">Compute</span>
            <span class="mx-2 text-slate-300">/</span>
            <span class="text-[#ff9900]">EC2 Instances</span>
          </nav>
          <div class="flex items-center gap-4">
            <h1 class="text-3xl font-black text-slate-900 uppercase tracking-tighter">Infrastructure Fleet</h1>
            <div class="bg-slate-100 text-slate-600 px-3 py-1 rounded text-[10px] font-black border border-slate-200 uppercase tracking-widest">${total} TOTAL UNITS</div>
          </div>
        </div>
        <div class="flex items-center gap-3 bg-[#0f1117] text-white px-4 py-2 rounded-md border border-slate-800 shadow-lg">
          <div class="relative flex h-2.5 w-2.5">
            <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#ff9900] opacity-75"></span>
            <span class="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#ff9900]"></span>
          </div>
          <span class="text-[10px] font-black uppercase tracking-widest text-slate-300">Fleet Monitor: Active</span>
        </div>
      </div>

      <!-- Telemetry summary -->
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:14px;" class="mb-10">
        <div style="background:#fff;border:1px solid #e1e4e8;border-top:3px solid #1d8102;padding:16px 20px;display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;">
            <span style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.09em;color:#68707c;">Active Units</span>
            <span class="material-symbols-outlined" style="font-size:16px;color:#1d8102;" data-icon="check_circle">check_circle</span>
          </div>
          <div>
            <div style="font-size:24px;font-weight:800;color:#16191f;font-family:'JetBrains Mono',monospace;line-height:1;">${running}</div>
            <div style="font-size:11px;color:#68707c;margin-top:4px;">RUNNING STATE</div>
          </div>
        </div>
        
        <div style="background:#fff;border:1px solid #e1e4e8;border-top:3px solid #d13212;padding:16px 20px;display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;">
            <span style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.09em;color:#68707c;">Fleet Risks</span>
            <span class="material-symbols-outlined" style="font-size:16px;color:#d13212;" data-icon="warning">warning</span>
          </div>
          <div>
            <div style="font-size:24px;font-weight:800;color:#d13212;font-family:'JetBrains Mono',monospace;line-height:1;">${stats?.threatsDetected || 0}</div>
            <div style="font-size:11px;color:#68707c;margin-top:4px;">CRITICAL THREATS</div>
          </div>
        </div>

        <div style="background:#fff;border:1px solid #e1e4e8;border-top:3px solid #ff9900;padding:16px 20px;display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;">
            <span style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.09em;color:#68707c;">Average Load</span>
            <span class="material-symbols-outlined" style="font-size:16px;color:#ff9900;" data-icon="insights">insights</span>
          </div>
          <div>
            <div style="font-size:24px;font-weight:800;color:#16191f;font-family:'JetBrains Mono',monospace;line-height:1;">${avgCpu}%</div>
            <div class="w-full bg-slate-100 h-1 mt-2">
              <div class="bg-[#ff9900] h-full" style="width: ${avgCpu}%"></div>
            </div>
          </div>
        </div>

        <div style="background:#fff;border:1px solid #e1e4e8;border-top:3px solid #0073bb;padding:16px 20px;display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;">
            <span style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.09em;color:#68707c;">Safety Rating</span>
            <span class="material-symbols-outlined" style="font-size:16px;color:#0073bb;" data-icon="verified_user">verified_user</span>
          </div>
          <div>
            <div style="font-size:24px;font-weight:800;color:#16191f;font-family:'JetBrains Mono',monospace;line-height:1;">${stats?.healthPercent || 100}%</div>
            <div style="font-size:11px;color:#68707c;margin-top:4px;">REMEDIATION RATE</div>
          </div>
        </div>
      </div>

      ${instances.error ? `
        <div class="bg-red-50 border border-red-200 p-8 text-red-900 mb-10 rounded-md">
          <div class="flex items-center gap-3 mb-4">
            <span class="material-symbols-outlined text-red-600">error</span>
            <strong class="text-lg uppercase tracking-tight">AWS Connectivity Failure</strong>
          </div>
          <p class="mb-6 opacity-80 text-sm leading-relaxed">${instances.error}</p>
          <button onclick="window.navigateTo('credentials')" class="bg-red-600 text-white px-4 py-2 rounded font-black text-[10px] uppercase tracking-widest hover:bg-red-700 transition-all">Reconfigure Credentials</button>
        </div>
      ` : instances.length === 0 ? `
        <div class="bg-white border border-[#eaeded] p-12 text-center text-slate-400 mb-10 rounded-md shadow-sm">
          <span class="material-symbols-outlined text-4xl mb-4 block" style="font-variation-settings: 'wght' 200;">search_off</span>
          <p class="font-bold uppercase tracking-widest text-[11px]">No active EC2 instances found in the configured region scope.</p>
        </div>
      ` : `
        <!-- Filters & Search -->
        <div class="bg-white border border-[#e1e4e8] p-3 flex flex-wrap items-center gap-4 mb-6 rounded-md shadow-sm">
          <div class="flex-1 flex items-center border border-[#eaeded] px-4 py-2 rounded shadow-inner bg-slate-50 focus-within:bg-white focus-within:ring-2 focus-within:ring-[#ff9900]/20 transition-all">
            <span class="material-symbols-outlined text-slate-400 mr-3 text-[20px]">search</span>
            <input class="w-full bg-transparent border-none focus:ring-0 text-sm font-medium placeholder-slate-400" id="ec2-search-input" onkeyup="window.applyEc2Filters()" placeholder="Filter instances by name or metadata..." type="text"/>
          </div>
          
          <div class="flex items-center gap-4">
            <div class="flex flex-col">
              <span class="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1 ml-1">Lifecycle State</span>
              <select class="ec2-filter-select-status min-w-[140px] border border-[#eaeded] bg-white px-3 py-1.5 text-xs font-bold text-slate-700 focus:border-[#ff9900] focus:ring-1 focus:ring-[#ff9900] rounded" onchange="window.applyEc2Filters()">
                <option value="">ALL INSTANCES</option>
                <option value="running">RUNNING ONLY</option>
                <option value="stopped">STOPPED ONLY</option>
              </select>
            </div>
            
            <div style="width:1px;height:36px;background:#eaeded;"></div>
            
            <div class="flex items-center bg-slate-100 p-1 rounded">
              <button onclick="window.setEc2View('table')" id="view-mode-table" class="px-2 py-1.5 rounded transition-all">
                <span class="material-symbols-outlined text-[18px]">format_list_bulleted</span>
              </button>
              <button onclick="window.setEc2View('card')" id="view-mode-card" class="px-2 py-1.5 rounded transition-all">
                <span class="material-symbols-outlined text-[18px]">grid_view</span>
              </button>
            </div>
            
            <button class="bg-[#0f1117] text-white p-2 rounded hover:bg-slate-800 transition-all shadow-md" onclick="window.navigateTo('instances')" title="Refresh telemetry data">
              <span class="material-symbols-outlined text-[18px] block">refresh</span>
            </button>
          </div>
        </div>

        <!-- View Containers -->
        <div id="ec2-table-view" class="hidden">
          <div class="bg-white border border-[#e1e4e8] rounded-md shadow-sm overflow-hidden mb-10">
            <table class="w-full text-left border-collapse min-w-[1000px]">
              <thead style="background:#f8f9fa;border-bottom:1px solid #eaeded;">
                <tr>
                  <th style="padding:12px 16px;font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;color:#68707c;">Resource Identity</th>
                  <th style="padding:12px 16px;font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;color:#68707c;">Unit ID</th>
                  <th style="padding:12px 16px;font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;color:#68707c;">Status</th>
                  <th style="padding:12px 16px;font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;color:#68707c;">Class</th>
                  <th style="padding:12px 16px;font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;color:#68707c;">Utilization</th>
                  <th style="padding:12px 16px;font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;color:#68707c;text-align:right;">Operations</th>
                </tr>
              </thead>
              <tbody style="font-size:12px;" id="instances-table-body">
                ${instances.map((inst, i) => renderInstanceRow(inst, i)).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div id="ec2-card-view" class="hidden">
          <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-2 gap-6 mb-10">
            ${instances.map((inst, i) => renderInstanceCard(inst, i)).join('')}
          </div>
        </div>

        <div class="px-6 py-3 flex items-center justify-between bg-white border border-[#e1e4e8] text-[10px] font-black uppercase tracking-widest text-slate-500 rounded-md mb-10 shadow-sm">
          <div class="flex items-center gap-6">
            <span class="flex items-center gap-2">Units per page: <b class="text-slate-900">10</b> <span class="material-symbols-outlined text-[14px]">expand_more</span></span>
            <span>Displaying 1-${instances.length} of ${instances.length} units in fleet</span>
          </div>
          <div class="flex items-center gap-2">
            <button class="p-1 text-slate-300 cursor-not-allowed"><span class="material-symbols-outlined">chevron_left</span></button>
            <button class="w-6 h-6 bg-[#ff9900] text-white rounded flex items-center justify-center">1</button>
            <button class="p-1 text-slate-600 hover:text-[#ff9900]"><span class="material-symbols-outlined">chevron_right</span></button>
          </div>
        </div>
      `}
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

function renderInstanceRow(inst, index) {
  const uptime = getUptime(inst.launchTime);
  
  let statusBadge = '<span class="flex items-center gap-1.5 px-2 py-0.5 rounded-sm bg-[#1d8102]/10 text-[#1d8102] font-black text-[9px] uppercase tracking-widest border border-[#1d8102]/20"><span class="w-1.5 h-1.5 bg-[#1d8102] rounded-full animate-pulse"></span> running</span>';
  
  if (inst.state === 'stopped') {
    statusBadge = '<span class="flex items-center gap-1.5 px-2 py-0.5 rounded-sm bg-slate-100 text-slate-500 font-black text-[9px] uppercase tracking-widest border border-slate-200"><span class="w-1.5 h-1.5 bg-slate-400 rounded-full"></span> stopped</span>';
  }

  return `
    <tr class="border-b border-[#eaeded] hover:bg-slate-50 transition-colors group ec2-list-item font-medium text-slate-700" data-search-text="status:${escapeHTML(inst.state)} name:${escapeHTML(inst.name.toLowerCase())}">
      <td style="padding:12px 16px;font-weight:700;color:#16191f;">${escapeHTML(inst.name)}</td>
      <td style="padding:12px 16px;color:#0073bb;font-family:'JetBrains Mono',monospace;font-size:11px;font-weight:700;" class="hover:underline cursor-pointer uppercase">${escapeHTML(inst.id)}</td>
      <td style="padding:12px 16px;">${statusBadge}</td>
      <td style="padding:12px 16px;font-family:'JetBrains Mono',monospace;font-size:11px;color:#68707c;">${escapeHTML(inst.type)}</td>
      <td style="padding:12px 16px;">
        <div class="flex flex-col gap-1">
          <div class="flex items-center justify-between text-[9px] font-black text-slate-400 uppercase tracking-widest"><span>CPU LOAD</span><span>${inst.cpu}%</span></div>
          <div class="flex gap-[1.5px] h-3 items-end opacity-60">
            <div class="w-[2px] bg-[#0073bb] h-[20%]"></div>
            <div class="w-[2px] bg-[#0073bb] h-[35%]"></div>
            <div class="w-[2px] bg-[#0073bb] h-[50%]"></div>
            <div class="w-[2px] bg-[#0073bb] h-[42%]"></div>
            <div class="w-[2px] bg-[#ff9900] h-[${Math.max(15, inst.cpu)}%]"></div>
          </div>
        </div>
      </td>
      <td style="padding:12px 16px;text-align:right;">
        <div class="flex gap-2 justify-end transition-opacity">
          <button class="text-[10px] font-black uppercase tracking-widest px-3 py-1 bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200 transition-all rounded-sm" onclick="window.navigateTo('scan', { resourceId: '${inst.id}', resourceType: 'ec2' })">Scan</button>
          <button class="text-[10px] font-black uppercase tracking-widest px-3 py-1 bg-[#ff9900] text-white hover:bg-[#ec7211] transition-all rounded-sm shadow-sm" onclick="window.navigateTo('threats', { resourceId: '${inst.id}' })">Manage</button>
        </div>
      </td>
    </tr>
  `;
}

function renderInstanceCard(inst, index) {
  const uptime = getUptime(inst.launchTime);
  
  let statusBadge = '<span class="flex items-center gap-1.5 px-2 py-0.5 rounded-sm bg-[#1d8102]/10 text-[#1d8102] font-black text-[9px] uppercase tracking-widest border border-[#1d8102]/20"><span class="w-1.5 h-1.5 bg-[#1d8102] rounded-full animate-pulse"></span> RUNNING</span>';
  if (inst.state === 'stopped') {
    statusBadge = '<span class="flex items-center gap-1.5 px-2 py-0.5 rounded-sm bg-slate-100 text-slate-500 font-black text-[9px] uppercase tracking-widest border border-slate-200"><span class="w-1.5 h-1.5 bg-slate-400 rounded-full"></span> STOPPED</span>';
  }
  
  return `
    <div class="bg-white border border-[#e1e4e8] p-6 rounded-md transition-all group ec2-list-item flex flex-col shadow-sm hover:shadow-md hover:border-[#ff9900]/30" data-search-text="status:${inst.state} name:${inst.name.toLowerCase()}">
      <div class="flex justify-between items-start mb-6 pb-4 border-b border-slate-50">
        <div>
          <div class="flex items-center gap-3 mb-2">
            <h3 class="text-base font-black text-[#16191f] uppercase tracking-tight">${escapeHTML(inst.name)}</h3>
            ${statusBadge}
          </div>
          <span class="text-[11px] font-bold font-mono text-[#E68A00] bg-[#FF9900]/10 px-2 py-0.5 rounded-sm border border-[#FF9900]/20 uppercase tracking-tight">${escapeHTML(inst.id)}</span>
        </div>
      </div>
      
      <div class="grid grid-cols-2 gap-4 mb-6">
        <div class="flex flex-col bg-slate-50 p-2 rounded border border-slate-100">
          <span class="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Public Endpoint</span>
          <span class="text-[11px] font-bold text-slate-700 font-mono">${escapeHTML(inst.publicIp || 'None')}</span>
        </div>
        <div class="flex flex-col bg-slate-50 p-2 rounded border border-slate-100">
          <span class="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Internal Network</span>
          <span class="text-[11px] font-bold text-slate-700 font-mono">${escapeHTML(inst.privateIp)}</span>
        </div>
        <div class="flex flex-col">
          <span class="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Unit Class</span>
          <span class="text-[11px] font-black text-slate-900 uppercase font-mono">${escapeHTML(inst.type)}</span>
        </div>
        <div class="flex flex-col">
          <span class="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Fleet Uptime</span>
          <span class="text-[11px] font-black text-slate-900 uppercase font-mono">${uptime}</span>
        </div>
      </div>
      
      <div class="space-y-4 mb-8 bg-slate-50 p-4 rounded border border-slate-100">
        <div class="space-y-1.5">
          <div class="flex justify-between text-[9px] font-black text-slate-500 uppercase tracking-widest">
            <span>CPU Resource Utilization</span>
            <span class="text-[#1d8102]">${inst.cpu}%</span>
          </div>
          <div class="h-1.5 w-full bg-slate-200 rounded-sm overflow-hidden border border-slate-300 shadow-inner">
            <div class="h-full bg-[#1d8102] shadow-[0_0_8px_rgba(29,129,2,0.3)]" style="width: ${inst.cpu}%"></div>
          </div>
        </div>
        <div class="flex gap-4">
          <div class="flex-1 py-1 px-2 border border-slate-200 rounded-sm bg-white">
            <span class="text-[7px] font-black text-slate-400 uppercase tracking-tighter block mb-0.5">Availability Zone</span>
            <span class="text-[9px] font-black text-slate-700 uppercase">${escapeHTML(inst.az)}</span>
          </div>
          <div class="flex-1 py-1 px-2 border border-slate-200 rounded-sm bg-white">
            <span class="text-[7px] font-black text-slate-400 uppercase tracking-tighter block mb-0.5">Control Stack</span>
            <span class="text-[9px] font-black text-slate-700 uppercase">SSM: ${escapeHTML(inst.ssmStatus)}</span>
          </div>
        </div>
      </div>
      
      <div class="flex gap-2 mt-auto">
        <button class="flex-1 bg-[#0f1117] text-white font-black py-2.5 rounded-sm text-[10px] uppercase tracking-widest hover:bg-slate-800 transition-all flex items-center justify-center gap-2 shadow-md" onclick="window.navigateTo('scan', { resourceId: '${inst.id}', resourceType: 'ec2', autoStart: true })">
          <span class="material-symbols-outlined text-[14px]">bolt</span> SCAN
        </button>
        <button class="flex-1 bg-white border border-slate-200 text-slate-700 font-black py-2.5 rounded-sm text-[10px] uppercase tracking-widest hover:bg-slate-50 transition-all flex items-center justify-center gap-2" onclick="window.navigateTo('threats', { resourceId: '${inst.id}' })">
          <span class="material-symbols-outlined text-[14px]">security</span> MANAGE
        </button>
      </div>
    </div>
  `;
}
