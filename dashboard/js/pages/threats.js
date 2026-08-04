import { fetchThreats, simulateAttack, fetchInstances, fetchS3Buckets } from '../data.js';
import { showToast } from '../utils/toast.js';

export async function renderThreats() {
  const findings = await fetchThreats();

  // Collect unique threat instance IDs for the resource dropdown
  const instanceMap = {};
  findings.forEach(f => {
    if (f.instanceId && !instanceMap[f.instanceId]) {
      instanceMap[f.instanceId] = f.instanceName || f.instanceId;
    }
  });
  setTimeout(() => initThreatsLogic(), 50);

  return `
    <div class="page-container animate-fade-in max-w-[1400px] mx-auto py-10 px-6" id="threats-page">

      <!-- Page Header -->
      <div class="flex justify-between items-end mb-10 border-b border-slate-100 pb-6">
        <div>
          <nav class="flex text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">
            <span class="hover:text-slate-800 cursor-pointer">Security Ops</span>
            <span class="mx-2 text-slate-300">/</span>
            <span class="text-[#ff9900]">Threat Intelligence</span>
          </nav>
          <div class="flex items-center gap-4">
            <h1 class="text-3xl font-black text-slate-900 uppercase tracking-tighter">Threat Detection Center</h1>
            <div class="bg-slate-100 text-slate-600 px-3 py-1 rounded text-[10px] font-black border border-slate-200 uppercase tracking-widest">${findings.length} FINDINGS DETECTED</div>
          </div>
        </div>
        <div class="flex gap-3">
          <button class="bg-white border border-slate-200 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-slate-600 rounded-md hover:bg-slate-50 transition-all shadow-sm">
            Export Intelligence
          </button>
          <button class="bg-[#ff9900] text-white px-4 py-2 text-[10px] font-black uppercase tracking-widest rounded-md hover:bg-[#ec7211] transition-all shadow-md" onclick="window.navigateTo('scan', { autoStart: true })">
            Initiate Rapid Scan
          </button>
        </div>
      </div>

      <!-- Filter Dashboard Bar -->
      <div class="bg-white border border-[#e1e4e8] rounded-md p-4 mb-10 shadow-sm flex flex-wrap items-center justify-between gap-6">
        <div class="flex flex-wrap items-center gap-8">

          <!-- Severity Selector -->
          <div class="flex flex-col gap-2">
            <span class="text-[9px] font-black text-slate-400 uppercase tracking-widest">Filter by Severity</span>
            <div class="flex items-center gap-1 bg-slate-50 p-1 border border-slate-200 rounded">
              <button class="threat-filter-chip px-3 py-1 text-[10px] font-black uppercase tracking-widest rounded transition-all bg-[#16191f] text-white" data-filter="all" onclick="window.filterThreats('all')">All</button>
              <button class="threat-filter-chip px-3 py-1 text-[10px] font-black uppercase tracking-widest rounded transition-all text-slate-600 hover:bg-slate-100" data-filter="CRITICAL" onclick="window.filterThreats('CRITICAL')">Critical</button>
              <button class="threat-filter-chip px-3 py-1 text-[10px] font-black uppercase tracking-widest rounded transition-all text-slate-600 hover:bg-slate-100" data-filter="HIGH" onclick="window.filterThreats('HIGH')">High</button>
              <button class="threat-filter-chip px-3 py-1 text-[10px] font-black uppercase tracking-widest rounded transition-all text-slate-600 hover:bg-slate-100" data-filter="MEDIUM" onclick="window.filterThreats('MEDIUM')">Medium</button>
            </div>
          </div>

          <!-- Unit Selector -->
          ${Object.keys(instanceMap).length > 0 ? `
            <div class="flex flex-col gap-2">
              <span class="text-[9px] font-black text-slate-400 uppercase tracking-widest">Target Unit</span>
              <select id="instance-filter" onchange="window.filterByInstance(this.value)"
                class="p-2 text-[11px] font-black text-slate-900 border border-slate-200 rounded bg-white cursor-pointer min-w-[200px] uppercase tracking-tight focus:ring-2 focus:ring-[#ff9900]/20 focus:border-[#ff9900] outline-none">
                <option value="all">ANY RESOURCE</option>
                ${Object.entries(instanceMap).map(([id, name]) =>
                  `<option value="${id}">${name.toUpperCase()}</option>`
                ).join('')}
              </select>
            </div>
          ` : ''}
        </div>

        <!-- Resource Protocol Toggle -->
        <div class="flex flex-col gap-2 items-end">
          <span class="text-[9px] font-black text-slate-400 uppercase tracking-widest">Protocol Type</span>
          <div class="flex bg-slate-50 rounded border border-slate-200 p-1">
            <button id="res-type-all" onclick="window.filterByResourceType('all')"
              class="px-4 py-1 text-[10px] font-black uppercase tracking-widest rounded bg-white border border-slate-200 text-slate-900 shadow-sm transition-all">
              All
            </button>
            <button id="res-type-ec2" onclick="window.filterByResourceType('ec2')"
              class="px-4 py-1 text-[10px] font-black uppercase tracking-widest rounded text-slate-400 hover:text-slate-600 transition-all">
              EC2 Compute
            </button>
            <button id="res-type-s3" onclick="window.filterByResourceType('s3')"
              class="px-4 py-1 text-[10px] font-black uppercase tracking-widest rounded text-slate-400 hover:text-slate-600 transition-all">
              S3 Storage
            </button>
          </div>
        </div>
      </div>

      <!-- Findings Data Grid -->
      ${findings.length === 0 ? `
        <div class="bg-white rounded-md border border-[#e1e4e8] shadow-sm flex flex-col items-center justify-center py-24 text-center">
          <span class="material-symbols-outlined text-[48px] text-slate-200 mb-4" style="font-variation-settings:'wght' 200;">shield</span>
          <h3 class="text-xs font-black text-slate-900 uppercase tracking-widest mb-2">Perimeter Secure</h3>
          <p class="text-[11px] text-slate-500 font-bold uppercase tracking-tight mb-6">No threat signatures detected in current scan cycle.</p>
          <button class="px-5 py-2.5 bg-[#ff9900] text-white text-[10px] font-black uppercase tracking-widest rounded-md transition-all shadow-md hover:bg-[#ec7211]" onclick="window.navigateTo('scan')">Execute Deep Scan</button>
        </div>
      ` : `
        <div class="bg-white rounded-md border border-[#e1e4e8] shadow-sm overflow-hidden flex flex-col mb-10">
          <div class="overflow-auto max-h-[calc(100vh-320px)]">
            <table class="w-full text-left border-collapse" id="threats-table">
              <thead class="sticky top-0 z-10 bg-slate-50 border-b border-[#eaeded]">
                <tr>
                  <th style="padding:12px 16px;font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;color:#68707c;width:120px;">Severity</th>
                  <th style="padding:12px 16px;font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;color:#68707c;width:200px;">Target Resource</th>
                  <th style="padding:12px 16px;font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;color:#68707c;">Issue Signature</th>
                  <th style="padding:12px 16px;font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;color:#68707c;width:150px;">Ops Status</th>
                  <th style="padding:12px 16px;font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;color:#68707c;width:160px;text-align:right;">Detected (UTC)</th>
                  <th style="padding:12px 16px;width:60px;"></th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#eaeded]" id="threats-table-body">
                ${findings.map((f, i) => renderThreatRow(f, i)).join('')}
              </tbody>
            </table>
          </div>
          <!-- Grid Footer -->
          <div class="p-4 bg-slate-50 flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-slate-400 border-t border-[#eaeded]">
            <div class="flex items-center gap-3">
              <span class="material-symbols-outlined text-[16px]">verified_user</span>
              Intelligence provided by <span class="text-[#0073bb] font-black">CloudGrid AI-Shield</span> v3.4.0
            </div>
            <div class="flex items-center gap-6">
              <span class="text-slate-900">Telemetry Stream: Active</span>
              <div class="flex border border-slate-200 rounded overflow-hidden shadow-sm">
                <button class="p-1.5 bg-white hover:bg-slate-50 border-r border-slate-200 disabled:opacity-30"><span class="material-symbols-outlined text-slate-600">chevron_left</span></button>
                <button class="p-1.5 bg-white hover:bg-slate-50"><span class="material-symbols-outlined text-slate-600">chevron_right</span></button>
              </div>
            </div>
          </div>
        </div>
      `}
    </div>
  `;
}

function renderThreatRow(finding, index) {
  const sev = (finding.severity || 'LOW').toUpperCase();
  const sevColors = {
    CRITICAL: 'bg-[#fdf3f2] text-[#d13212] border-[#f8d7da]',
    HIGH:     'bg-[#fff7e6] text-[#ec7211] border-[#ffe5b3]',
    MEDIUM:   'bg-[#fcf8e3] text-[#8a6d3b] border-[#faebcc]',
    LOW:      'bg-[#f0f2f5] text-[#68707c] border-[#d1d5db]',
  };
  const sevClass = sevColors[sev] || sevColors.LOW;

  const ts = finding.timestamp || finding.detectedAt;
  const dateStr = ts ? new Date(ts).toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase() : '—';
  const timeStr = ts ? new Date(ts).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }) : '';

  return `
    <tr class="threat-data-row hover:bg-slate-50 transition-colors group" data-severity="${sev}">
      <!-- SEVERITY -->
      <td style="padding:12px 16px;">
        <span class="inline-block px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest border ${sevClass}">${sev}</span>
      </td>

      <!-- RESOURCE -->
      <td style="padding:12px 16px;">
        <div class="font-mono text-[11px] text-[#0073bb] font-black truncate max-w-[180px] hover:underline cursor-pointer">${finding.instanceId || 'GLOBAL'}</div>
        <div class="text-[10px] font-black text-slate-400 mt-0.5 truncate max-w-[180px] uppercase tracking-tight">${finding.instanceName || 'CLOUD SERVICE'}</div>
      </td>

      <!-- INTELLIGENCE -->
      <td style="padding:12px 16px;">
        <div class="text-[11px] font-black text-slate-900 uppercase tracking-tight leading-snug">${finding.issue || finding.type || '—'}</div>
        <div class="text-[9px] font-black text-slate-400 mt-0.5 uppercase tracking-widest">${finding.category || 'SECURITY ALERT'}</div>
      </td>

      <!-- STATUS -->
      <td style="padding:12px 16px;">
        ${getStatusBadge(finding.status)}
      </td>

      <!-- DETECTED AT -->
      <td style="padding:12px 16px;text-align:right;">
        <div class="font-mono text-[10px] font-black text-slate-700">${dateStr}</div>
        <div class="font-mono text-[10px] text-slate-400">${timeStr}</div>
      </td>

      <!-- EXPAND -->
      <td style="padding:12px 16px;text-align:center;">
        <button class="p-1 rounded bg-white border border-slate-200 text-slate-400 hover:text-slate-900 hover:border-slate-400 transition-all shadow-sm"
          onclick="window.toggleThreatDetail('${finding.id}')" title="View Evidence">
          <span class="material-symbols-outlined text-[18px]" data-icon="expand_more">expand_more</span>
        </button>
      </td>
    </tr>

    <!-- EXPANDABLE DETAIL ROW -->
    <tr id="detail-${finding.id}" class="threat-detail-row hidden bg-slate-50/50">
      <td colspan="6" class="px-6 pb-6 pt-2">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6 border border-slate-200 rounded-md p-5 bg-white shadow-inner">
          <!-- Evidence -->
          <div>
            <div class="flex items-center gap-2 mb-3">
              <span class="material-symbols-outlined text-[16px] text-slate-400">code</span>
              <span class="text-[10px] font-black text-slate-900 uppercase tracking-widest">Digital Evidence Log</span>
            </div>
            <pre class="text-[10px] font-mono text-[#1d8102] bg-[#f8f9fa] rounded border border-slate-200 p-4 overflow-x-auto max-h-48 whitespace-pre-wrap break-all leading-relaxed">${finding.evidence || finding.details || 'NO_EVIDENCE_CAPTURED'}</pre>
          </div>
          <!-- Remediation -->
          <div>
            <div class="flex items-center gap-2 mb-3">
              <span class="material-symbols-outlined text-[16px] text-[#ff9900]">healing</span>
              <span class="text-[10px] font-black text-slate-900 uppercase tracking-widest">Remediation Protocol</span>
            </div>
            <p class="text-[11px] font-bold text-slate-600 mb-4 uppercase tracking-tight">${finding.action || 'Manual operator intervention required'}</p>
            ${finding.command ? `
              <div class="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Automated Fix Command</div>
              <div class="relative group">
                <code class="block text-[10px] font-mono text-slate-900 bg-[#16191f] text-white px-4 py-3 rounded border border-slate-700 overflow-x-auto whitespace-pre font-bold shadow-lg">$ ${finding.command}</code>
                <button class="absolute right-3 top-3 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-700 text-white p-1 rounded hover:bg-[#ff9900]" onclick="navigator.clipboard.writeText('${finding.command}')">
                   <span class="material-symbols-outlined text-[14px]">content_copy</span>
                </button>
              </div>
            ` : ''}
          </div>
        </div>
      </td>
    </tr>
  `;
}

function getStatusBadge(status) {
  const s = (status || '').toLowerCase();
  const commonClasses = "inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest border whitespace-nowrap";
  
  if (s === 'remediated' || s === 'success')
    return `<span class="${commonClasses} bg-[#f0fdf4] text-[#1d8102] border-[#bcf0da]"><span class="w-1.5 h-1.5 rounded-full bg-[#1d8102]"></span>SUCCESS</span>`;
  if (s === 'blocked')
    return `<span class="${commonClasses} bg-[#fef2f2] text-[#d13212] border-[#fecaca]"><span class="w-1.5 h-1.5 rounded-full bg-[#d13212]"></span>BLOCKED</span>`;
  if (s === 'detected')
    return `<span class="${commonClasses} bg-[#fff7ed] text-[#ec7211] border-[#fed7aa] animate-pulse"><span class="w-1.5 h-1.5 rounded-full bg-[#ec7211]"></span>DETECTED</span>`;
  return `<span class="${commonClasses} bg-slate-50 text-slate-400 border-slate-200"><span class="w-1.5 h-1.5 rounded-full bg-slate-300"></span>MONITORING</span>`;
}

// ── Global handlers ──────────────────────────
window.filterThreats = function(severity) {
  const rows = document.querySelectorAll('#threats-table tbody tr.threat-data-row');
  const chips = document.querySelectorAll('.threat-filter-chip');
  
  chips.forEach(c => {
    c.className = 'threat-filter-chip px-3 py-1 text-[10px] font-black uppercase tracking-widest rounded transition-all text-slate-600 hover:bg-slate-100';
  });
  
  const active = document.querySelector(`[data-filter="${severity}"]`);
  if (active) active.className = 'threat-filter-chip px-3 py-1 text-[10px] font-black uppercase tracking-widest rounded transition-all bg-[#16191f] text-white shadow-sm';

  rows.forEach(row => {
    const rowSev = row.dataset.severity;
    const show = severity === 'all' || rowSev === severity;
    row.style.display = show ? '' : 'none';
    const detailRows = row.nextElementSibling;
    if (detailRows && detailRows.classList.contains('threat-detail-row')) {
      if (!show) detailRows.classList.add('hidden');
    }
  });
};

window.filterByInstance = function(instanceId) {
  const rows = document.querySelectorAll('#threats-table tbody tr.threat-data-row');
  rows.forEach(row => {
    const resource = row.querySelector('td:nth-child(2) .font-mono')?.textContent?.trim() || '';
    const show = instanceId === 'all' || resource === instanceId;
    row.style.display = show ? '' : 'none';
    const detailRow = row.nextElementSibling;
    if (detailRow && detailRow.classList.contains('threat-detail-row')) {
      if (!show) detailRow.classList.add('hidden');
    }
  });
};

window.toggleThreatDetail = function(id) {
  const detail = document.getElementById(`detail-${id}`);
  if (detail) {
    const isHidden = detail.classList.contains('hidden');
    
    // Hide all other details first
    document.querySelectorAll('.threat-detail-row').forEach(r => r.classList.add('hidden'));
    document.querySelectorAll('[data-icon="expand_more"]').forEach(i => i.style.transform = '');

    if (isHidden) {
      detail.classList.remove('hidden');
      const parentRow = detail.previousElementSibling;
      const icon = parentRow?.querySelector('[data-icon="expand_more"]');
      if (icon) {
        icon.style.transform = 'rotate(180deg)';
        icon.style.transition = 'transform 0.2s cubic-bezier(0.4, 0, 0.2, 1)';
      }
    }
  }
};

// ── Resource Type Toggle (EC2 / S3 / All) ────────────────────
window.filterByResourceType = async function(type) {
  const allBtn  = document.getElementById('res-type-all');
  const ec2Btn  = document.getElementById('res-type-ec2');
  const s3Btn   = document.getElementById('res-type-s3');
  
  const activeClass   = 'px-4 py-1 text-[10px] font-black uppercase tracking-widest rounded bg-white border border-slate-200 text-slate-900 shadow-sm transition-all';
  const inactiveClass = 'px-4 py-1 text-[10px] font-black uppercase tracking-widest rounded text-slate-400 hover:text-slate-600 transition-all';

  if (allBtn)  allBtn.className  = type === 'all'  ? activeClass : inactiveClass;
  if (ec2Btn)  ec2Btn.className  = type === 'ec2'  ? activeClass : inactiveClass;
  if (s3Btn)   s3Btn.className   = type === 's3'   ? activeClass : inactiveClass;

  const rows = document.querySelectorAll('#threats-table tbody tr.threat-data-row');
  rows.forEach(row => {
    const resourceCell = row.querySelector('td:nth-child(2) .font-mono')?.textContent?.trim() || '';
    let show = true;
    if (type === 'ec2') show = resourceCell.startsWith('i-');
    if (type === 's3')  show = resourceCell.startsWith('s3://') || resourceCell.includes('s3-') || resourceCell.toLowerCase().includes('s3');
    row.style.display = show ? '' : 'none';
    const detailRow = row.nextElementSibling;
    if (detailRow && detailRow.classList.contains('threat-detail-row') && !show) {
      detailRow.classList.add('hidden');
    }
  });

  const dropdown = document.getElementById('instance-filter');
  if (!dropdown) return;

  dropdown.innerHTML = '<option value="all">SYNCING TELEMETRY...</option>';
  dropdown.disabled = true;

  try {
    let liveResources = [];

    if (type === 'ec2' || type === 'all') {
      const instances = await fetchInstances();
      if (Array.isArray(instances)) {
        instances.forEach(i => {
          liveResources.push({ id: i.id, name: i.name || i.id, group: 'EC2' });
        });
      }
    }

    if (type === 's3' || type === 'all') {
      const buckets = await fetchS3Buckets();
      if (Array.isArray(buckets)) {
        buckets.forEach(b => {
          liveResources.push({ id: `s3://${b.name}`, name: b.name, group: 'S3' });
        });
      }
    }

    dropdown.innerHTML = '<option value="all">ANY RESOURCE</option>';
    if (liveResources.length > 0) {
      liveResources.forEach(r => {
        const opt = document.createElement('option');
        opt.value = r.id;
        opt.textContent = `${r.group} | ${r.name.toUpperCase()}`;
        dropdown.appendChild(opt);
      });
    }
  } catch (err) {
  } finally {
    dropdown.disabled = false;
  }
};

async function initThreatsLogic() {
  const params = window.navigationParams;
  if (params && params.resourceId) {
    const resourceId = params.resourceId;
    
    // Select the resource in the dropdown if it exists
    const dropdown = document.getElementById('instance-filter');
    if (dropdown) {
      // Wait a bit for the dropdown to be populated if it's dynamic
      setTimeout(() => {
        const options = Array.from(dropdown.options);
        const match = options.find(opt => opt.value === resourceId || opt.value.includes(resourceId));
        if (match) {
          dropdown.value = match.value;
          window.filterByInstance(match.value);
        } else {
          // Fallback: search-like filter
          window.filterByInstance(resourceId);
        }
      }, 800); // Slightly longer for dynamic data
    } else {
       window.filterByInstance(resourceId);
    }

    // Clear params after use
    window.navigationParams = null;
  }
}

