/**
 * CloudGrid — Persistent Notification Store
 * Records every toast event (message, type, timestamp, read-status) into
 * localStorage so they survive page reloads and can be displayed in the
 * notification bell panel.
 */

const STORAGE_KEY = 'cloudgrid_notifications';
const MAX_NOTIFICATIONS = 100; // keep the list bounded

/** @returns {Array<{id:string, message:string, type:string, timestamp:number, read:boolean}>} */
function _load() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

function _save(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch { /* storage quota — silently ignore */ }
}

/** In-memory mirror of the persisted list (populated on module load) */
export let notifications = _load();

/**
 * Push a new notification record.
 * @param {string} message
 * @param {'info'|'success'|'warning'|'error'} type
 */
export function addNotification(message, type = 'info') {
  const record = {
    id: Date.now() + '-' + Math.random().toString(36).slice(2, 7),
    message,
    type,
    timestamp: Date.now(),
    read: false,
  };

  notifications.unshift(record); // newest first

  // Trim to max
  if (notifications.length > MAX_NOTIFICATIONS) {
    notifications = notifications.slice(0, MAX_NOTIFICATIONS);
  }

  _save(notifications);
  _emitChange();
  return record.id;
}

/** Mark every notification as read */
export function markAllRead() {
  notifications = notifications.map(n => ({ ...n, read: true }));
  _save(notifications);
  _emitChange();
}

/** Clear all notifications */
export function clearAll() {
  notifications = [];
  _save(notifications);
  _emitChange();
}

/** Count of unread notifications */
export function getUnreadCount() {
  return notifications.filter(n => !n.read).length;
}

// ----- Simple change-listener so the bell badge can stay in sync -----
const _listeners = new Set();

export function onNotificationsChange(fn) {
  _listeners.add(fn);
  return () => _listeners.delete(fn); // returns an unsubscribe function
}

function _emitChange() {
  _listeners.forEach(fn => fn(notifications));
}
