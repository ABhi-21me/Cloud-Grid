/**
 * CloudGrid — Notification Bell Panel
 *
 * Exports:
 *   toggleNotificationsPanel()   – open or close the slide-in panel
 *   initBellBadge()              – wire badge update listeners
 */

import {
  notifications,
  markAllRead,
  clearAll,
  getUnreadCount,
  onNotificationsChange,
} from '../utils/notifications.js';

// ---------- helpers ----------

function _typeIcon(type) {
  return type === 'success' ? '✅'
       : type === 'error'   ? '🚨'
       : type === 'warning' ? '⚠️'
       : 'ℹ️';
}

function _typeColor(type) {
  return type === 'success' ? '#16a34a'
       : type === 'error'   ? '#dc2626'
       : type === 'warning' ? '#d97706'
       : '#2563eb';
}

function _typeBg(type) {
  return type === 'success' ? 'rgba(22,163,74,0.07)'
       : type === 'error'   ? 'rgba(220,38,38,0.07)'
       : type === 'warning' ? 'rgba(217,119,6,0.07)'
       : 'rgba(37,99,235,0.05)';
}

function _relativeTime(ts) {
  const diff = Date.now() - ts;
  const s = Math.floor(diff / 1000);
  if (s < 60)  return 'just now';
  const m = Math.floor(s / 60);
  if (m < 60)  return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24)  return `${h}h ago`;
  return new Date(ts).toLocaleDateString();
}

// ---------- panel rendering ----------

function _buildPanelHTML(list) {
  if (list.length === 0) {
    return `
      <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;color:rgba(0,0,0,0.28);padding:40px 0;">
        <span style="font-size:40px;">🔔</span>
        <div style="font-size:12px;font-weight:600;text-align:center;line-height:1.5;">No notifications yet.<br>Scan events will appear here.</div>
      </div>
    `;
  }
  return list.map(n => `
    <div style="
      padding:14px 18px;
      border-bottom:1px solid rgba(0,0,0,0.06);
      background:${n.read ? 'transparent' : _typeBg(n.type)};
      display:flex;gap:12px;align-items:flex-start;
      transition:background 0.2s;
    ">
      <span style="font-size:18px;flex-shrink:0;margin-top:1px;">${_typeIcon(n.type)}</span>
      <div style="flex:1;min-width:0;">
        <div style="
          font-size:12px;font-weight:${n.read ? '500' : '700'};
          color:${n.read ? 'rgba(0,0,0,0.65)' : '#0f1117'};
          line-height:1.45;word-break:break-word;
        ">${n.message}</div>
        <div style="
          font-size:10px;font-weight:600;
          color:${_typeColor(n.type)};
          margin-top:4px;font-family:'JetBrains Mono',monospace;
          text-transform:uppercase;letter-spacing:0.06em;
        ">${n.type} · <span style="color:rgba(0,0,0,0.4);font-weight:500;text-transform:none;">${_relativeTime(n.timestamp)}</span></div>
      </div>
      ${!n.read ? '<span style="width:7px;height:7px;background:#FF9900;border-radius:50%;flex-shrink:0;margin-top:5px;"></span>' : ''}
    </div>
  `).join('');
}

function _renderPanel() {
  const list = notifications; // already sorted newest-first
  const unread = getUnreadCount();
  const panel = document.createElement('div');
  panel.id = 'notifications-panel';
  panel.setAttribute('aria-label', 'Notification panel');
  panel.style.cssText = `
    position:fixed;top:0;right:0;width:380px;max-width:100vw;height:100vh;
    background:rgba(255,255,255,0.97);backdrop-filter:blur(20px);
    border-left:1px solid rgba(0,0,0,0.08);
    box-shadow:-8px 0 32px rgba(0,0,0,0.12);
    z-index:9000;display:flex;flex-direction:column;
    transform:translateX(100%);transition:transform 0.28s cubic-bezier(0.22,1,0.36,1);
  `;
  panel.innerHTML = `
    <!-- Header -->
    <div style="display:flex;align-items:center;justify-content:space-between;padding:16px 18px;border-bottom:1px solid rgba(0,0,0,0.08);flex-shrink:0;background:rgba(255,255,255,0.6);">
      <div style="display:flex;align-items:center;gap:10px;">
        <span style="font-size:16px;">🔔</span>
        <div>
          <div style="font-size:13px;font-weight:800;color:#0f1117;letter-spacing:-0.2px;">Notifications</div>
          ${unread > 0
            ? `<div style="font-size:10px;font-weight:700;color:#FF9900;">${unread} unread</div>`
            : `<div style="font-size:10px;color:rgba(0,0,0,0.4);">All caught up</div>`}
        </div>
      </div>
      <div style="display:flex;gap:8px;align-items:center;">
        ${list.length > 0 ? `
          <button id="notif-clear-btn" style="font-size:10px;font-weight:700;color:rgba(0,0,0,0.4);background:transparent;border:none;cursor:pointer;padding:4px 8px;border-radius:4px;" onmouseover="this.style.color='#dc2626'" onmouseout="this.style.color='rgba(0,0,0,0.4)'">Clear all</button>
        ` : ''}
        <button id="notif-close-btn" style="width:30px;height:30px;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.04);border:none;border-radius:6px;cursor:pointer;font-size:18px;color:rgba(0,0,0,0.5);" onmouseover="this.style.background='rgba(0,0,0,0.09)'" onmouseout="this.style.background='rgba(0,0,0,0.04)'">&times;</button>
      </div>
    </div>

    <!-- List -->
    <div id="notif-list" style="flex:1;overflow-y:auto;">
      ${_buildPanelHTML(list)}
    </div>

    <!-- Footer -->
    <div style="padding:10px 18px;border-top:1px solid rgba(0,0,0,0.06);font-size:10px;color:rgba(0,0,0,0.3);text-align:center;font-family:'JetBrains Mono',monospace;flex-shrink:0;">
      Last ${Math.min(list.length, 100)} events · auto-captured from scan/remediation
    </div>
  `;

  document.body.appendChild(panel);

  // Animate in
  requestAnimationFrame(() => {
    requestAnimationFrame(() => { panel.style.transform = 'translateX(0)'; });
  });

  // Wire close
  panel.querySelector('#notif-close-btn').addEventListener('click', closePanel);

  // Wire clear-all
  const clearBtn = panel.querySelector('#notif-clear-btn');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      clearAll();
      document.querySelector('#notif-list').innerHTML = _buildPanelHTML([]);
      // Update header
      panel.querySelector('#notif-clear-btn')?.remove();
      const unreadLabel = panel.querySelector('[data-unread-label]');
      if (unreadLabel) unreadLabel.textContent = 'All caught up';
    });
  }

  // Click outside to close
  setTimeout(() => {
    document.addEventListener('click', _outsideClick);
  }, 50);

  // Mark all as read & update badge
  markAllRead();
  if (typeof window._updateBellBadge === 'function') window._updateBellBadge();
}

function _outsideClick(e) {
  const panel = document.getElementById('notifications-panel');
  if (panel && !panel.contains(e.target)) {
    // Don't close if the user clicked the bell button itself
    const bellBtn = document.getElementById('bell-btn');
    if (bellBtn && bellBtn.contains(e.target)) return;
    closePanel();
  }
}

function closePanel() {
  const panel = document.getElementById('notifications-panel');
  if (!panel) return;
  panel.style.transform = 'translateX(100%)';
  setTimeout(() => panel.remove(), 300);
  document.removeEventListener('click', _outsideClick);
  markAllRead();
  if (typeof window._updateBellBadge === 'function') window._updateBellBadge();
}

// ---------- public API ----------

export function toggleNotificationsPanel() {
  if (document.getElementById('notifications-panel')) {
    closePanel();
  } else {
    _renderPanel();
  }
}

/**
 * Call once after the shell is rendered.
 * Sets up window._updateBellBadge so toast.js can poke it, and subscribes to
 * the notifications change-listener to keep the badge count live.
 */
export function initBellBadge() {
  function update() {
    const badge = document.getElementById('notification-badge');
    if (!badge) return;
    const count = getUnreadCount();
    if (count > 0) {
      badge.textContent = count > 99 ? '99+' : String(count);
      badge.style.display = 'flex';
    } else {
      badge.style.display = 'none';
    }
  }

  window._updateBellBadge = update;
  onNotificationsChange(update);
  update(); // initial paint
}
