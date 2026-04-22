/* ============================================
   SETTINGS PAGE — Live AWS Config
   ============================================ */
import { fetchConfig, fetchSettings, updateSettings } from '../data.js';

window.updateTargetInstance = async function(instanceId) {
  try {
    await updateSettings({ targetInstanceId: instanceId });
    console.log('Target instance updated to:', instanceId);
  } catch (err) {
    console.error('Failed to update target instance', err);
  }
};

window.saveSnsSettings = async function() {
  const arnInput = document.getElementById('sns-topic-arn-input');
  const arn = arnInput?.value?.trim() || '';
  const result = document.getElementById('sns-test-result');
  
  if (!arn) {
    alert('Please enter an SNS Topic ARN.');
    return;
  }

  try {
    await updateSettings({ snsTopicArn: arn });
    if (result) {
      result.style.display = 'block';
      result.style.background = 'var(--success-bg)';
      result.style.color = 'var(--success)';
      result.textContent = '✅ SNS Topic saved successfully.';
    }
    
    // Update active topic display
    const activeTopicEl = document.getElementById('active-sns-topic');
    if (activeTopicEl) activeTopicEl.textContent = arn;
    
    // Update badge
    const badge = document.getElementById('sns-status-badge');
    if (badge) {
      badge.textContent = 'Configured';
      badge.style.background = 'var(--success-bg)';
      badge.style.color = 'var(--success)';
    }

    if (arnInput) arnInput.value = '';
  } catch (err) {
    if (result) {
      result.style.display = 'block';
      result.style.background = 'var(--critical-bg)';
      result.style.color = 'var(--critical)';
      result.textContent = '❌ Failed to save: ' + err.message;
    }
  }
};



export async function renderSettings() {
  const [config, settings] = await Promise.all([
    fetchConfig(),
    fetchSettings()
  ]);
  const currentInstanceId = settings.targetInstanceId || config.instanceId;

  return `
    <div class="page-container">
      <div class="page-header">
        <h1>Configuration</h1>
        <p>Cloud Grid system configuration (live from CloudFormation)</p>
      </div>

      ${config.error ? `
        <div class="aws-panel" style="border-left: 4px solid var(--error); margin-bottom: var(--space-6);">
          <div class="aws-panel-body" style="padding: var(--space-6); color: var(--error);">
            <strong>AWS Connection Error:</strong> ${config.error}
          </div>
        </div>
      ` : ''}
      <div class="grid-2" style="margin-bottom: var(--space-6);">
        <div class="aws-panel">
          <div class="aws-panel-header"><h3>Infrastructure</h3></div>
          <div style="padding: 0;"><div class="config-list">
            <div class="config-item">
              <span class="config-item-label">Infrastructure Instance</span>
              <div style="position: relative; display: inline-block;">
                <select id="instance-selector" style="
                  appearance: none; -webkit-appearance: none;
                  background-color: #1a1d21;
                  border: 1px solid var(--border-divider);
                  color: #e8eaed;
                  font-size: var(--text-xs);
                  font-family: var(--font-mono);
                  padding: 4px 28px 4px 10px;
                  border-radius: var(--radius-sm);
                  outline: none;
                  cursor: pointer;
                  min-width: 260px;
                  max-width: 340px;
                  onchange="window.updateTargetInstance(this.value)"
                ">
                  ${(config.instances || []).map(inst => `<option value="${inst.id}" style="background:#1a1d21;color:#e8eaed;" ${inst.id === currentInstanceId ? 'selected' : ''}>${inst.name} (${inst.id})</option>`).join('')}
                  ${(!config.instances || config.instances.length === 0) ? `<option value="N/A" style="background:#1a1d21;color:#e8eaed;">N/A</option>` : ''}
                </select>
                <span style="position:absolute;right:8px;top:50%;transform:translateY(-50%);pointer-events:none;color:#e8eaed;font-size:10px;">▼</span>
              </div>
            </div>
            <div class="config-item"><span class="config-item-label">Region</span><span class="config-item-value">${config.region}</span></div>
            <div class="config-item"><span class="config-item-label">Stack Name</span><span class="config-item-value">${config.stackName}</span></div>
            <div class="config-item"><span class="config-item-label">Stack Status</span><span class="config-item-value" style="color: ${config.stackStatus === 'CREATE_COMPLETE' ? 'var(--success)' : 'var(--warning)'}; font-weight: 600;">${config.stackStatus || 'NOT DEPLOYED'}</span></div>
            <div class="config-item"><span class="config-item-label">Schedule</span><span class="config-item-value">${config.schedule}</span></div>
            <div class="config-item"><span class="config-item-label">Lookback</span><span class="config-item-value">${config.lookbackMinutes} minutes</span></div>
          </div></div>
        </div>
        <div class="aws-panel">
          <div class="aws-panel-header"><h3>AI Engine</h3></div>
          <div style="padding: 0;"><div class="config-list">
            <div class="config-item"><span class="config-item-label">Bedrock Model</span><span class="config-item-value" style="font-size: var(--text-xs);">${config.bedrockModel}</span></div>
            <div class="config-item"><span class="config-item-label">Temperature</span><span class="config-item-value">0.1</span></div>
            <div class="config-item"><span class="config-item-label">Max Tokens</span><span class="config-item-value">1024</span></div>
          </div></div>
        </div>
      </div>

      <!-- SNS Alert Configuration -->
      <div class="aws-panel" id="sns-config-panel" style="margin-bottom: var(--space-6);">
        <div class="aws-panel-header">
          <h3>🔔 Alert Configuration (AWS SNS)</h3>
          <span class="badge" id="sns-status-badge" style="background: ${config.snsTopicArn && config.snsTopicArn !== 'Not configured' ? 'var(--success-bg)' : 'var(--bg-well)'}; color: ${config.snsTopicArn && config.snsTopicArn !== 'Not configured' ? 'var(--success)' : 'var(--text-muted)'}; border: 1px solid var(--border-divider);">
            ${config.snsTopicArn && config.snsTopicArn !== 'Not configured' ? 'Configured' : 'Not Configured'}
          </span>
        </div>
        <div class="aws-panel-body">
          <div style="display: grid; grid-template-columns: 1fr auto; gap: var(--space-3); align-items: flex-end; margin-bottom: var(--space-4);">
            <div class="instance-selector-group">
              <label style="font-size: var(--text-xs); color: var(--text-muted); text-transform: uppercase; font-weight: 700; display: block; margin-bottom: var(--space-2);">Add New SNS Topic ARN</label>
              <input
                id="sns-topic-arn-input"
                type="text"
                placeholder="arn:aws:sns:ap-south-1:123456789012:CloudGrid-Alerts"
                style="
                  width: 100%; box-sizing: border-box;
                  background: var(--bg-well); border: 1px solid var(--border-divider);
                  color: var(--text-primary); font-family: var(--font-mono); font-size: var(--text-sm);
                  padding: var(--space-3); border-radius: var(--radius-sm); outline: none;
                "
              />
            </div>
            <button class="btn btn-primary" onclick="window.saveSnsSettings()" style="height: 42px; padding: 0 var(--space-6);">Save Topic</button>
          </div>

          <div id="sns-test-result" style="display: none; font-size: var(--text-xs); padding: var(--space-2) var(--space-3); border-radius: var(--radius-sm); margin-bottom: var(--space-4);"></div>

          <div style="background: var(--bg-well); border: 1px solid var(--border-divider); border-radius: var(--radius-md); padding: var(--space-4); margin-bottom: var(--space-4);">
            <div style="font-size: var(--text-xs); color: var(--text-muted); text-transform: uppercase; font-weight: 700; margin-bottom: var(--space-2);">Currently Active Topic</div>
            <div id="active-sns-topic" style="font-family: var(--font-mono); font-size: var(--text-sm); color: var(--aws-smile); word-break: break-all;">
              ${settings.snsTopicArn || (config.snsTopicArn && config.snsTopicArn !== 'Not configured' ? config.snsTopicArn : 'None - Using system default from .env')}
            </div>
          </div>

          <div style="font-size: var(--text-xs); color: var(--text-muted); padding: var(--space-3); background: rgba(255,153,0,0.05); border-radius: var(--radius-sm); border: 1px solid rgba(255,153,0,0.2);">
            <strong>AWS Setup Required:</strong> Ensure your IAM user has <code>sns:Publish</code> permissions. 
            All alerts triggered by infrastructure threats will be sent to this topic.
          </div>
        </div>
      </div>

      <div class="aws-panel" style="margin-bottom: var(--space-6);">
        <div class="aws-panel-header"><h3>Monitored Log Groups</h3><span class="badge badge-success">${config.logGroups.length} active</span></div>
        <div class="aws-panel-body">
          <div style="display: flex; gap: var(--space-3); flex-wrap: wrap;">
            ${config.logGroups.map(lg => `
              <div style="display: flex; align-items: center; gap: var(--space-2); padding: var(--space-2) var(--space-4); background: var(--bg-well); border: 1px solid var(--border-divider); border-radius: var(--radius-md);">
                <div class="status-dot online"></div>
                <span style="font-family: var(--font-mono); font-size: var(--text-sm); color: var(--text-primary);">${lg}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>

      <div class="aws-panel">
        <div class="aws-panel-header"><h3>Data Flow Architecture</h3></div>
        <div class="aws-panel-body">
          <div style="display: flex; align-items: center; justify-content: center; gap: var(--space-4); flex-wrap: wrap; padding: var(--space-4) 0;">
            ${renderFlowStep('🖥️', 'EC2', 'Instance')}${renderFlowArrow()}${renderFlowStep('🔗', 'SSM', 'Agent')}${renderFlowArrow()}${renderFlowStep('📊', 'CloudWatch', 'Logs')}${renderFlowArrow()}${renderFlowStep('⏰', 'EventBridge', 'Trigger')}${renderFlowArrow()}${renderFlowStep('⚡', 'Lambda', 'Function')}${renderFlowArrow()}${renderFlowStep('🧠', 'Bedrock', 'AI')}${renderFlowArrow()}${renderFlowStep('🔧', 'SSM', 'Remediate')}
          </div>
        </div>
      </div>
    </div>
  `;
}


function renderFlowStep(icon, title, subtitle) {
  return `<div style="display:flex;flex-direction:column;align-items:center;gap:4px;min-width:64px;"><div style="width:48px;height:48px;border-radius:var(--radius-md);background:var(--bg-well);border:1px solid var(--border-color);display:flex;align-items:center;justify-content:center;font-size:1.25rem;">${icon}</div><span style="font-size:var(--text-xs);font-weight:700;color:var(--text-heading);">${title}</span><span style="font-size:0.625rem;color:var(--text-muted);">${subtitle}</span></div>`;
}

function renderFlowArrow() {
  return `<div style="color:var(--aws-smile);font-size:var(--text-lg);font-weight:700;">→</div>`;
}
