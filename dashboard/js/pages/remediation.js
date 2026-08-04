import { fetchRemediationLogs } from '../data.js';
import { escapeHTML } from '../utils/security.js';

export async function renderRemediation() {
  const logs = await fetchRemediationLogs();

  const total = logs.length;
  const failed = logs.filter(l => l.displayStatus !== 'Success').length;
  const successRate = total > 0 ? (((total - failed) / total) * 100).toFixed(1) : 100.0;

  return `
    <div class="page-container animate-fade-in max-w-[1400px] mx-auto py-10 px-6" id="remediation-page">
      <!-- Page Header -->
      <div class="flex justify-between items-end mb-10 border-b border-slate-100 pb-6">
        <div>
          <nav class="flex text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">
            <span class="hover:text-slate-800 cursor-pointer">Security Center</span>
            <span class="mx-2 text-slate-300">/</span>
            <span class="text-[#ff9900]">Remediation Audit</span>
          </nav>
          <div class="flex items-center gap-4">
            <h1 class="text-3xl font-black text-slate-900 uppercase tracking-tighter">Fix Operations Audit</h1>
            <div class="bg-slate-100 text-slate-600 px-3 py-1 rounded text-[10px] font-black border border-slate-200 uppercase tracking-widest">${total} EVENTS LOGGED</div>
          </div>
        </div>
        <div class="flex gap-3">
          <button class="bg-white border border-slate-200 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-slate-600 rounded-md hover:bg-slate-50 transition-all shadow-sm">
            Export Audit Data
          </button>
          <button class="bg-[#ff9900] text-white px-4 py-2 text-[10px] font-black uppercase tracking-widest rounded-md hover:bg-[#ec7211] transition-all shadow-md">
            Execute Manual Fix
          </button>
        </div>
      </div>

      <!-- Telemetry Stats Cards -->
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:14px;" class="mb-10">
        <div style="background:#fff;border:1px solid #e1e4e8;border-top:3px solid #16191f;padding:16px 20px;display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;">
            <span style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.09em;color:#68707c;">Total Ops</span>
            <span class="material-symbols-outlined" style="font-size:16px;color:#68707c;">history</span>
          </div>
          <div>
            <div style="font-size:24px;font-weight:800;color:#16191f;font-family:'JetBrains Mono',monospace;line-height:1;">${total}</div>
            <div style="font-size:11px;color:#1d8102;margin-top:4px;font-weight:700;">+12% INCREMENTAL</div>
          </div>
        </div>
        
        <div style="background:#fff;border:1px solid #e1e4e8;border-top:3px solid #1d8102;padding:16px 20px;display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;">
            <span style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.09em;color:#68707c;">Efficiency</span>
            <span class="material-symbols-outlined" style="font-size:16px;color:#1d8102;">verified</span>
          </div>
          <div>
            <div style="font-size:24px;font-weight:800;color:#16191f;font-family:'JetBrains Mono',monospace;line-height:1;">${successRate}%</div>
            <div class="w-full bg-slate-100 h-1 mt-2">
              <div class="bg-[#1d8102] h-full" style="width: ${successRate}%"></div>
            </div>
          </div>
        </div>

        <div style="background:#fff;border:1px solid #e1e4e8;border-top:3px solid #d13212;padding:16px 20px;display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;">
            <span style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.09em;color:#68707c;">Operational Errors</span>
            <span class="material-symbols-outlined" style="font-size:16px;color:#d13212;">error</span>
          </div>
          <div>
            <div style="font-size:24px;font-weight:800;color:#d13212;font-family:'JetBrains Mono',monospace;line-height:1;">${failed}</div>
            <div style="font-size:11px;color:#68707c;margin-top:4px;font-weight:700;">FAILED EXECUTION</div>
          </div>
        </div>

        <div style="background:#fff;border:1px solid #e1e4e8;border-top:3px solid #0073bb;padding:16px 20px;display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;">
            <span style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.09em;color:#68707c;">Response Latency</span>
            <span class="material-symbols-outlined" style="font-size:16px;color:#0073bb;">timer</span>
          </div>
          <div>
            <div style="font-size:24px;font-weight:800;color:#16191f;font-family:'JetBrains Mono',monospace;line-height:1;">4.2s</div>
            <div style="font-size:11px;color:#68707c;margin-top:4px;font-weight:700;">MEAN TIME TO FIX</div>
          </div>
        </div>
      </div>

      <!-- Audit Data Grid -->
      <div class="bg-white border border-[#e1e4e8] rounded-md shadow-sm overflow-hidden mb-10">
        <!-- Grid Controls -->
        <div class="flex items-center justify-between p-4 border-b border-[#eaeded] bg-slate-50">
          <div class="flex items-center gap-4">
            <div class="relative group">
              <span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[18px]">search</span>
              <input id="rem-search" oninput="window.applyRemSearch()" class="pl-10 pr-4 py-2 border border-[#eaeded] rounded bg-white text-sm w-80 focus:ring-2 focus:ring-[#ff9900]/20 focus:border-[#ff9900] outline-none transition-all font-medium" placeholder="Filter by Unit ID, Action or Signature..." type="text"/>
            </div>
            <button class="flex items-center gap-2 px-3 py-2 border border-slate-200 bg-white rounded text-[10px] font-black uppercase tracking-widest text-slate-600 hover:bg-slate-50 transition-all">
              <span class="material-symbols-outlined text-[16px]">filter_list</span> Multi-Filter
            </button>
          </div>
          <div class="flex items-center gap-6">
            <span class="text-[10px] font-black uppercase tracking-widest text-slate-400">Telemetry Stream: <span class="text-slate-900" id="rem-visible-count">${total}</span> records</span>
            <div class="flex border border-slate-200 rounded overflow-hidden shadow-sm">
              <button class="p-1.5 bg-white hover:bg-slate-50 border-r border-slate-200 disabled:opacity-30"><span class="material-symbols-outlined text-slate-600">chevron_left</span></button>
              <button class="p-1.5 bg-white hover:bg-slate-50"><span class="material-symbols-outlined text-slate-600">chevron_right</span></button>
            </div>
          </div>
        </div>
        
        <script>
            window.applyRemSearch = function() {
              const query = document.getElementById('rem-search').value.toLowerCase();
              const rows = document.querySelectorAll('.rem-table-row');
              let visibleCount = 0;
              rows.forEach(row => {
                const text = row.getAttribute('data-search-text').toLowerCase();
                if (text.includes(query)) {
                  row.style.display = '';
                  visibleCount++;
                } else {
                  row.style.display = 'none';
                }
              });
              const countEl = document.getElementById('rem-visible-count');
              if (countEl) countEl.textContent = visibleCount;
            };
        </script>

        ${total === 0 ? `
          <div class="flex flex-col items-center justify-center py-24 text-center bg-white">
            <span class="material-symbols-outlined text-[48px] text-slate-200 mb-4" style="font-variation-settings:'wght' 200;">check_circle</span>
            <h3 class="text-xs font-black text-slate-900 uppercase tracking-widest mb-2">Fleet Integrity Verified</h3>
            <p class="text-[11px] text-slate-500 font-bold uppercase tracking-tight">Infrastructure is currently in desired state. No remediation required.</p>
          </div>
        ` : `
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse min-w-[1000px]">
              <thead style="background:#f8f9fa;border-bottom:1px solid #eaeded;">
                <tr>
                  <th style="padding:12px 16px;font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;color:#68707c;">Execution Status</th>
                  <th style="padding:12px 16px;font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;color:#68707c;">Target Unit</th>
                  <th style="padding:12px 16px;font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;color:#68707c;">Protocol Applied</th>
                  <th style="padding:12px 16px;font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;color:#68707c;">Command Sequence</th>
                  <th style="padding:12px 16px;font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;color:#68707c;text-align:right;">Timestamp (UTC)</th>
                </tr>
              </thead>
              <tbody style="font-size:12px;" id="remediation-table-body">
                ${logs.map(log => {
                  const isSuccess = log.displayStatus === 'Success';
                  const ts = log.timestamp ? new Date(log.timestamp) : null;
                  const dateStr = ts ? ts.toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase() : '—';
                  const timeStr = ts ? ts.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }) : '';
                  const searchText = `${escapeHTML(log.displayStatus)} ${escapeHTML(log.instanceId || '')} ${escapeHTML(log.issue || '')} ${escapeHTML(log.command || '')}`.replace(/"/g, '');

                  return `
                    <tr class="rem-table-row border-b border-[#eaeded] hover:bg-slate-50 transition-colors font-medium text-slate-700" data-search-text="${searchText}">
                      <td style="padding:12px 16px;">
                        <div class="flex items-center gap-2 font-black text-[10px] uppercase tracking-widest ${isSuccess ? 'text-[#1d8102]' : 'text-[#d13212]'}">
                          <span class="material-symbols-outlined text-[16px]">${isSuccess ? 'verified' : 'error'}</span>
                          ${escapeHTML(log.displayStatus)}
                        </div>
                      </td>
                      <td style="padding:12px 16px;font-family:'JetBrains Mono',monospace;font-size:11px;font-weight:700;color:#0073bb;" class="hover:underline cursor-pointer">${escapeHTML(log.instanceId || 'SYSTEM')}</td>
                      <td style="padding:12px 16px;">
                        <div class="font-black text-slate-900 uppercase tracking-tight text-[11px]">${escapeHTML(log.issue || '—')}</div>
                        ${log.category ? `<div class="text-[9px] font-black text-slate-400 mt-0.5 uppercase tracking-widest">${escapeHTML(log.category)}</div>` : ''}
                      </td>
                      <td style="padding:12px 16px;">
                        <code class="block bg-slate-100 px-3 py-1.5 rounded-sm text-[10px] font-mono border border-slate-200 whitespace-nowrap overflow-hidden text-ellipsis max-w-sm text-slate-600" title="${escapeHTML(log.command || 'N/A')}">${escapeHTML(log.command || 'INTERNAL_PROC')}</code>
                      </td>
                      <td style="padding:12px 16px;text-align:right;font-family:'JetBrains Mono',monospace;font-size:10px;color:#68707c;">
                        <div class="font-bold">${dateStr}</div>
                        <div class="opacity-60">${timeStr}</div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
          <!-- Grid Footer -->
          <div class="p-4 bg-slate-50 flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-slate-400 border-t border-[#eaeded]">
            <div class="flex items-center gap-3">
              <span class="material-symbols-outlined text-[16px]">info</span>
              Persistence window: 90 days. Older audit logs are archived in <span class="text-[#0073bb] underline cursor-pointer">S3 Glacier Storage</span>.
            </div>
            <div class="flex items-center gap-4">
              <span class="text-slate-900">Records per view:</span>
              <select class="text-[10px] font-black border border-slate-200 bg-white rounded-sm py-1 px-2 focus:ring-[#ff9900]">
                <option>50 UNITS</option>
                <option>100 UNITS</option>
                <option>250 UNITS</option>
              </select>
            </div>
          </div>
        `}
      </div>
    </div>
  `;
}
