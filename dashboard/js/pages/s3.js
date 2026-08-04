/* ============================================
   S3 STORAGE PAGE — Mission Control Style
   ============================================ */
import { fetchS3Buckets, fetchS3Threats } from '../data.js';

// Expose functions to window for inline event handlers
window.setS3View = function(mode) {
  const tableView = document.getElementById('s3-table-view');
  const cardView = document.getElementById('s3-card-view');
  const btnTable = document.getElementById('s3-view-mode-table');
  const btnCard = document.getElementById('s3-view-mode-card');
  
  if (!tableView || !cardView) return;

  if (mode === 'card') {
    tableView.classList.add('hidden');
    cardView.classList.remove('hidden');
    if (btnCard) {
      btnCard.classList.add('bg-white', 'shadow-sm', 'text-[#ff9900]', 'border-[#ff9900]');
      btnCard.classList.remove('text-slate-400', 'border-transparent');
    }
    if (btnTable) {
      btnTable.classList.remove('bg-white', 'shadow-sm', 'text-[#ff9900]', 'border-[#ff9900]');
      btnTable.classList.add('text-slate-400', 'border-transparent');
    }
  } else {
    cardView.classList.add('hidden');
    tableView.classList.remove('hidden');
    if (btnTable) {
      btnTable.classList.add('bg-white', 'shadow-sm', 'text-[#ff9900]', 'border-[#ff9900]');
      btnTable.classList.remove('text-slate-400', 'border-transparent');
    }
    if (btnCard) {
      btnCard.classList.remove('bg-white', 'shadow-sm', 'text-[#ff9900]', 'border-[#ff9900]');
      btnCard.classList.add('text-slate-400', 'border-transparent');
    }
  }
  localStorage.setItem('s3_view_mode', mode);
};

window.applyS3Filters = function() {
  const publicSelect = document.querySelector('.s3-filter-public');
  const encryptionSelect = document.querySelector('.s3-filter-encryption');
  const searchInput = document.getElementById('s3-search-input');

  if (!publicSelect || !encryptionSelect || !searchInput) return;

  const selectedPublic = publicSelect.value;
  const selectedEncryption = encryptionSelect.value;
  const searchString = searchInput.value.toLowerCase().trim();
  
  const items = document.querySelectorAll('.s3-list-item');
  items.forEach(item => {
    const text = item.getAttribute('data-search-text') || '';
    const publicMatch = !selectedPublic || text.includes('access:' + selectedPublic);
    const encryptionMatch = !selectedEncryption || text.includes('encryption:' + selectedEncryption);
    const searchMatch = !searchString || text.includes('name:' + searchString);
    
    if (publicMatch && encryptionMatch && searchMatch) {
      item.classList.remove('hidden');
    } else {
      item.classList.add('hidden');
    }
  });
};

export async function renderS3() {
  const buckets = await fetchS3Buckets() || [];
  const threats = await fetchS3Threats() || [];

  const total = Array.isArray(buckets) ? buckets.length : 0;
  const publicBuckets = Array.isArray(buckets) ? buckets.filter(b => b.isPublic).length : 0;
  
  // Calculate real metrics
  const totalStorageBytes = Array.isArray(buckets) ? buckets.reduce((acc, b) => acc + (b.storageSizeBytes || 0), 0) : 0;
  const totalStorageGB = totalStorageBytes / (1024 ** 3);
  const storageDisplay = totalStorageGB < 0.1 && totalStorageBytes > 0 ? '< 0.1 GB' : totalStorageGB.toFixed(1) + ' GB';
  
  const encryptedBuckets = Array.isArray(buckets) ? buckets.filter(b => b.encryption !== 'Disabled').length : 0;
  const encryptionPercent = total > 0 ? ((encryptedBuckets / total) * 100).toFixed(1) : 100;

  // Apply saved states after a short delay
  setTimeout(() => {
    const savedMode = localStorage.getItem('s3_view_mode') || 'table';
    if (window.setS3View) window.setS3View(savedMode);
    if (window.applyS3Filters) window.applyS3Filters();
  }, 50);

  return `
    <div class="page-container animate-fade-in max-w-[1400px] mx-auto py-10 px-6" id="s3-page">
      <!-- Page Header -->
      <div class="flex justify-between items-end mb-10 border-b border-slate-100 pb-6">
        <div>
          <nav class="flex text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">
            <span class="hover:text-slate-800 cursor-pointer">Storage Ops</span>
            <span class="mx-2 text-slate-300">/</span>
            <span class="text-[#ff9900]">Simple Storage Service (S3)</span>
          </nav>
          <div class="flex items-center gap-4">
            <h1 class="text-3xl font-black text-slate-900 uppercase tracking-tighter">Object Storage Console</h1>
            <div class="bg-slate-100 text-slate-600 px-3 py-1 rounded text-[10px] font-black border border-slate-200 uppercase tracking-widest">${total} BUCKETS DISCOVERED</div>
          </div>
        </div>
        <!-- Header Actions Removed -->

      </div>

      ${buckets.error ? `
        <div class="bg-red-50 border border-red-200 text-red-700 p-6 rounded-md mb-10 flex items-center gap-4">
          <span class="material-symbols-outlined text-[24px]">error</span>
          <div>
            <div class="font-black text-xs uppercase tracking-widest">Telemetry Error</div>
            <div class="text-[11px] font-bold uppercase tracking-tight opacity-80">${buckets.error}</div>
          </div>
        </div>
      ` : `

      <!-- Telemetry Stats Cards -->
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:14px;" class="mb-10">
        <div style="background:#fff;border:1px solid #e1e4e8;border-top:3px solid #16191f;padding:16px 20px;display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;">
            <span style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.09em;color:#68707c;">Active Buckets</span>
            <span class="material-symbols-outlined" style="font-size:16px;color:#68707c;">database</span>
          </div>
          <div>
            <div style="font-size:24px;font-weight:800;color:#16191f;font-family:'JetBrains Mono',monospace;line-height:1;">${total}</div>
            <div style="font-size:11px;color:#68707c;margin-top:4px;font-weight:700;">TOTAL ENUMERATED</div>
          </div>
        </div>
        
        <div style="background:#fff;border:1px solid #e1e4e8;border-top:3px solid ${publicBuckets > 0 ? '#d13212' : '#1d8102'};padding:16px 20px;display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;">
            <span style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.09em;color:#68707c;">Public Access</span>
            <span class="material-symbols-outlined" style="font-size:16px;color:${publicBuckets > 0 ? '#d13212' : '#1d8102'};">public</span>
          </div>
          <div>
            <div style="font-size:24px;font-weight:800;color:${publicBuckets > 0 ? '#d13212' : '#16191f'};font-family:'JetBrains Mono',monospace;line-height:1;">${publicBuckets}</div>
            <div style="font-size:11px;color:${publicBuckets > 0 ? '#d13212' : '#1d8102'};margin-top:4px;font-weight:700;">${publicBuckets > 0 ? 'CRITICAL RISK' : 'PERIMETER SECURE'}</div>
          </div>
        </div>

        <div style="background:#fff;border:1px solid #e1e4e8;border-top:3px solid #1d8102;padding:16px 20px;display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;">
            <span style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.09em;color:#68707c;">Encryption</span>
            <span class="material-symbols-outlined" style="font-size:16px;color:#1d8102;">lock</span>
          </div>
          <div>
            <div style="font-size:24px;font-weight:800;color:#16191f;font-family:'JetBrains Mono',monospace;line-height:1;">${encryptionPercent}%</div>
            <div class="w-full bg-slate-100 h-1 mt-2">
              <div class="bg-[#1d8102] h-full" style="width: ${encryptionPercent}%"></div>
            </div>
          </div>
        </div>

        <div style="background:#fff;border:1px solid #e1e4e8;border-top:3px solid #0073bb;padding:16px 20px;display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;">
            <span style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.09em;color:#68707c;">Storage Volume</span>
            <span class="material-symbols-outlined" style="font-size:16px;color:#0073bb;">analytics</span>
          </div>
          <div>
            <div style="font-size:24px;font-weight:800;color:#16191f;font-family:'JetBrains Mono',monospace;line-height:1;">${storageDisplay}</div>
            <div style="font-size:11px;color:#68707c;margin-top:4px;font-weight:700;">TOTAL PAYLOAD</div>
          </div>
        </div>
      </div>

      <div class="space-y-10">
        <!-- Dashboard Toolbar -->
        <div class="bg-white border border-[#e1e4e8] rounded-md p-4 flex flex-wrap items-center justify-between gap-6 shadow-sm">
          <div class="flex-1 flex items-center bg-slate-50 border border-slate-200 px-4 py-2 rounded focus-within:ring-2 focus-within:ring-[#ff9900]/20 focus-within:border-[#ff9900] transition-all">
            <span class="material-symbols-outlined text-slate-400 mr-3 text-[20px]">search</span>
            <input class="w-full bg-transparent border-none focus:ring-0 text-[12px] font-bold text-slate-900 placeholder-slate-400 uppercase tracking-tight" id="s3-search-input" onkeyup="window.applyS3Filters()" placeholder="Filter buckets by name or signature..." type="text"/>
          </div>
          
          <div class="flex items-center gap-6">
            <div class="flex flex-col gap-1">
              <span class="text-[9px] font-black text-slate-400 uppercase tracking-widest">Public Access</span>
              <select class="s3-filter-public p-2 text-[11px] font-black text-slate-900 border border-slate-200 rounded bg-white cursor-pointer min-w-[140px] uppercase tracking-tight focus:ring-2 focus:ring-[#ff9900]/20 focus:border-[#ff9900] outline-none" onchange="window.applyS3Filters()">
                <option value="">ANY ACCESS</option>
                <option value="public">PUBLIC ONLY</option>
                <option value="private">PRIVATE ONLY</option>
              </select>
            </div>
            
            <div class="flex flex-col gap-1">
              <span class="text-[9px] font-black text-slate-400 uppercase tracking-widest">Encryption</span>
              <select class="s3-filter-encryption p-2 text-[11px] font-black text-slate-900 border border-slate-200 rounded bg-white cursor-pointer min-w-[140px] uppercase tracking-tight focus:ring-2 focus:ring-[#ff9900]/20 focus:border-[#ff9900] outline-none" onchange="window.applyS3Filters()">
                <option value="">ANY PROTOCOL</option>
                <option value="encrypted">ENCRYPTED</option>
                <option value="none">UNENCRYPTED</option>
              </select>
            </div>
            
            <div class="h-10 w-[1px] bg-slate-200 mx-2"></div>
            
            <div class="flex items-center bg-slate-50 p-1 rounded border border-slate-200">
              <button onclick="window.setS3View('table')" id="s3-view-mode-table" class="p-1.5 rounded border border-transparent transition-all flex items-center justify-center">
                <span class="material-symbols-outlined text-[20px]">format_list_bulleted</span>
              </button>
              <button onclick="window.setS3View('card')" id="s3-view-mode-card" class="p-1.5 rounded border border-transparent transition-all flex items-center justify-center">
                <span class="material-symbols-outlined text-[20px]">grid_view</span>
              </button>
            </div>
          </div>
        </div>

        <!-- Content Display Area -->
        <div id="s3-table-view" class="hidden">
          <div class="bg-white border border-[#e1e4e8] rounded-md shadow-sm overflow-hidden">
            <table class="w-full text-left border-collapse min-w-[1000px]">
              <thead style="background:#f8f9fa;border-bottom:1px solid #eaeded;">
                <tr>
                  <th style="padding:12px 16px;font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;color:#68707c;">Bucket Manifest</th>
                  <th style="padding:12px 16px;font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;color:#68707c;width:140px;">Risk Profile</th>
                  <th style="padding:12px 16px;font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;color:#68707c;width:150px;">Public Access</th>
                  <th style="padding:12px 16px;font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;color:#68707c;width:150px;">Data Encryption</th>
                  <th style="padding:12px 16px;font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;color:#68707c;width:160px;">Objects / Size</th>
                  <th style="padding:12px 16px;font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;color:#68707c;width:140px;text-align:right;">Operations</th>
                </tr>
              </thead>
              <tbody id="s3-table-body">
                ${buckets.map(b => renderBucketRow(b)).join('')}
              </tbody>
            </table>
            <!-- Grid Footer -->
            <div class="p-4 bg-slate-50 flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-slate-400 border-t border-[#eaeded]">
              <div class="flex items-center gap-3">
                <span class="material-symbols-outlined text-[16px]">info</span>
                Object-level metrics are refreshed every <span class="text-slate-900">15 minutes</span>.
              </div>
              <div class="flex items-center gap-4">
                <span class="text-slate-900">Items per view: 25</span>
                <div class="flex border border-slate-200 rounded overflow-hidden shadow-sm">
                  <button class="p-1.5 bg-white hover:bg-slate-50 border-r border-slate-200 disabled:opacity-30"><span class="material-symbols-outlined text-slate-600">chevron_left</span></button>
                  <button class="p-1.5 bg-white hover:bg-slate-50"><span class="material-symbols-outlined text-slate-600">chevron_right</span></button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div id="s3-card-view" class="hidden">
          <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(340px, 1fr));gap:20px;">
            ${buckets.map(b => renderBucketCard(b)).join('')}
          </div>
        </div>
      </div>

      `}
    </div>
  `;
}

function renderBucketRow(bucket) {
  const objectCount = bucket.objectCount || 0;
  const sizeGB = bucket.storageSizeBytes ? (bucket.storageSizeBytes / (1024 ** 3)) : 0;
  const storageSize = sizeGB < 0.1 && bucket.storageSizeBytes > 0 ? '<0.1 GB' : sizeGB.toFixed(1) + ' GB';
  
  let riskLevel = 'LOW';
  let riskColor = '#1d8102';
  
  if (bucket.isPublic) {
    riskLevel = 'CRITICAL';
    riskColor = '#d13212';
  } else if (bucket.encryption === 'Disabled') {
    riskLevel = 'ELEVATED';
    riskColor = '#ec7211';
  }

  const accessText = bucket.isPublic ? 'public' : 'private';
  const encryptionText = bucket.encryption === 'Disabled' ? 'none' : 'encrypted';
  const searchText = `name:${bucket.name.toLowerCase()} access:${accessText} encryption:${encryptionText}`;

  return `
    <tr class="s3-list-item border-b border-[#eaeded] hover:bg-slate-50 transition-colors group" data-search-text="${searchText}">
      <td style="padding:12px 16px;">
        <div class="font-black text-[12px] text-[#0073bb] hover:underline cursor-pointer uppercase tracking-tight">${bucket.name}</div>
        <div class="text-[10px] font-mono text-slate-400 mt-1">arn:aws:s3:::${bucket.name}</div>
      </td>
      <td style="padding:12px 16px;">
        <div class="flex items-center gap-2">
          <span class="w-2 h-2 rounded-full" style="background-color: ${riskColor}"></span>
          <span class="text-[10px] font-black uppercase tracking-widest" style="color: ${riskColor}">${riskLevel}</span>
        </div>
      </td>
      <td style="padding:12px 16px;">
        ${bucket.isPublic 
          ? '<span class="bg-[#fdf3f2] text-[#d13212] border border-[#f8d7da] text-[9px] font-black px-2 py-0.5 rounded uppercase tracking-widest animate-pulse">PUBLIC</span>'
          : '<span class="bg-slate-100 text-slate-600 border border-slate-200 text-[9px] font-black px-2 py-0.5 rounded uppercase tracking-widest">PRIVATE</span>'
        }
      </td>
      <td style="padding:12px 16px;">
        ${bucket.encryption === 'Disabled' 
          ? '<span class="bg-[#fff7e6] text-[#ec7211] border border-[#ffe5b3] text-[9px] font-black px-2 py-0.5 rounded uppercase tracking-widest">UNENCRYPTED</span>' 
          : `<span class="bg-[#f0fdf4] text-[#1d8102] border border-[#bcf0da] text-[9px] font-black px-2 py-0.5 rounded uppercase tracking-widest">${bucket.encryption === 'aws:kms' ? 'SSE-KMS' : bucket.encryption.toUpperCase()}</span>`
        }
      </td>
      <td style="padding:12px 16px;">
        <div class="font-mono text-[11px] font-bold text-slate-700 uppercase">${objectCount.toLocaleString()} OBJS</div>
        <div class="font-mono text-[10px] text-slate-400 uppercase">${storageSize} PAYLOAD</div>
      </td>
      <td style="padding:12px 16px;text-align:right;">
        <div class="flex gap-2 justify-end">
          <button class="text-[10px] font-black uppercase tracking-widest px-3 py-1 bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200 transition-all rounded-sm" onclick="window.navigateTo('scan', { resourceId: '${bucket.name}', resourceType: 's3', autoStart: true })">Scan</button>
          <button class="text-[10px] font-black uppercase tracking-widest px-3 py-1 bg-[#ff9900] text-white hover:bg-[#ec7211] transition-all rounded-sm shadow-sm" onclick="window.navigateTo('threats', { resourceId: '${bucket.name}' })">Manage</button>
        </div>
      </td>
    </tr>
  `;
}

function renderBucketCard(bucket) {
  const objectCount = bucket.objectCount || 0;
  const sizeGB = bucket.storageSizeBytes ? (bucket.storageSizeBytes / (1024 ** 3)) : 0;
  const storageSize = sizeGB < 0.1 && bucket.storageSizeBytes > 0 ? '<0.1 GB' : sizeGB.toFixed(1) + ' GB';
  
  let riskScore = 20;
  let riskColor = '#1d8102';
  
  if (bucket.isPublic) {
    riskScore = 85;
    riskColor = '#d13212';
  } else if (bucket.encryption === 'Disabled') {
    riskScore = 55;
    riskColor = '#ec7211';
  }

  const accessText = bucket.isPublic ? 'public' : 'private';
  const encryptionText = bucket.encryption === 'Disabled' ? 'none' : 'encrypted';
  const searchText = `name:${bucket.name.toLowerCase()} access:${accessText} encryption:${encryptionText}`;

  return `
    <div class="s3-list-item bg-white border border-[#e1e4e8] p-5 rounded-md transition-all shadow-sm flex flex-col group" data-search-text="${searchText}">
      <div class="flex justify-between items-start mb-6">
        <div class="flex-1 overflow-hidden">
          <h3 class="text-[14px] font-black text-slate-900 uppercase tracking-tighter truncate pr-2 hover:text-[#0073bb] cursor-pointer" title="${bucket.name}">
            ${bucket.name}
          </h3>
          <div class="flex flex-wrap gap-2 mt-4">
            <span class="px-2 py-0.5 rounded border ${bucket.isPublic ? 'bg-[#fdf3f2] text-[#d13212] border-[#f8d7da]' : 'bg-slate-50 text-slate-400 border-slate-200'} text-[9px] font-black uppercase tracking-widest">
              ${bucket.isPublic ? 'PUBLIC ACCESS' : 'PRIVATE'}
            </span>
            <span class="px-2 py-0.5 rounded border border-slate-200 bg-slate-50 text-slate-500 text-[9px] font-black uppercase tracking-widest">
              ${bucket.encryption === 'Disabled' ? 'UNENCRYPTED' : bucket.encryption.toUpperCase()}
            </span>
            <span class="px-2 py-0.5 rounded border border-slate-200 bg-slate-50 text-slate-500 text-[9px] font-black uppercase tracking-widest">
              ${bucket.region.toUpperCase()}
            </span>
          </div>
        </div>
        
        <div class="relative w-12 h-12 flex items-center justify-center flex-shrink-0 border-2 rounded-full" style="border-color: ${riskColor}33;">
           <div class="text-[14px] font-black font-mono" style="color: ${riskColor}">${riskScore}</div>
        </div>
      </div>
      
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;" class="mb-6 border-y border-slate-100 py-4">
        <div class="flex flex-col">
          <span class="text-[9px] font-black text-slate-400 uppercase tracking-widest">Object Count</span>
          <span class="text-[11px] font-bold text-slate-900 uppercase tracking-tight">${objectCount.toLocaleString()}</span>
        </div>
        <div class="flex flex-col">
          <span class="text-[9px] font-black text-slate-400 uppercase tracking-widest">Bucket Size</span>
          <span class="text-[11px] font-bold text-slate-900 uppercase tracking-tight">${storageSize}</span>
        </div>
        <div class="flex flex-col">
          <span class="text-[9px] font-black text-slate-400 uppercase tracking-widest">Versioning</span>
          <span class="text-[11px] font-bold text-[#1d8102] uppercase tracking-tight">ACTIVE</span>
        </div>
        <div class="flex flex-col">
          <span class="text-[9px] font-black text-slate-400 uppercase tracking-widest">Compliance</span>
          <span class="text-[11px] font-bold text-slate-900 uppercase tracking-tight">STANDARD</span>
        </div>
      </div>
      <!-- Footer with Actions -->
      <div class="mt-auto pt-5 border-t border-slate-100 flex items-center justify-between">
        <div class="flex gap-2">
          <button class="text-[10px] font-black uppercase tracking-widest px-3 py-1.5 bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200 transition-all rounded-sm" onclick="window.navigateTo('scan', { resourceId: '${bucket.name}', resourceType: 's3', autoStart: true })">
            Scan
          </button>
          <button class="text-[10px] font-black uppercase tracking-widest px-3 py-1.5 bg-[#ff9900] text-white hover:bg-[#ec7211] transition-all rounded-sm shadow-sm" onclick="window.navigateTo('threats', { resourceId: '${bucket.name}' })">
            Manage
          </button>
        </div>
        <div class="flex items-center gap-1.5 text-slate-400 group-hover:text-[#ff9900] transition-colors cursor-pointer" onclick="window.navigateTo('threats', { resourceId: '${bucket.name}' })">
          <span class="text-[10px] font-black uppercase tracking-widest">Active Threats</span>
          <span class="material-symbols-outlined text-[16px]" data-icon="chevron_right">chevron_right</span>
        </div>
      </div>
    </div>
  `;
}
