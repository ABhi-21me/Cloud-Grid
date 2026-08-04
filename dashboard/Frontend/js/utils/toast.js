/**
 * CloudGrid — Modern Toast Notification System
 * Bottom-right corner, smooth animations, auto-dismiss.
 * Every toast is also persisted to the notification store.
 */
import { addNotification } from './notifications.js';

class ToastManager {
  constructor() {
    this.container = null;
    this.toasts = [];
  }

  _createContainer() {
    if (this.container) return;
    this.container = document.createElement('div');
    this.container.id = 'toast-container';
    this.container.className = 'toast-container';
    document.body.appendChild(this.container);
  }

  show(message, type = 'info', duration = 10000) {
    // Persist to the notification store so the bell panel can display it
    addNotification(message, type);
    // Refresh the bell badge if it's already in the DOM
    if (typeof window._updateBellBadge === 'function') window._updateBellBadge();

    this._createContainer();

    const id = Date.now() + Math.random().toString(36).substr(2, 9);
    const toast = document.createElement('div');
    toast.className = `toast toast-${type} animate-slide-in-right`;
    toast.id = `toast-${id}`;

    const icon = type === 'success' ? '✅' : type === 'error' ? '🚨' : type === 'warning' ? '⚠️' : 'ℹ️';

    toast.innerHTML = `
      <div class="toast-icon">${icon}</div>
      <div class="toast-content">
        <div class="toast-message">${message}</div>
      </div>
      <button class="toast-close" onclick="this.parentElement.remove()">×</button>
      <div class="toast-progress"></div>
    `;

    this.container.appendChild(toast);

    // Auto-dismiss
    const timeout = setTimeout(() => {
      this.dismiss(id);
    }, duration);

    this.toasts.push({ id, toast, timeout });
    return id;
  }

  dismiss(id) {
    const index = this.toasts.findIndex(t => t.id === id);
    if (index === -1) return;

    const { toast, timeout } = this.toasts[index];
    clearTimeout(timeout);
    
    toast.classList.replace('animate-slide-in-right', 'animate-slide-out-right');
    
    setTimeout(() => {
      toast.remove();
      this.toasts.splice(index, 1);
    }, 400); // Match CSS transition
  }

  success(msg) { return this.show(msg, 'success'); }
  error(msg) { return this.show(msg, 'error'); }
  warning(msg) { return this.show(msg, 'warning'); }
  info(msg) { return this.show(msg, 'info'); }
}

export const toast = new ToastManager();
export const showToast = (msg, type) => toast.show(msg, type); 
window.showToast = showToast; // Global helper
