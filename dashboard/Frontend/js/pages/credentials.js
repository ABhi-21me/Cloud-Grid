/* ============================================
   CLOUD GRID — AWS CREDENTIALS MANAGEMENT PAGE
   Add, view, and manage encrypted AWS keys
   ============================================ */
import { getToken, getActiveCredentialId, setActiveCredentialId, setActiveCredentialLabel, setActiveRegion } from '../auth.js';
import { escapeHTML } from '../utils/security.js';
import { clearApiCache } from '../data.js';
import { API_BASE } from '../config.js';

async function credentialFetch(path, options = {}) {
  const token = getToken();
  const headers = {
    'Authorization': `Bearer ${token}`,
  };
  if (options.body) {
    headers['Content-Type'] = 'application/json';
  }
  const resp = await fetch(`${API_BASE}/api/credentials${path}`, {
    ...options,
    headers: {
      ...headers,
      ...options.headers,
    },
  });
  return resp;
}

// Helper to calculate days ago
function getDaysAgo(dateString) {
  if (!dateString) return 'recently';
  const date = new Date(dateString);
  const now = new Date();
  const diffTime = Math.abs(now - date);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'today';
  return `Created ${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
}

// Copy to clipboard helper
window.copyToClipboard = function(text, btn) {
  navigator.clipboard.writeText(text).then(() => {
    const originalContent = btn.innerHTML;
    btn.innerHTML = '<span class="material-symbols-outlined text-[16px] text-green-500">check</span>';
    setTimeout(() => {
      btn.innerHTML = originalContent;
    }, 2000);
  });
};

// Toggle Secret Visibility
window.toggleSecretVisibility = function(btn, secret) {
  const codeEl = btn.parentElement.querySelector('code');
  const iconEl = btn.querySelector('.material-symbols-outlined');
  
  if (codeEl.getAttribute('data-hidden') === 'true') {
    codeEl.innerText = secret;
    codeEl.setAttribute('data-hidden', 'false');
    iconEl.innerText = 'visibility_off';
  } else {
    codeEl.innerText = '****************************************';
    codeEl.setAttribute('data-hidden', 'true');
    iconEl.innerText = 'visibility';
  }
};

window.applyCredFilters = function() {
  const regionSelect = document.getElementById('cred-filter-region');
  const searchInput = document.getElementById('cred-search-input');
  
  const regionValue = regionSelect ? regionSelect.value : '';
  const searchValue = searchInput ? searchInput.value.toLowerCase().trim() : '';
  
  const cards = document.querySelectorAll('.cred-card-item');
  cards.forEach(card => {
    const searchText = card.getAttribute('data-search-text') || '';
    const regionText = card.getAttribute('data-region') || '';
    
    const matchesRegion = !regionValue || regionText === regionValue;
    const matchesSearch = !searchValue || searchText.includes(searchValue);
    
    if (matchesRegion && matchesSearch) {
      card.style.display = 'block';
    } else {
      card.style.display = 'none';
    }
  });
};

window.clearCredFilters = function() {
  const regionSelect = document.getElementById('cred-filter-region');
  const searchInput = document.getElementById('cred-search-input');
  if (regionSelect) regionSelect.value = '';
  if (searchInput) searchInput.value = '';
  window.applyCredFilters();
};

export async function renderCredentials() {
  let credentials = [];
  try {
    const resp = await credentialFetch('');
    if (resp.ok) credentials = await resp.json();
  } catch (e) {
    console.error('Failed to fetch credentials:', e);
  }

  const activeCredId = getActiveCredentialId();
  const isFocusMode = localStorage.getItem('cloudgrid_focus_mode') === 'true';
  
  const displayCredentials = (isFocusMode && activeCredId) 
    ? credentials.filter(c => String(c.id) === String(activeCredId))
    : credentials;

  const credCards = displayCredentials.length === 0
    ? `
        <div class="col-span-full py-20 flex flex-col items-center justify-center bg-white border border-slate-200 rounded-md">
        <div class="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
          <span class="material-symbols-outlined text-slate-400 text-3xl">key_off</span>
        </div>
        <h3 class="text-lg font-bold text-slate-800 uppercase tracking-tight">No AWS Credentials</h3>
        <p class="text-slate-500 mb-6 text-center max-w-sm text-sm">Add your AWS Access Key to start monitoring your infrastructure and managing cloud resources.</p>
        <div class="flex flex-col items-center gap-4">
          <button class="bg-[#ff9900] hover:bg-[#ec8b00] text-white font-black py-2.5 px-6 rounded-md transition-all flex items-center gap-2 uppercase tracking-widest text-[12px]" onclick="showCredentialModal()">
             <span class="material-symbols-outlined text-sm">add</span> Add AWS Credential
          </button>
          ${isFocusMode ? `
            <button class="text-[10px] font-black text-slate-500 uppercase tracking-widest hover:text-[#ff9900] transition-colors" onclick="window.toggleFocusMode()">
              Disable Focused View to show all
            </button>
          ` : ''}
        </div>
      </div>
    `
    : displayCredentials.map(cred => {
      const isActive = String(cred.id) === String(activeCredId);
      const maskedAccessKey = cred.accessKeyId.substring(0, 4) + '**********' + cred.accessKeyId.substring(cred.accessKeyId.length - 4);
      return `
        <div class="cred-card-item cred-card bg-white border ${isActive ? 'border-[#ff9900] ring-1 ring-[#ff9900]/20' : 'border-slate-200'} rounded-md shadow-sm hover:shadow-md transition-all flex flex-col overflow-hidden" 
             data-search-text="${escapeHTML(cred.label.toLowerCase())} ${escapeHTML(cred.accessKeyId.toLowerCase())}"
             data-region="${escapeHTML(cred.region)}">
          
          ${isActive ? '<div class="h-1 bg-[#ff9900] w-full"></div>' : ''}

          <div class="p-4 flex justify-between items-start border-b border-slate-100 bg-[#f8f9fa]">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 bg-orange-50 text-[#ff9900] border border-orange-100 rounded flex items-center justify-center">
                <span class="material-symbols-outlined text-[20px]" style="font-variation-settings: 'FILL' 1;">lock</span>
              </div>
              <div>
                <div class="flex items-center gap-2">
                  <h3 class="font-bold text-slate-900 text-sm uppercase tracking-tight">${escapeHTML(cred.label)}</h3>
                  <!-- Classification removed -->
                </div>
                <p class="text-[10px] text-slate-500 mt-0.5 font-bold uppercase tracking-widest">${getDaysAgo(cred.createdAt)}</p>
              </div>
            </div>
            <button class="p-1 hover:bg-slate-200 rounded transition-colors text-slate-400">
              <span class="material-symbols-outlined text-[20px]">more_vert</span>
            </button>
          </div>

          <!-- Card Content -->
          <div class="p-4 grid grid-cols-2 gap-y-5 bg-white">
            <div class="flex flex-col">
              <span class="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-1.5">Access Key ID</span>
              <div class="flex items-center gap-2">
                <code class="text-[11px] font-mono text-slate-800 font-bold bg-slate-50 px-1.5 py-0.5 border border-slate-100 rounded-sm">${maskedAccessKey}</code>
                <button onclick="window.copyToClipboard('${cred.accessKeyId}', this)" class="text-slate-400 hover:text-[#ff9900] transition-colors">
                  <span class="material-symbols-outlined text-[16px]">content_copy</span>
                </button>
              </div>
            </div>

            <div class="flex flex-col">
              <span class="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-1.5">Secret Access Key</span>
              <div class="flex items-center gap-2">
                <code class="text-[11px] font-mono text-slate-800 font-bold bg-slate-50 px-1.5 py-0.5 border border-slate-100 rounded-sm" data-hidden="true">****************************************</code>
                <button onclick="window.toggleSecretVisibility(this, '${cred.secretAccessKey}')" class="text-slate-400 hover:text-[#ff9900] transition-colors">
                  <span class="material-symbols-outlined text-[16px]">visibility</span>
                </button>
              </div>
            </div>

            <div class="flex flex-col">
              <span class="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-1.5">Region</span>
              <div class="flex items-center gap-2">
                <span class="material-symbols-outlined text-[16px] text-slate-400">public</span>
                <span class="text-[11px] font-black text-slate-800 uppercase tracking-wider">${escapeHTML(cred.region)}</span>
              </div>
            </div>

            <div class="flex flex-col">
              <span class="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-1.5">SNS Topic ARN</span>
              <div class="flex items-center gap-2 overflow-hidden">
                <span class="material-symbols-outlined text-[16px] text-slate-400">notifications_active</span>
                <span class="text-[11px] font-bold ${!cred.snsTopicArn ? 'text-slate-400 italic' : 'text-[#ff9900] truncate max-w-[150px] font-black'}" title="${escapeHTML(cred.snsTopicArn || '')}">
                  ${cred.snsTopicArn ? escapeHTML(cred.snsTopicArn.split(':').pop()) : 'Not Configured'}
                </span>
              </div>
            </div>
          </div>

          <!-- Card Footer Actions -->
          <div class="mt-auto p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
            <div class="flex items-center gap-4">
              <button class="text-[10px] font-black text-slate-700 uppercase tracking-widest hover:underline" onclick="window.showEditModal('${cred.id}', '${escapeHTML(cred.label).replace(/'/g, "\\'")}', '${escapeHTML(cred.snsTopicArn || '')}')">Modify</button>
            </div>
            <button class="flex items-center gap-1 text-[10px] font-black text-red-600 uppercase tracking-widest hover:underline" onclick="window.deleteCredential('${cred.id}')">
              <span class="material-symbols-outlined text-[14px]">delete</span> Delete
            </button>
          </div>
        </div>
      `;
    }).join('');

  return `
    <div class="page-container animate-fade-in max-w-[1200px] mx-auto py-10 px-6">
      <!-- Page Header -->
      <div class="mb-10 flex justify-between items-end">
        <div>
          <h1 class="text-3xl font-black text-slate-900 uppercase tracking-tighter mb-1">AWS Access Credentials</h1>
          <p class="text-slate-500 text-sm font-medium uppercase tracking-widest">Securely managed identity and access endpoints</p>
        </div>
        <div style="width:40px;height:2px;background:#ff9900;margin-bottom:8px;"></div>
      </div>

      <!-- Toolbar -->
      <div class="flex flex-col md:flex-row items-center gap-3 mb-8">
        <div class="flex items-center gap-2 w-full md:w-auto">
          <div class="relative w-full md:w-56">
            <select id="cred-filter-region" onchange="window.applyCredFilters()" class="w-full h-11 px-3 bg-white border border-slate-200 rounded-md text-sm text-slate-800 appearance-none outline-none focus:border-[#ff9900] transition-all cursor-pointer font-black uppercase tracking-widest text-[11px] shadow-sm">
              <option value="">All Cloud Regions</option>
              <option value="us-east-1">US East (N. Virginia) — us-east-1</option>
              <option value="us-east-2">US East (Ohio) — us-east-2</option>
              <option value="us-west-1">US West (N. California) — us-west-1</option>
              <option value="us-west-2">US West (Oregon) — us-west-2</option>
              <option value="af-south-1">Africa (Cape Town) — af-south-1</option>
              <option value="ap-east-1">Asia Pacific (Hong Kong) — ap-east-1</option>
              <option value="ap-south-1">Asia Pacific (Mumbai) — ap-south-1</option>
              <option value="ap-south-2">Asia Pacific (Hyderabad) — ap-south-2</option>
              <option value="ap-northeast-3">Asia Pacific (Osaka) — ap-northeast-3</option>
              <option value="ap-northeast-2">Asia Pacific (Seoul) — ap-northeast-2</option>
              <option value="ap-southeast-1">Asia Pacific (Singapore) — ap-southeast-1</option>
              <option value="ap-southeast-2">Asia Pacific (Sydney) — ap-southeast-2</option>
              <option value="ap-southeast-3">Asia Pacific (Jakarta) — ap-southeast-3</option>
              <option value="ap-southeast-4">Asia Pacific (Melbourne) — ap-southeast-4</option>
              <option value="ap-southeast-5">Asia Pacific (Malaysia) — ap-southeast-5</option>
              <option value="ap-northeast-1">Asia Pacific (Tokyo) — ap-northeast-1</option>
              <option value="ca-central-1">Canada (Central) — ca-central-1</option>
              <option value="ca-west-1">Canada West (Calgary) — ca-west-1</option>
              <option value="eu-central-1">Europe (Frankfurt) — eu-central-1</option>
              <option value="eu-central-2">Europe (Zurich) — eu-central-2</option>
              <option value="eu-west-1">Europe (Ireland) — eu-west-1</option>
              <option value="eu-west-2">Europe (London) — eu-west-2</option>
              <option value="eu-south-1">Europe (Milan) — eu-south-1</option>
              <option value="eu-south-2">Europe (Spain) — eu-south-2</option>
              <option value="eu-west-3">Europe (Paris) — eu-west-3</option>
              <option value="eu-north-1">Europe (Stockholm) — eu-north-1</option>
              <option value="il-central-1">Israel (Tel Aviv) — il-central-1</option>
              <option value="me-south-1">Middle East (Bahrain) — me-south-1</option>
              <option value="me-central-1">Middle East (UAE) — me-central-1</option>
              <option value="sa-east-1">South America (São Paulo) — sa-east-1</option>
              <option value="us-gov-east-1">AWS GovCloud (US-East) — us-gov-east-1</option>
              <option value="us-gov-west-1">AWS GovCloud (US-West) — us-gov-west-1</option>
            </select>
            <span class="material-symbols-outlined absolute right-3 top-3 text-slate-400 pointer-events-none text-[20px]">expand_more</span>
          </div>
        </div>

        <div class="flex-1 w-full relative">
          <span class="material-symbols-outlined absolute left-3.5 top-3 text-slate-400 text-[20px]">search</span>
          <input type="text" id="cred-search-input" onkeyup="window.applyCredFilters()" 
                 placeholder="Search by label or access key ID..." 
                 class="w-full h-11 pl-11 pr-4 bg-white border border-slate-200 rounded-md text-sm outline-none focus:border-[#ff9900] transition-all font-bold shadow-sm" />
        </div>

        <div class="flex items-center gap-3 w-full md:w-auto">
          <button onclick="window.toggleFocusMode()" class="flex items-center gap-2 h-11 px-4 rounded-md border transition-all uppercase tracking-widest text-[10px] font-black ${isFocusMode ? 'bg-[#ff9900]/10 border-[#ff9900] text-[#ff9900]' : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'}">
            <span class="material-symbols-outlined text-[18px]">${isFocusMode ? 'filter_alt' : 'filter_alt_off'}</span>
            ${isFocusMode ? 'Focused View' : 'All Accounts'}
          </button>
          <div class="h-6 w-px bg-slate-200 mx-1"></div>
          <button onclick="window.clearCredFilters()" class="text-slate-500 text-[10px] font-black uppercase tracking-widest hover:text-[#ff9900] transition-colors px-3 h-11">Reset</button>
          <button class="bg-[#ff9900] hover:bg-[#ec8b00] text-white font-black h-11 px-8 rounded-md transition-all flex items-center gap-2 whitespace-nowrap uppercase tracking-widest text-[12px] shadow-sm shadow-orange-100" onclick="showCredentialModal()">
             <span class="material-symbols-outlined text-[20px]">add</span> Add Account
          </button>
        </div>
      </div>

      <!-- Credentials Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-8" id="credentials-grid">
        ${credCards}
      </div>

      <!-- Add Credential Modal -->
      <div class="modal-overlay fixed inset-0 bg-[#0f1117]/80 z-[100] hidden items-center justify-center p-4" id="cred-modal" onclick="closeCredentialModal(event)">
        <div class="modal-content bg-white rounded-md shadow-2xl w-full max-w-lg overflow-hidden animate-scale-in" onclick="event.stopPropagation()">
          <div class="p-6 border-b border-slate-100 flex justify-between items-center bg-[#f8f9fa]">
            <div>
              <h2 class="text-lg font-black text-slate-900 uppercase tracking-tight">Register AWS Endpoint</h2>
              <a href="#" onclick="hideCredentialModal(); navigateTo('guide'); return false;" class="text-xs font-bold text-[#f59e0b] hover:underline flex items-center gap-1 mt-0.5">
                <span>📖 Need help? View AWS Setup Guide</span> →
              </a>
            </div>
            <button class="text-slate-400 hover:text-slate-900 transition-colors" onclick="hideCredentialModal()">
              <span class="material-symbols-outlined">close</span>
            </button>
          </div>

          <div id="cred-modal-error" class="mx-6 mt-4 p-4 bg-red-50 border-l-4 border-red-500 text-red-700 text-xs font-bold uppercase tracking-tight hidden"></div>

          <form id="cred-form" onsubmit="handleAddCredential(event)" class="p-6 space-y-6">
            <div class="space-y-2">
              <label class="block text-[10px] font-black text-slate-500 uppercase tracking-widest">Logical Account Label</label>
              <input type="text" id="cred-label" placeholder="e.g. MISSION-CRITICAL-PROD" class="w-full h-11 px-4 bg-white border border-slate-200 rounded-md text-sm font-bold outline-none focus:border-[#ff9900] transition-all" required />
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div class="space-y-2">
                <label class="block text-[10px] font-black text-slate-500 uppercase tracking-widest">Access Key ID</label>
                <input type="text" id="cred-access-key" placeholder="AKIA..." class="w-full h-11 px-4 bg-white border border-slate-200 rounded-md text-sm font-mono font-bold outline-none focus:border-[#ff9900] transition-all" required />
              </div>
              <div class="space-y-2">
                <label class="block text-[10px] font-black text-slate-500 uppercase tracking-widest">Secret Access Key</label>
                <input type="password" id="cred-secret-key" placeholder="••••••••••••••••" class="w-full h-11 px-4 bg-white border border-slate-200 rounded-md text-sm font-mono font-bold outline-none focus:border-[#ff9900] transition-all" required />
              </div>
            </div>

            <div class="space-y-2">
              <label class="block text-[10px] font-black text-slate-500 uppercase tracking-widest">Primary Deployment Region</label>
              <select id="cred-region" class="w-full h-11 px-4 bg-white border border-slate-200 rounded-md text-sm outline-none focus:border-[#ff9900] transition-all cursor-pointer font-black uppercase tracking-widest text-[11px]">
                <option value="us-east-1" selected>US East (N. Virginia) — us-east-1</option>
                <option value="us-east-2">US East (Ohio) — us-east-2</option>
                <option value="us-west-1">US West (N. California) — us-west-1</option>
                <option value="us-west-2">US West (Oregon) — us-west-2</option>
                <option value="af-south-1">Africa (Cape Town) — af-south-1</option>
                <option value="ap-east-1">Asia Pacific (Hong Kong) — ap-east-1</option>
                <option value="ap-south-1">Asia Pacific (Mumbai) — ap-south-1</option>
                <option value="ap-south-2">Asia Pacific (Hyderabad) — ap-south-2</option>
                <option value="ap-northeast-3">Asia Pacific (Osaka) — ap-northeast-3</option>
                <option value="ap-northeast-2">Asia Pacific (Seoul) — ap-northeast-2</option>
                <option value="ap-southeast-1">Asia Pacific (Singapore) — ap-southeast-1</option>
                <option value="ap-southeast-2">Asia Pacific (Sydney) — ap-southeast-2</option>
                <option value="ap-southeast-3">Asia Pacific (Jakarta) — ap-southeast-3</option>
                <option value="ap-southeast-4">Asia Pacific (Melbourne) — ap-southeast-4</option>
                <option value="ap-southeast-5">Asia Pacific (Malaysia) — ap-southeast-5</option>
                <option value="ap-northeast-1">Asia Pacific (Tokyo) — ap-northeast-1</option>
                <option value="ca-central-1">Canada (Central) — ca-central-1</option>
                <option value="ca-west-1">Canada West (Calgary) — ca-west-1</option>
                <option value="eu-central-1">Europe (Frankfurt) — eu-central-1</option>
                <option value="eu-central-2">Europe (Zurich) — eu-central-2</option>
                <option value="eu-west-1">Europe (Ireland) — eu-west-1</option>
                <option value="eu-west-2">Europe (London) — eu-west-2</option>
                <option value="eu-south-1">Europe (Milan) — eu-south-1</option>
                <option value="eu-south-2">Europe (Spain) — eu-south-2</option>
                <option value="eu-west-3">Europe (Paris) — eu-west-3</option>
                <option value="eu-north-1">Europe (Stockholm) — eu-north-1</option>
                <option value="il-central-1">Israel (Tel Aviv) — il-central-1</option>
                <option value="me-south-1">Middle East (Bahrain) — me-south-1</option>
                <option value="me-central-1">Middle East (UAE) — me-central-1</option>
                <option value="sa-east-1">South America (São Paulo) — sa-east-1</option>
                <option value="us-gov-east-1">AWS GovCloud (US-East) — us-gov-east-1</option>
                <option value="us-gov-west-1">AWS GovCloud (US-West) — us-gov-west-1</option>
              </select>
            </div>

            <input type="hidden" id="cred-default" value="false" />

            <div class="pt-4 flex gap-3">
              <button type="button" class="flex-1 h-11 bg-slate-100 hover:bg-slate-200 text-slate-700 font-black rounded-md transition-all uppercase tracking-widest text-[11px]" onclick="hideCredentialModal()">Discard</button>
              <button type="submit" class="flex-1 h-11 bg-[#ff9900] hover:bg-[#ec8b00] text-white font-black rounded-md transition-all flex items-center justify-center gap-2 uppercase tracking-widest text-[11px] shadow-lg shadow-orange-100" id="cred-submit-btn">
                <span class="auth-btn-text">Register Account</span>
                <span class="auth-btn-loader hidden animate-spin material-symbols-outlined">progress_activity</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- Rename Modal -->
      <div class="modal-overlay fixed inset-0 bg-[#0f1117]/80 z-[100] hidden items-center justify-center p-4" id="edit-modal" onclick="closeEditModal(event)">
        <div class="modal-content bg-white rounded-md shadow-2xl w-full max-w-md overflow-hidden animate-scale-in" onclick="event.stopPropagation()">
          <div class="p-6 border-b border-slate-100 flex justify-between items-center bg-[#f8f9fa]">
            <h2 class="text-lg font-black text-slate-900 uppercase tracking-tight">Modify Account Configuration</h2>
            <button class="text-slate-400 hover:text-slate-900 transition-colors" onclick="hideEditModal()">
              <span class="material-symbols-outlined">close</span>
            </button>
          </div>

          <form id="edit-form" onsubmit="handleEditCredential(event)" class="p-6 space-y-5">
            <input type="hidden" id="edit-cred-id" />
            <div class="space-y-2">
              <label class="block text-[10px] font-black text-slate-500 uppercase tracking-widest">Logical Label</label>
              <input type="text" id="edit-label" class="w-full h-11 px-4 bg-white border border-slate-200 rounded-md text-sm font-bold outline-none focus:border-[#ff9900] transition-all" required />
            </div>
            
            <div class="space-y-2">
              <label class="block text-[10px] font-black text-slate-500 uppercase tracking-widest">SNS Topic ARN (Mission Control Alerts)</label>
              <input type="text" id="edit-sns" placeholder="arn:aws:sns:..." class="w-full h-11 px-4 bg-white border border-slate-200 rounded-md text-sm font-mono font-bold outline-none focus:border-[#ff9900] transition-all" />
              <p class="text-[10px] text-slate-500 font-bold uppercase tracking-widest italic">Critical security alerts will be broadcast to this topic.</p>
            </div>

            <div id="edit-modal-error" class="p-4 bg-red-50 text-red-700 text-[10px] font-black uppercase tracking-tight hidden border-l-4 border-red-500"></div>

            <div class="pt-4 flex gap-3">
              <button type="submit" class="w-full h-11 bg-[#ff9900] hover:bg-[#ec8b00] text-white font-black rounded-md transition-all flex items-center justify-center gap-2 uppercase tracking-widest text-[12px] shadow-lg shadow-orange-100" id="edit-submit-btn">
                <span class="auth-btn-text">Apply Changes</span>
                <span class="auth-btn-loader hidden animate-spin material-symbols-outlined">progress_activity</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `;
}

// ---- Modal Controls ----
window.showCredentialModal = function () {
  const el = document.getElementById('cred-modal');
  el.classList.remove('hidden');
  el.classList.add('flex');
};

window.hideCredentialModal = function () {
  const el = document.getElementById('cred-modal');
  el.classList.add('hidden');
  el.classList.remove('flex');
  document.getElementById('cred-form')?.reset();
  const errorEl = document.getElementById('cred-modal-error');
  if (errorEl) errorEl.classList.add('hidden');
};

window.closeCredentialModal = function (e) {
  if (e.target.id === 'cred-modal') {
    hideCredentialModal();
  }
};

// ---- Add Credential ----
window.handleAddCredential = async function (e) {
  e.preventDefault();

  const btn = document.getElementById('cred-submit-btn');
  const btnText = btn.querySelector('.auth-btn-text');
  const btnLoader = btn.querySelector('.auth-btn-loader');
  const errorEl = document.getElementById('cred-modal-error');

  const label = document.getElementById('cred-label').value.trim();
  const accessKeyId = document.getElementById('cred-access-key').value.trim();
  const secretAccessKey = document.getElementById('cred-secret-key').value.trim();
  const region = document.getElementById('cred-region').value;
  const isDefault = false;

  btnText.classList.add('hidden');
  btnLoader.classList.remove('hidden');
  btn.disabled = true;
  errorEl.classList.add('hidden');

  try {
    const resp = await credentialFetch('', {
      method: 'POST',
      body: JSON.stringify({ label, accessKeyId, secretAccessKey, region, isDefault }),
    });

    const data = await resp.json();

    if (!resp.ok) {
      throw new Error(data.error || 'Failed to save credential');
    }

    clearApiCache();
    hideCredentialModal();
    // Use navigateTo if globally available, otherwise reload
    if (window.navigateTo) window.navigateTo('credentials');
    else window.location.reload();
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.classList.remove('hidden');
  } finally {
    btnText.classList.remove('hidden');
    btnLoader.classList.add('hidden');
    btn.disabled = false;
  }
};

// ---- Edit Controls ----
window.showEditModal = function (id, currentLabel, currentSns) {
  const el = document.getElementById('edit-modal');
  el.classList.remove('hidden');
  el.classList.add('flex');
  document.getElementById('edit-cred-id').value = id;
  document.getElementById('edit-label').value = currentLabel;
  document.getElementById('edit-sns').value = currentSns;
};

window.hideEditModal = function () {
  const el = document.getElementById('edit-modal');
  el.classList.add('hidden');
  el.classList.remove('flex');
  const errorEl = document.getElementById('edit-modal-error');
  if (errorEl) errorEl.classList.add('hidden');
};

window.closeEditModal = function (e) {
  if (e.target.id === 'edit-modal') hideEditModal();
};

window.handleEditCredential = async function (e) {
  e.preventDefault();
  const id = document.getElementById('edit-cred-id').value;
  const newLabel = document.getElementById('edit-label').value.trim();
  const newSns = document.getElementById('edit-sns').value.trim() || null;
  if (!newLabel) return;

  const btn = document.getElementById('edit-submit-btn');
  const btnText = btn.querySelector('.auth-btn-text');
  const btnLoader = btn.querySelector('.auth-btn-loader');
  const errorEl = document.getElementById('edit-modal-error');

  btnText.classList.add('hidden');
  btnLoader.classList.remove('hidden');
  btn.disabled = true;
  errorEl.classList.add('hidden');

  try {
    const token = getToken();
    const resp = await fetch(`${API_BASE}/api/credentials/${id}`, {
      method: 'PUT',
      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ label: newLabel, snsTopicArn: newSns })
    });
    
    if (resp.ok) {
      clearApiCache();
      hideEditModal();
      if (window.navigateTo) window.navigateTo('credentials');
      else window.location.reload();
    } else {
      const data = await resp.json();
      throw new Error(data.error || 'Failed to edit credential');
    }
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.classList.remove('hidden');
  } finally {
    btnText.classList.remove('hidden');
    btnLoader.classList.add('hidden');
    btn.disabled = false;
  }
};

window.setDefaultCredential = async function (id, event) {
  // Find the button and show loading state
  const btn = event?.target;
  const originalText = btn ? btn.innerText : 'Set Default';
  if (btn && btn.tagName === 'BUTTON') {
    btn.innerText = 'Setting...';
    btn.disabled = true;
  }

  try {
    const token = getToken();
    const resp = await fetch(`${API_BASE}/api/credentials/${id}/default`, {
      method: 'PATCH',
      headers: { 'Authorization': `Bearer ${token}` },
    });
    
    if (resp.ok) {
      clearApiCache();
      // Find the credential details to update active state
      try {
        const listResp = await fetch(`${API_BASE}/api/credentials`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (listResp.ok) {
          const credentials = await listResp.json();
          const target = credentials.find(c => String(c.id) === String(id));
          if (target) {
            const { setActiveCredentialId, setActiveCredentialLabel, setActiveRegion } = await import('../auth.js');
            setActiveCredentialId(target.id);
            setActiveCredentialLabel(target.label);
            if (target.region) setActiveRegion(target.region);
            
            const { clearApiCache } = await import('../data.js');
            clearApiCache();
          }
        }
      } catch (e) {
        console.warn('Failed to auto-switch active state:', e);
      }

      clearApiCache();
      // Refresh the page
      if (window.navigateTo) window.navigateTo('credentials');
      else window.location.reload();
    } else {
      const data = await resp.json();
      alert(data.error || 'Failed to set default');
      if (btn) {
        btn.innerText = originalText;
        btn.disabled = false;
      }
    }
  } catch (err) {
    alert('Error: ' + err.message);
    if (btn) {
      btn.innerText = originalText;
      btn.disabled = false;
    }
  }
};

// ---- Delete ----
window.deleteCredential = async function (id) {
  if (!confirm('Are you sure you want to delete this account? All associated data will be removed.')) return;

  try {
    const token = getToken();
    const resp = await fetch(`${API_BASE}/api/credentials/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` },
    });
    if (resp.ok) {
      clearApiCache();
      const activeId = getActiveCredentialId();
      if (String(id) === String(activeId)) {
        setActiveCredentialId(null);
        setActiveCredentialLabel(null);
      }
      if (window.navigateTo) window.navigateTo('credentials');
      else window.location.reload();
    } else {
      const data = await resp.json();
      alert(data.error || 'Failed to delete');
    }
  } catch (err) {
    alert('Error: ' + err.message);
  }
};

window.toggleFocusMode = function () {
  const current = localStorage.getItem('isFocusMode') === 'true';
  localStorage.setItem('isFocusMode', !current);
  if (window.navigateTo) window.navigateTo('credentials');
  else window.location.reload();
};
