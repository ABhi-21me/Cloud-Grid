/* ============================================
   CLOUD GRID — AWS CREDENTIALS MANAGEMENT PAGE
   Add, view, and manage encrypted AWS keys
   ============================================ */
import { getToken } from '../auth.js';

async function credentialFetch(path, options = {}) {
  const token = getToken();
  const headers = {
    'Authorization': `Bearer ${token}`,
  };
  if (options.body) {
    headers['Content-Type'] = 'application/json';
  }
  const resp = await fetch(`/api/credentials${path}`, {
    ...options,
    headers: {
      ...headers,
      ...options.headers,
    },
  });
  return resp;
}

export async function renderCredentials() {
  let credentials = [];
  try {
    const resp = await credentialFetch('');
    if (resp.ok) credentials = await resp.json();
  } catch (e) {
    console.error('Failed to fetch credentials:', e);
  }

  const credCards = credentials.length === 0
    ? `
      <div class="cred-empty">
        <div class="cred-empty-icon">🔑</div>
        <h3>No AWS Credentials</h3>
        <p>Add your AWS Access Key to start monitoring your infrastructure.</p>
        <button class="aws-btn aws-btn-primary" onclick="showCredentialModal()">Add AWS Credential</button>
      </div>
    `
    : credentials.map(cred => `
      <div class="cred-card ${cred.isDefault ? 'cred-card--default' : ''}">
        <div class="cred-card-header">
          <div class="cred-card-label">
            <span class="cred-card-icon">🔐</span>
            <span>${cred.label}</span>
          </div>
          ${cred.isDefault ? '<span class="cred-badge">DEFAULT</span>' : ''}
        </div>
        <div class="cred-card-body">
          <div class="cred-field">
            <span class="cred-field-label">Access Key ID</span>
            <code class="cred-field-value">${cred.accessKeyId}</code>
          </div>
          <div class="cred-field">
            <span class="cred-field-label">Secret Access Key</span>
            <code class="cred-field-value">${cred.secretAccessKey}</code>
          </div>
          <div class="cred-field">
            <span class="cred-field-label">Region</span>
            <code class="cred-field-value">${cred.region}</code>
          </div>
          <div class="cred-field">
            <span class="cred-field-label">SNS Topic (Email Alerts)</span>
            <div class="cred-field-actions">
               <div style="flex: 1; display: flex; flex-direction: column;">
                 <code class="cred-field-value ${!cred.snsTopicArn ? 'text-muted' : ''}" style="word-break: break-all; font-size: 10px;">
                   ${cred.snsTopicArn ? cred.snsTopicArn : 'Not configured'}
                 </code>
                 ${cred.isSnsInherited ? '<span style="font-size: 9px; color: var(--aws-smile); font-weight: 600;">Linked to Settings</span>' : ''}
               </div>
               <button class="aws-btn-xs" onclick="window.showSnsModal('${cred.id}', '${cred.snsTopicArn || ''}', ${cred.snsEnabled})">
                ${cred.snsTopicArn ? 'Edit' : 'Add'}
               </button>
            </div>
          </div>
        </div>
        <div class="cred-card-actions">
          ${!cred.isDefault ? `<button class="aws-btn aws-btn-sm" onclick="window.setDefaultCredential('${cred.id}')">Set as Default</button>` : ''}
          <button class="aws-btn aws-btn-sm" onclick="window.showRenameModal('${cred.id}', '${cred.label.replace(/'/g, "\\'")}')">Rename</button>
          <button class="aws-btn aws-btn-sm aws-btn-danger" onclick="window.deleteCredential('${cred.id}')">Delete</button>
        </div>
      </div>
    `).join('');

  return `
    <style>
      .aws-btn-xs {
        padding: 4px 10px;
        font-size: 11px;
        min-height: auto;
        border-radius: 4px;
        margin-left: 10px;
        background: var(--bg-card);
        border: 1px solid var(--border-color);
        color: var(--text-primary);
        cursor: pointer;
        transition: all 0.2s;
      }
      .aws-btn-xs:hover {
        background: var(--bg-card-hover);
        border-color: var(--aws-smile);
      }
      .cred-field-actions {
        display: flex;
        align-items: center;
        width: 100%;
      }
      .cred-field-actions .cred-field-value {
        flex: 1;
        overflow: hidden;
        text-overflow: ellipsis;
      }
    </style>
    <div class="page-header">
      <h1>AWS Credentials</h1>
      <p class="page-desc">Manage your AWS access keys. Credentials are encrypted with AES-256-GCM before storage.</p>
    </div>

    <div class="cred-toolbar">
      <button class="aws-btn aws-btn-primary" onclick="showCredentialModal()">
        ＋ Add Credential
      </button>
    </div>

    <div class="cred-grid">
      ${credCards}
    </div>

    <!-- Add Credential Modal -->
    <div class="modal-overlay" id="cred-modal" style="display:none;" onclick="closeCredentialModal(event)">
      <div class="modal-content" onclick="event.stopPropagation()">
        <div class="modal-header">
          <h2>Add AWS Credential</h2>
          <button class="modal-close" onclick="hideCredentialModal()">✕</button>
        </div>

        <div id="cred-modal-error" class="auth-error" style="display:none;"></div>

        <form id="cred-form" onsubmit="handleAddCredential(event)" class="auth-form">
          <div class="auth-field">
            <label for="cred-label">Label</label>
            <input type="text" id="cred-label" placeholder="e.g. Production Account" required />
          </div>

          <div class="auth-field">
            <label for="cred-access-key">Access Key ID</label>
            <input type="text" id="cred-access-key" placeholder="AKIAIOSFODNN7EXAMPLE" required />
          </div>

          <div class="auth-field">
            <label for="cred-secret-key">Secret Access Key</label>
            <input type="password" id="cred-secret-key" placeholder="wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY" required />
          </div>

          <div class="auth-field">
            <label for="cred-region">Region</label>
            <select id="cred-region">
              <option value="ap-south-1" selected>Asia Pacific (Mumbai) — ap-south-1</option>
              <option value="us-east-1">US East (N. Virginia) — us-east-1</option>
              <option value="us-west-2">US West (Oregon) — us-west-2</option>
              <option value="eu-west-1">Europe (Ireland) — eu-west-1</option>
              <option value="eu-central-1">Europe (Frankfurt) — eu-central-1</option>
              <option value="ap-southeast-1">Asia Pacific (Singapore) — ap-southeast-1</option>
              <option value="ap-northeast-1">Asia Pacific (Tokyo) — ap-northeast-1</option>
            </select>
          </div>

          <div class="auth-field" style="flex-direction: row; align-items: center; gap: var(--space-2);">
            <input type="checkbox" id="cred-default" />
            <label for="cred-default" style="margin: 0; cursor: pointer;">Set as default credential</label>
          </div>

          <button type="submit" class="auth-btn" id="cred-submit-btn">
            <span class="auth-btn-text">Save Credential</span>
            <span class="auth-btn-loader" style="display:none;">⏳ Encrypting & Saving...</span>
          </button>
        </form>
      </div>
    </div>

    <!-- SNS Settings Modal -->
    <div class="modal-overlay" id="sns-modal" style="display:none;" onclick="closeSnsModal(event)">
      <div class="modal-content" onclick="event.stopPropagation()">
        <div class="modal-header">
          <h2>SNS Notification Settings</h2>
          <button class="modal-close" onclick="hideSnsModal()">✕</button>
        </div>

        <div id="sns-modal-error" class="auth-error" style="display:none;"></div>

        <form id="sns-form" onsubmit="handleUpdateSns(event)" class="auth-form">
          <input type="hidden" id="sns-cred-id" />
          
          <div class="auth-field">
            <label for="sns-arn">SNS Topic ARN</label>
            <input type="text" id="sns-arn" placeholder="arn:aws:sns:region:account-id:topic-name" required />
            <p class="text-xs text-muted" style="margin-top:4px;">Threat alerts will be sent to this topic.</p>
          </div>

          <div class="auth-field" style="flex-direction: row; align-items: center; gap: var(--space-2);">
            <input type="checkbox" id="sns-enabled" checked />
            <label for="sns-enabled" style="margin: 0; cursor: pointer;">Enable Email Notifications</label>
          </div>

          <button type="submit" class="auth-btn" id="sns-submit-btn">
            <span class="auth-btn-text">Update SNS Settings</span>
            <span class="auth-btn-loader" style="display:none;">⏳ Saving...</span>
          </button>
          
          <button type="button" class="aws-btn aws-btn-sm aws-btn-danger" style="margin-top:10px; width:100%;" onclick="window.removeSnsTopic()">
            Remove SNS Topic
          </button>
        </form>
      </div>
    </div>

    <!-- Rename Credential Modal -->
    <div class="modal-overlay" id="rename-modal" style="display:none;" onclick="closeRenameModal(event)">
      <div class="modal-content" onclick="event.stopPropagation()">
        <div class="modal-header">
          <h2>Rename Credential</h2>
          <button class="modal-close" onclick="hideRenameModal()">✕</button>
        </div>

        <div id="rename-modal-error" class="auth-error" style="display:none;"></div>

        <form id="rename-form" onsubmit="handleRenameCredential(event)" class="auth-form">
          <input type="hidden" id="rename-cred-id" />
          <div class="auth-field">
            <label for="rename-label">New Label</label>
            <input type="text" id="rename-label" placeholder="e.g. Production Account" required />
          </div>

          <button type="submit" class="auth-btn" id="rename-submit-btn">
            <span class="auth-btn-text">Update Name</span>
            <span class="auth-btn-loader" style="display:none;">⏳ Updating...</span>
          </button>
        </form>
      </div>
    </div>
  `;
}

// ---- Modal Controls ----
window.showCredentialModal = function () {
  document.getElementById('cred-modal').style.display = 'flex';
};

window.hideCredentialModal = function () {
  document.getElementById('cred-modal').style.display = 'none';
  document.getElementById('cred-form')?.reset();
  const errorEl = document.getElementById('cred-modal-error');
  if (errorEl) errorEl.style.display = 'none';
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
  const isDefault = document.getElementById('cred-default').checked;

  btnText.style.display = 'none';
  btnLoader.style.display = 'inline';
  btn.disabled = true;
  errorEl.style.display = 'none';

  try {
    const resp = await credentialFetch('', {
      method: 'POST',
      body: JSON.stringify({ label, accessKeyId, secretAccessKey, region, isDefault }),
    });

    const data = await resp.json();

    if (!resp.ok) {
      throw new Error(data.error || 'Failed to save credential');
    }

    hideCredentialModal();
    navigateTo('credentials');
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.style.display = 'block';
  } finally {
    btnText.style.display = 'inline';
    btnLoader.style.display = 'none';
    btn.disabled = false;
  }
};

// ---- Rename Controls ----
window.showRenameModal = function (id, currentLabel) {
  document.getElementById('rename-modal').style.display = 'flex';
  document.getElementById('rename-cred-id').value = id;
  document.getElementById('rename-label').value = currentLabel;
};

window.hideRenameModal = function () {
  document.getElementById('rename-modal').style.display = 'none';
  const errorEl = document.getElementById('rename-modal-error');
  if (errorEl) errorEl.style.display = 'none';
};

window.closeRenameModal = function (e) {
  if (e.target.id === 'rename-modal') {
    hideRenameModal();
  }
};

// ---- SNS Controls ----
window.showSnsModal = function (id, currentArn, isEnabled) {
  document.getElementById('sns-modal').style.display = 'flex';
  document.getElementById('sns-cred-id').value = id;
  document.getElementById('sns-arn').value = currentArn;
  document.getElementById('sns-enabled').checked = isEnabled;
};

window.hideSnsModal = function () {
  document.getElementById('sns-modal').style.display = 'none';
  const errorEl = document.getElementById('sns-modal-error');
  if (errorEl) errorEl.style.display = 'none';
};

window.closeSnsModal = function (e) {
  if (e.target.id === 'sns-modal') {
    hideSnsModal();
  }
};

window.handleUpdateSns = async function (e) {
  e.preventDefault();
  const id = document.getElementById('sns-cred-id').value;
  const snsTopicArn = document.getElementById('sns-arn').value.trim();
  const snsEnabled = document.getElementById('sns-enabled').checked;
  
  const btn = document.getElementById('sns-submit-btn');
  const btnText = btn.querySelector('.auth-btn-text');
  const btnLoader = btn.querySelector('.auth-btn-loader');
  const errorEl = document.getElementById('sns-modal-error');

  btnText.style.display = 'none';
  btnLoader.style.display = 'inline';
  btn.disabled = true;
  errorEl.style.display = 'none';

  try {
    const token = getToken();
    const resp = await fetch(`/api/credentials/${id}`, {
      method: 'PUT',
      headers: { 
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ snsTopicArn, snsEnabled })
    });
    
    if (resp.ok) {
      hideSnsModal();
      navigateTo('credentials');
    } else {
      const data = await resp.json();
      throw new Error(data.error || 'Failed to update SNS settings');
    }
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.style.display = 'block';
  } finally {
    btnText.style.display = 'inline';
    btnLoader.style.display = 'none';
    btn.disabled = false;
  }
};

window.removeSnsTopic = async function() {
  const id = document.getElementById('sns-cred-id').value;
  if (!confirm('Are you sure you want to remove the SNS topic for this credential?')) return;

  try {
    const token = getToken();
    const resp = await fetch(`/api/credentials/${id}`, {
      method: 'PUT',
      headers: { 
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ snsTopicArn: '', snsEnabled: false })
    });
    
    if (resp.ok) {
      hideSnsModal();
      navigateTo('credentials');
    } else {
      const data = await resp.json();
      alert(data.error || 'Failed to remove SNS topic');
    }
  } catch (err) {
    alert('Error: ' + err.message);
  }
};

window.handleRenameCredential = async function (e) {
  e.preventDefault();
  const id = document.getElementById('rename-cred-id').value;
  const newLabel = document.getElementById('rename-label').value.trim();
  
  if (!newLabel) return;

  const btn = document.getElementById('rename-submit-btn');
  const btnText = btn.querySelector('.auth-btn-text');
  const btnLoader = btn.querySelector('.auth-btn-loader');
  const errorEl = document.getElementById('rename-modal-error');

  btnText.style.display = 'none';
  btnLoader.style.display = 'inline';
  btn.disabled = true;
  errorEl.style.display = 'none';

  try {
    const token = getToken();
    const resp = await fetch(`/api/credentials/${id}`, {
      method: 'PUT',
      headers: { 
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ label: newLabel })
    });
    
    if (resp.ok) {
      hideRenameModal();
      navigateTo('credentials');
    } else {
      const data = await resp.json();
      throw new Error(data.error || 'Failed to rename credential');
    }
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.style.display = 'block';
  } finally {
    btnText.style.display = 'inline';
    btnLoader.style.display = 'none';
    btn.disabled = false;
  }
};

// ---- Set Default ----
window.setDefaultCredential = async function (id) {
  console.log('[Credentials] Setting default:', id);
  try {
    const token = getToken();
    const resp = await fetch(`/api/credentials/${id}/default`, {
      method: 'PATCH',
      headers: { 'Authorization': `Bearer ${token}` },
    });
    console.log('[Credentials] Set default response:', resp.status);
    if (resp.ok) {
      navigateTo('credentials');
    } else {
      const data = await resp.json();
      alert(data.error || 'Failed to set default');
    }
  } catch (err) {
    console.error('[Credentials] Set default error:', err);
    alert('Error: ' + err.message);
  }
};

// ---- Delete ----
window.deleteCredential = async function (id) {
  console.log('[Credentials] Deleting:', id);
  if (!confirm('Are you sure you want to delete this credential?')) return;

  try {
    const token = getToken();
    const resp = await fetch(`/api/credentials/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` },
    });
    console.log('[Credentials] Delete response:', resp.status);
    if (resp.ok) {
      navigateTo('credentials');
    } else {
      const data = await resp.json();
      alert(data.error || 'Failed to delete');
    }
  } catch (err) {
    console.error('[Credentials] Delete error:', err);
    alert('Error: ' + err.message);
  }
};
