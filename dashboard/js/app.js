/* ============================================
   CLOUD GRID — MAIN APPLICATION (AWS Console)
   With Authentication Gating and Sticky Navigation
   ============================================ */
import { renderOverview } from './pages/overview.js';
import { renderInstances } from './pages/instances.js';
import { renderThreats } from './pages/threats.js';
import { renderRemediation } from './pages/remediation.js';
import { renderScan } from './pages/scan.js';
import { renderSettings } from './pages/settings.js';
import { renderLogin } from './pages/login.js';
import { renderSignup } from './pages/signup.js';
import { renderCredentials } from './pages/credentials.js';
import { isLoggedIn, getUser, logout } from './auth.js';

// ---- Theme Management ----
function initTheme() {
  const savedTheme = localStorage.getItem('theme') || 'dark';
  document.documentElement.setAttribute('data-theme', savedTheme);
}

window.toggleTheme = function() {
  const current = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', current);
  localStorage.setItem('theme', current);
  const btn = document.getElementById('theme-toggle-btn');
  if (btn) btn.innerHTML = current === 'light' ? '🌙' : '☀️';
};

initTheme();

// ---- Auth Pages (no shell) ----
const authPages = {
  login: { title: 'Sign In', render: renderLogin },
  signup: { title: 'Create Account', render: renderSignup },
};

// ---- Dashboard Pages (with shell) ----
const pages = {
  overview: { title: 'Dashboard', icon: '📊', render: renderOverview },
  instances: { title: 'Instances', icon: '🖥️', render: renderInstances },
  threats: { title: 'Threats', icon: '🛡️', render: renderThreats },
  remediation: { title: 'Remediation', icon: '🔧', render: renderRemediation },
  scan: { title: 'Manual Scan', icon: '⚡', render: renderScan },
  settings: { title: 'Settings', icon: '⚙️', render: renderSettings },
  credentials: { title: 'Credentials', icon: '🔑', render: renderCredentials },
};

let currentPage = 'overview';
let isShellRendered = false;

// ---- Router ----
function navigateTo(page) {
  if (!pages[page] && !authPages[page]) return;
  
  // If navigating between dashboard pages, don't re-render the whole app
  const wasDashboard = pages[currentPage] !== undefined;
  const isDashboard = pages[page] !== undefined;
  
  currentPage = page;
  window.location.hash = page;

  if (wasDashboard && isDashboard && isShellRendered) {
    // Just update the content and sidebar
    updateSidebar();
    updatePageContent();
  } else {
    // Full re-render (e.g. login to dashboard)
    renderApp();
  }
}

window.navigateTo = navigateTo;

function getPageFromHash() {
  const hash = window.location.hash.replace('#', '');
  if (authPages[hash]) return hash;
  if (pages[hash]) return hash;
  return 'overview';
}

// ---- Time ----
function getCurrentTime() {
  return new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
}

// ---- Render Auth Page (no shell) ----
async function renderAuthPage() {
  const app = document.getElementById('app');
  const page = authPages[currentPage];
  isShellRendered = false;
  
  const content = typeof page.render === 'function' ? page.render() : '';
  app.innerHTML = content;
}

// ---- Render Dashboard Shell ----
async function renderDashboardShell() {
  const app = document.getElementById('app');
  const user = getUser();

  app.innerHTML = `
    <!-- AWS Top Global Header -->
    <div class="aws-header">
      <div class="aws-header-logo" onclick="navigateTo('overview')">
        <div class="aws-header-logo-icon">☁️</div>
        <div class="aws-header-logo-text">Cloud<span>Grid</span></div>
      </div>

      <div class="aws-header-nav">
        <a class="aws-header-link" onclick="navigateTo('overview')">Console Home</a>
        <a class="aws-header-link" onclick="navigateTo('instances')">EC2</a>
        <a class="aws-header-link" onclick="navigateTo('threats')">Security</a>
        <a class="aws-header-link" onclick="navigateTo('scan')">Manual Scan</a>
      </div>

      <div class="aws-header-right">
        <button id="theme-toggle-btn" class="theme-toggle-btn" onclick="toggleTheme()" title="Toggle Light/Dark Theme">
          ${document.documentElement.getAttribute('data-theme') === 'light' ? '🌙' : '☀️'}
        </button>
        <div class="aws-header-region">
          🌐 ap-south-1
        </div>
        <div class="aws-header-user" id="header-user">
          <span class="header-user-name">👤 ${user?.name || 'User'}</span>
          <div class="header-user-dropdown">
            <div class="header-user-info">
              <div class="header-user-email">${user?.email || ''}</div>
            </div>
            <div class="header-user-divider"></div>
            <a class="header-user-action" onclick="navigateTo('credentials')">🔑 AWS Credentials</a>
            <a class="header-user-action" onclick="navigateTo('settings')">⚙️ Settings</a>
            <div class="header-user-divider"></div>
            <a class="header-user-action header-user-logout" onclick="handleLogout()">🚪 Sign Out</a>
          </div>
        </div>
        <div class="aws-header-account" id="header-time">
          ${getCurrentTime()}
        </div>
      </div>
    </div>

    <!-- Service Sub-header -->
    <div class="aws-subheader" id="aws-subheader">
      <div class="aws-subheader-service">Cloud Grid</div>
      <div class="aws-subheader-tabs" id="subheader-tabs">
        ${renderSubheaderTabs()}
      </div>
    </div>

    <!-- Body: Sidebar + Content -->
    <div class="app-body">
      <aside class="sidebar" id="sidebar">
        <nav class="sidebar-nav" id="sidebar-nav">
          ${renderSidebarLinks()}
        </nav>

        <div class="sidebar-footer">
          <div class="sidebar-status">
            <div class="status-dot online"></div>
            <span>Connected to AWS</span>
          </div>
        </div>
      </aside>

      <div class="main-content">
        <main class="content-area" id="page-content">
          <div class="page-container">
            <div class="loading-state">
              <div class="spinner"></div>
              <p>Initializing...</p>
            </div>
          </div>
        </main>
      </div>
    </div>
  `;

  isShellRendered = true;
  startClock();
  if (!autoRefreshInterval) startAutoRefresh();
}

function renderSubheaderTabs() {
  return Object.entries(pages)
    .filter(([key]) => key !== 'credentials')
    .map(([key, p]) => `
      <div class="aws-subheader-tab ${currentPage === key ? 'active' : ''}" onclick="navigateTo('${key}')">
        ${p.title}
      </div>
    `).join('');
}

function renderSidebarLinks() {
  return `
    <div class="sidebar-section-label">Monitoring</div>
    ${renderSidebarLink('overview')}
    ${renderSidebarLink('instances')}
    ${renderSidebarLink('threats')}

    <div class="sidebar-section-label" style="margin-top: var(--space-3);">Actions</div>
    ${renderSidebarLink('remediation')}
    ${renderSidebarLink('scan')}

    <div class="sidebar-section-label" style="margin-top: var(--space-3);">System</div>
    ${renderSidebarLink('settings')}
    ${renderSidebarLink('credentials')}
  `;
}

function renderSidebarLink(pageKey) {
  const page = pages[pageKey];
  const isActive = currentPage === pageKey;

  return `
    <div class="sidebar-link ${isActive ? 'active' : ''}" onclick="navigateTo('${pageKey}')">
      <span class="sidebar-link-icon">${page.icon}</span>
      <span>${page.title}</span>
    </div>
  `;
}

function updateSidebar() {
  const nav = document.getElementById('sidebar-nav');
  const tabs = document.getElementById('subheader-tabs');
  if (nav) nav.innerHTML = renderSidebarLinks();
  if (tabs) tabs.innerHTML = renderSubheaderTabs();
}

async function updatePageContent() {
  const page = pages[currentPage];
  const contentArea = document.getElementById('page-content');
  if (!contentArea) return;

  document.title = `${page.title} | CloudGrid Console`;

  // Show a skeleton loader immediately for instant feedback
  contentArea.innerHTML = `
    <div class="page-container animate-fade-in">
      <div class="skeleton-header" style="height: 40px; width: 300px; background: var(--bg-secondary); border-radius: 4px; margin-bottom: 20px;"></div>
      <div class="grid-4" style="margin-bottom: 30px;">
        <div class="skeleton-card" style="height: 120px; background: var(--bg-secondary); border-radius: 8px; opacity: 0.6;"></div>
        <div class="skeleton-card" style="height: 120px; background: var(--bg-secondary); border-radius: 8px; opacity: 0.5;"></div>
        <div class="skeleton-card" style="height: 120px; background: var(--bg-secondary); border-radius: 8px; opacity: 0.4;"></div>
        <div class="skeleton-card" style="height: 120px; background: var(--bg-secondary); border-radius: 8px; opacity: 0.3;"></div>
      </div>
      <div class="skeleton-panel" style="height: 300px; background: var(--bg-secondary); border-radius: 8px; opacity: 0.4;"></div>
    </div>
  `;

  try {
    const html = await page.render();
    // Only update if the user hasn't switched to another page in the meantime
    if (pages[currentPage] === page) {
      contentArea.innerHTML = html;
    }
  } catch (err) {
    console.error('Render error:', err);
    contentArea.innerHTML = `<div class="page-container"><div class="error-box">⚠️ Error loading page: ${err.message}</div></div>`;
  }
}

// ---- Main Render ----
async function renderApp() {
  currentPage = getPageFromHash();

  if (!isLoggedIn()) {
    if (!authPages[currentPage]) {
      currentPage = 'login';
      window.location.hash = 'login';
    }
    return renderAuthPage();
  }

  if (authPages[currentPage]) {
    currentPage = 'overview';
    window.location.hash = 'overview';
  }

  if (!isShellRendered) {
    await renderDashboardShell();
  }
  
  await updatePageContent();
}

// ---- Auth Handlers ----
window.handleLogout = function() {
  logout();
  isShellRendered = false;
  clearInterval(autoRefreshInterval);
  autoRefreshInterval = null;
  navigateTo('login');
};

// ---- Clock & Auto-Refresh ----
let clockInterval;
let autoRefreshInterval;
let _refreshCycle = 0;

function startClock() {
  clearInterval(clockInterval);
  clockInterval = setInterval(() => {
    const timeEl = document.getElementById('header-time');
    if (timeEl) timeEl.textContent = getCurrentTime();
  }, 1000);
}

function startAutoRefresh() {
  if (autoRefreshInterval) clearInterval(autoRefreshInterval);
  
  autoRefreshInterval = setInterval(async () => {
    if (!isLoggedIn() || !isShellRendered) return;
    
    // Don't refresh if user is on scan page (to avoid resetting terminals)
    if (currentPage === 'scan') return;
    
    // Refresh overview every 30s, others every 2m
    _refreshCycle++;
    if (currentPage !== 'overview' && _refreshCycle % 4 !== 0) return;
    
    console.log(`[AutoRefresh] Updating ${currentPage}...`);
    await updatePageContent();
  }, 30000);
}

// ---- Initialization ----
window.addEventListener('hashchange', () => {
  const newPage = getPageFromHash();
  if (newPage !== currentPage) {
    navigateTo(newPage);
  }
});

document.addEventListener('DOMContentLoaded', renderApp);
