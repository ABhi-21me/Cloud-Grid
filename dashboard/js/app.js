/* ============================================
   CLOUD GRID — MAIN APPLICATION (AWS Console)
   With Authentication Gating and Sticky Navigation
   ============================================ */
import { renderOverview } from "./pages/overview.js";
import { renderInstances } from "./pages/instances.js";
import { renderS3 } from "./pages/s3.js";
import { renderThreats } from "./pages/threats.js";
import { renderRemediation } from "./pages/remediation.js";
import { renderScan } from "./pages/scan.js";
import { renderLogin, removeLoginTheme } from "./pages/login.js";
import { renderSignup, removeSignupTheme } from "./pages/signup.js";
import { renderCredentials } from "./pages/credentials.js";
import { renderGuide } from "./pages/guide.js";
import { toggleNotificationsPanel, initBellBadge } from "./components/notificationPanel.js";
import { 
  isLoggedIn, 
  getUser, 
  logout, 
  getActiveCredentialId, 
  setActiveCredentialId, 
  getActiveRegion, 
  setActiveRegion,
  getActiveCredentialLabel,
  setActiveCredentialLabel
} from "./auth.js";
import { fetchCredentials, fetchAvailableRegions, clearApiCache } from "./data.js";
import { getRegionLabel } from "./utils/regions.js";

// ---- Theme: Always Light ----
document.documentElement.setAttribute("data-theme", "light");
localStorage.setItem("theme", "light");

// ---- Auth Pages (no shell) ----
const authPages = {
  login: { title: "Sign In", render: renderLogin },
  signup: { title: "Create Account", render: renderSignup },
  guide: { title: "Setup Guide", render: renderGuide },
};

// ---- Dashboard Pages (with shell) ----
const pages = {
  overview: { title: "Dashboard", icon: "dashboard", render: renderOverview },
  instances: { title: "EC2", icon: "dns", render: renderInstances },
  s3: { title: "S3", icon: "storage", render: renderS3 },
  threats: { title: "Threats", icon: "security", render: renderThreats },
  remediation: {
    title: "Remediation",
    icon: "healing",
    render: renderRemediation,
  },
  scan: { title: "Manual Scan", icon: "radar", render: renderScan },
  credentials: {
    title: "Credentials",
    icon: "vpn_key",
    render: renderCredentials,
  },
  guide: {
    title: "Setup Guide",
    icon: "help",
    render: renderGuide,
  },
};

let currentPage = "overview";
let isShellRendered = false;

// ---- Router ----
window.navigationParams = null;
function navigateTo(page, params = null) {
  if (!pages[page] && !authPages[page]) return;

  // Store params globally for the target page to pick up
  window.navigationParams = params;

  // If navigating between dashboard pages, don't re-render the whole app
  const wasDashboard = pages[currentPage] !== undefined;
  const isDashboard = pages[page] !== undefined;

  currentPage = page;
  window.location.hash = page;

  if (wasDashboard && isDashboard && isShellRendered) {
    // Just update the content and sidebar
    updateSidebar();
    updatePageContent();
    initHeaderSelectors(); // Refresh account/region lists
  } else {
    // Full re-render (e.g. login to dashboard)
    renderApp();
  }
}

window.navigateTo = navigateTo;

function getPageFromHash() {
  const hash = window.location.hash.replace("#", "");
  if (authPages[hash]) return hash;
  if (pages[hash]) return hash;
  return "overview";
}

// ---- Time ----
function getCurrentTime() {
  return new Date().toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
}

// ---- Render Auth Page (no shell) ----
async function renderAuthPage() {
  removeLoginTheme();
  removeSignupTheme();
  const app = document.getElementById("app");
  const page = authPages[currentPage];
  isShellRendered = false;

  const content = typeof page.render === "function" ? page.render() : "";
  app.innerHTML = content;
}

// ---- Render Dashboard Shell ----
async function renderDashboardShell() {
  // Clean up auth page body overrides when entering dashboard
  removeLoginTheme();
  removeSignupTheme();
  const app = document.getElementById("app");
  const user = getUser();
  const initials = (user?.name || "A").charAt(0).toUpperCase();

  app.innerHTML = `
    <!-- Sidebar Navigation -->
    <aside style="position:fixed;left:0;top:0;height:100vh;width:240px;background:#0f1117;display:flex;flex-direction:column;z-index:50;border-right:1px solid rgba(255,255,255,0.06);">

      <!-- Brand -->
      <div style="padding:20px 20px 16px;border-bottom:1px solid rgba(255,255,255,0.07);flex-shrink:0;cursor:pointer;" onclick="navigateTo('overview')">
        <div style="display:flex;align-items:center;gap:10px;">
          <img src="/logo-dark.png" alt="Cloud Grid Logo" style="width:32px;height:32px;object-fit:contain;" />
          <div>
            <div style="font-size:14px;font-weight:800;color:#fff;letter-spacing:-0.3px;line-height:1;">Cloud Grid</div>
            <div style="font-size:9px;font-weight:700;color:#FF9900;letter-spacing:0.12em;text-transform:uppercase;margin-top:2px;">Security Platform</div>
          </div>
        </div>
      </div>

      <!-- Navigation -->
      <nav style="flex:1;padding:12px 0;overflow-y:auto;" id="sidebar-nav">
        <div style="padding:8px 16px 4px;font-size:9px;font-weight:700;color:rgba(255,255,255,0.28);letter-spacing:0.12em;text-transform:uppercase;">MONITORING</div>
        ${renderSidebarLinks()}
      </nav>

      <!-- Bottom Section -->
      <div style="border-top:1px solid rgba(255,255,255,0.07);padding:8px 0;">
        <div style="padding:4px 8px 4px 16px;font-size:9px;font-weight:700;color:rgba(255,255,255,0.28);letter-spacing:0.12em;text-transform:uppercase;">ACCOUNT</div>
        ${renderSidebarLink("credentials", "key", "AWS Credentials")}
        ${renderSidebarLink("guide", "help", "AWS Setup Guide")}
        <a style="display:flex;align-items:center;padding:9px 16px;gap:10px;font-size:12px;font-weight:500;color:rgba(255,255,255,0.45);cursor:pointer;transition:all 0.1s;border-left:3px solid transparent;" onclick="handleLogout()" onmouseover="this.style.color='#fff';this.style.background='rgba(255,255,255,0.06)'" onmouseout="this.style.color='rgba(255,255,255,0.45)';this.style.background='transparent'">
          <span class="material-symbols-outlined" style="font-size:16px;" data-icon="logout">logout</span>
          <span>Sign Out</span>
        </a>
        <div style="padding:10px 16px 6px;border-top:1px solid rgba(255,255,255,0.05);margin-top:4px;">
          <div style="font-size:9px;color:rgba(255,255,255,0.2);font-family:'JetBrains Mono',monospace;">v3.0.1 · stable</div>
        </div>
      </div>
    </aside>

    <!-- Main Content Area -->
    <main style="margin-left:240px;height:100vh;display:flex;flex-direction:column;">

      <!-- Top Navigation Bar (Premium Glassmorphism Style) -->
      <header style="display:flex;justify-content:space-between;align-items:center;height:52px;padding:0 24px;width:100%;background:rgba(255,255,255,0.8);backdrop-blur:10px;border-bottom:1px solid rgba(0,0,0,0.08);position:sticky;top:0;z-index:40;">
        <div style="display:flex;align-items:center;gap:8px;" id="header-selectors">
          <!-- Initial state using local storage to prevent flicker -->
          <div style="display:flex;align-items:center;gap:6px;">
            <div style="display:flex;align-items:center;height:32px;padding:0 10px;background:rgba(0,0,0,0.04);border:1px solid rgba(0,0,0,0.08);min-width:130px;gap:6px;border-radius:4px;">
              <span style="width:6px;height:6px;border-radius:50%;background:#4caf50;"></span>
              <span style="font-size:11px;font-weight:700;color:#000;text-transform:uppercase;letter-spacing:0.06em;">${getActiveCredentialLabel()}</span>
              <span class="material-symbols-outlined" style="font-size:14px;color:rgba(0,0,0,0.4);margin-left:auto;" data-icon="expand_more">expand_more</span>
            </div>
            <div style="display:flex;align-items:center;height:32px;padding:0 10px;background:rgba(0,0,0,0.04);border:1px solid rgba(0,0,0,0.08);min-width:auto;gap:6px;border-radius:4px;">
              <span class="material-symbols-outlined" style="font-size:14px;color:rgba(0,0,0,0.4);" data-icon="public">public</span>
              <span style="font-size:11px;font-weight:700;color:#000;text-transform:uppercase;letter-spacing:0.06em;white-space:nowrap;">${getActiveRegion() || "us-east-1"}</span>
            </div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:4px;">
          <button id="bell-btn" style="width:34px;height:34px;display:flex;align-items:center;justify-content:center;background:transparent;border:none;border-radius:4px;cursor:pointer;color:rgba(0,0,0,0.6);position:relative;" onclick="window._toggleNotifPanel()" onmouseover="this.style.background='rgba(0,0,0,0.04)'" onmouseout="this.style.background='transparent'">
            <span class="material-symbols-outlined" style="font-size:18px;" data-icon="notifications">notifications</span>
            <span id="notification-badge" style="position:absolute;top:5px;right:5px;min-width:16px;height:16px;background:#FF9900;border-radius:99px;border:2px solid #fff;font-size:9px;font-weight:900;color:#000;display:none;align-items:center;justify-content:center;padding:0 3px;font-family:'JetBrains Mono',monospace;"></span>
          </button>
          <div style="width:1px;height:20px;background:rgba(0,0,0,0.08);margin:0 6px;"></div>
          <div style="display:flex;align-items:center;gap:8px;padding:4px 8px;border-radius:4px;cursor:pointer;" onmouseover="this.style.background='rgba(0,0,0,0.04)'" onmouseout="this.style.background='transparent'">
            <div style="text-align:right;">
              <div style="font-size:11px;font-weight:700;color:#000;line-height:1.2;">${user?.name || "Operator"}</div>
              <div style="font-size:10px;color:rgba(0,0,0,0.5);font-family:'JetBrains Mono',monospace;" id="header-time">${getCurrentTime()}</div>
            </div>
            <div style="width:32px;height:32px;background:#FF9900;color:#000;font-size:12px;font-weight:900;display:flex;align-items:center;justify-content:center;border-radius:50%; shadow: 0 2px 4px rgba(255,153,0,0.3);">${initials}</div>
          </div>
        </div>
      </header>

      <!-- Page Content -->
      <div id="page-content" style="padding:24px;flex:1;background:#f2f3f3;overflow-y:auto;overflow-x:hidden;">
        <div style="display:flex;align-items:center;justify-content:center;height:200px;">
          <div style="text-align:center;">
            <div style="width:24px;height:24px;border:2px solid #FF9900;border-top-color:transparent;border-radius:50%;animation:spin 0.7s linear infinite;margin:0 auto 8px;"></div>
            <p style="font-size:12px;color:#68707c;">Loading...</p>
          </div>
        </div>
      </div>
    </main>
  `;

  isShellRendered = true;
  initHeaderSelectors();
  startClock();
  if (!autoRefreshInterval) startAutoRefresh();

  // Wire notification panel
  window._toggleNotifPanel = toggleNotificationsPanel;
  initBellBadge();
}

async function initHeaderSelectors() {
  const container = document.getElementById("header-selectors");
  if (!container) return;

  try {
    const [credentials, regions] = await Promise.all([
      fetchCredentials(),
      fetchAvailableRegions(),
    ]);

    let activeCredId = getActiveCredentialId();
    let activeRegion = getActiveRegion();

    // Ensure we have a valid selection if credentials exist
    if (credentials.length > 0) {
      let activeCred = credentials.find((c) => String(c.id) === String(activeCredId));
      
      if (!activeCred) {
        const def = credentials.find((c) => c.isDefault) || credentials[0];
        activeCredId = def.id;
        setActiveCredentialId(activeCredId);
        activeCred = def;
      }

      // If region is not set or not in available regions, pick default
      if (!activeRegion || !regions.includes(activeRegion)) {
        activeRegion = activeCred.region || regions[0] || "us-east-1";
        setActiveRegion(activeRegion);
      }
      
      // Update label persistence in case it changed
      if (activeCred) setActiveCredentialLabel(activeCred.label);
    }
    
    const activeCred = credentials.find((c) => String(c.id) === String(activeCredId));

    container.innerHTML = `
      <div class="flex items-center space-x-2">
        <!-- Account Selector -->
        <div class="relative">
          <button id="header-account-btn" class="flex items-center h-9 px-3 bg-black/5 backdrop-blur-sm border border-black/10 hover:border-[#ff9900] hover:bg-black/10 transition-all min-w-auto rounded-lg gap-2 shadow-sm" onclick="event.stopPropagation(); document.getElementById('account-dropdown').classList.toggle('hidden')">
            <span class="w-2 h-2 rounded-full bg-green-500 flex-shrink-0 shadow-[0_0_8px_rgba(74,222,128,0.4)]"></span>
            <span class="text-[12px] font-black text-black uppercase tracking-wider whitespace-nowrap text-left">${activeCred?.label || "Select Account"}</span>
            <span class="material-symbols-outlined text-black/50 text-[14px]" data-icon="expand_more">expand_more</span>
          </button>
          <!-- Transparent Dropdown Menu -->
          <div id="account-dropdown" class="absolute left-0 mt-2 w-72 bg-white/95 backdrop-blur-xl border border-black/10 shadow-2xl hidden z-50 rounded-lg overflow-hidden transition-all duration-200">
            <div class="px-4 py-3 border-b border-black/10 bg-white/40 flex justify-between items-center">
              <span class="text-[10px] font-black text-[#ff9900] uppercase tracking-widest">Switch Identity</span>
              <span class="text-[9px] text-black/60 font-mono font-bold">${credentials.length} Accounts Found</span>
            </div>
            <div class="max-h-80 overflow-y-auto">
              ${credentials.length === 0 ? '<div class="p-4 text-[11px] text-white/40 italic text-center">No AWS endpoints registered</div>' : credentials
              .map(
                (c) => `
              <div class="px-4 py-3 hover:bg-black/5 cursor-pointer flex items-center justify-between border-b border-black/5 last:border-0 transition-colors ${
                String(c.id) === String(activeCredId) ? "bg-[#ff9900]/20" : ""
              }" onclick="event.stopPropagation(); window.switchCredential('${c.id}', '${c.label}', '${c.region || ''}')">
                <div class="flex flex-col gap-0.5">
                  <div class="flex items-center gap-2">
                    <span class="text-[12px] font-black ${String(c.id) === String(activeCredId) ? "text-black" : "text-black/80"} tracking-tight uppercase">${c.label}</span>
                    ${c.isDefault ? '<span class="text-[8px] bg-[#ff9900] text-black px-1 font-black rounded">DEF</span>' : ''}
                  </div>
                  <div class="flex items-center gap-1.5">
                    <span class="material-symbols-outlined text-[11px] text-black/40" data-icon="public">public</span>
                    <span class="text-[10px] text-black/60 font-bold uppercase tracking-wide">${c.region || 'Global'}</span>
                  </div>
                </div>
                ${
                  String(c.id) === String(activeCredId)
                    ? '<div class="w-5 h-5 rounded-full bg-[#ff9900] flex items-center justify-center shadow-lg shadow-orange-500/20"><span class="material-symbols-outlined text-black text-[14px] font-bold" data-icon="check">check</span></div>'
                    : '<div class="w-5 h-5 rounded-full border border-black/10 group-hover:border-[#ff9900]/40"></div>'
                }
              </div>
            `
              )
              .join("")}
            </div>
          </div>
        </div>

        <!-- Region Selector -->
        <div class="relative group">
          <button class="flex items-center h-9 px-3 bg-black/5 backdrop-blur-sm border border-black/10 hover:border-[#ff9900] hover:bg-black/10 transition-all min-w-auto rounded-lg gap-2 shadow-sm" onclick="event.stopPropagation(); document.getElementById('region-dropdown').classList.toggle('hidden')">
            <span class="material-symbols-outlined text-black/50 text-[18px]" data-icon="public">public</span>
            <span class="text-[12px] font-black text-black uppercase tracking-wider whitespace-nowrap text-left flex-1">${getRegionLabel(activeRegion)}</span>
          </button>
          <div id="region-dropdown" class="absolute left-0 mt-2 w-64 bg-white/95 backdrop-blur-xl border border-black/10 shadow-2xl hidden z-50 rounded-lg overflow-hidden transition-all duration-200">
             <div class="px-4 py-3 border-b border-black/10 bg-white/40 text-[10px] font-black text-[#ff9900] uppercase tracking-widest">Active Region</div>
             <div class="max-h-64 overflow-y-auto">
               ${regions
               .map(
                 (r) => `
               <div class="px-3 py-2.5 hover:bg-black/5 cursor-pointer flex items-center justify-between border-b border-black/5 last:border-0 transition-colors ${
                 r === activeRegion ? "bg-[#ff9900]/20" : ""
               }" onclick="event.stopPropagation(); window.switchRegion('${r}')">
                 <span class="text-[12px] font-black ${
                   r === activeRegion ? "text-black" : "text-black/70"
                 } uppercase tracking-tight">${r}</span>
                 ${
                   r === activeRegion
                     ? '<span class="material-symbols-outlined text-[#ff9900] text-[16px] font-bold" data-icon="check">check</span>'
                     : ""
                 }
               </div>
             `
               )
               .join("")}
             </div>
          </div>
        </div>
      </div>
    `;

  } catch (err) {
    console.error("Failed to init header selectors:", err);
    container.innerHTML = '<div class="text-[10px] text-error">Error loading selectors</div>';
  }
}

window.switchCredential = (id, label, region) => {
  setActiveCredentialId(id);
  if (label) setActiveCredentialLabel(label);
  if (region) setActiveRegion(region);
  clearApiCache();
  window.location.reload();
};

window.switchRegion = (region) => {
  setActiveRegion(region);
  clearApiCache();
  window.location.reload();
};

function renderSubheaderTabs() {
  return "";
}

function renderSidebarLinks() {
  return `
    ${renderSidebarLink("overview", "dashboard", "Dashboard")}
    ${renderSidebarLink("instances", "dns", "EC2 Instances")}
    ${renderSidebarLink("s3", "storage", "S3 Storage")}
    ${renderSidebarLink("remediation", "assignment_turned_in", "Remediation Plans")}
    ${renderSidebarLink("threats", "security", "Threats")}
    ${renderSidebarLink("scan", "radar", "Manual Scan")}
  `;
}

function renderSidebarLink(pageKey, iconOverride, titleOverride) {
  const page = pages[pageKey];
  if (!page) return "";
  const isActive = currentPage === pageKey;
  const icon = iconOverride || page.icon;
  const title = titleOverride || page.title;

  const baseStyle = "display:flex;align-items:center;padding:9px 16px;gap:10px;font-size:12px;font-weight:500;cursor:pointer;text-decoration:none;border-left:3px solid transparent;transition:all 0.1s;";

  if (isActive) {
    return `
      <a style="${baseStyle}background:rgba(255,153,0,0.1);color:#FF9900;border-left-color:#FF9900;font-weight:600;" onclick="navigateTo('${pageKey}')">
        <span class="material-symbols-outlined" style="font-size:16px;flex-shrink:0;" data-icon="${icon}">${icon}</span>
        <span>${title}</span>
      </a>
    `;
  } else {
    return `
      <a style="${baseStyle}color:rgba(255,255,255,0.45);" onclick="navigateTo('${pageKey}')" onmouseover="this.style.background='rgba(255,255,255,0.06)';this.style.color='#fff'" onmouseout="this.style.background='transparent';this.style.color='rgba(255,255,255,0.45)'">
        <span class="material-symbols-outlined" style="font-size:16px;flex-shrink:0;" data-icon="${icon}">${icon}</span>
        <span>${title}</span>
      </a>
    `;
  }
}

function updateSidebar() {
  const nav = document.getElementById("sidebar-nav");
  if (nav) nav.innerHTML = renderSidebarLinks();
}

async function updatePageContent() {
  const page = pages[currentPage];
  const contentArea = document.getElementById("page-content");
  if (!contentArea) return;

  document.title = `${page.title} | Cloud Grid`;

  if (currentPage === "guide") {
    contentArea.style.padding = "0";
    contentArea.style.background = "#ffffff";
  } else {
    contentArea.style.padding = "24px";
    contentArea.style.background = "#f2f3f3";
  }

  // Skeleton
  contentArea.innerHTML = `
    <div class="animate-pulse space-y-8">
      <div class="h-8 bg-slate-200 w-1/4"></div>
      <div class="grid grid-cols-4 gap-4">
        <div class="h-32 bg-slate-200"></div>
        <div class="h-32 bg-slate-200"></div>
        <div class="h-32 bg-slate-200"></div>
        <div class="h-32 bg-slate-200"></div>
      </div>
      <div class="h-64 bg-slate-200"></div>
    </div>
  `;

  try {
    const html = await page.render();
    if (pages[currentPage] === page) {
      contentArea.innerHTML = html;
    }
  } catch (err) {
    console.error("Render error:", err);
    contentArea.innerHTML = `<div class="p-4 bg-error-container text-error border border-red-200">⚠️ Error loading page: ${err.message}</div>`;
  }
}

// ---- Main Render ----
async function renderApp() {
  currentPage = getPageFromHash();

  if (!isLoggedIn()) {
    if (currentPage === "guide") {
      return renderAuthPage();
    }
    if (!authPages[currentPage]) {
      currentPage = "login";
      window.location.hash = "login";
    }
    return renderAuthPage();
  }

  if (currentPage === "login" || currentPage === "signup") {
    currentPage = "overview";
    window.location.hash = "overview";
  }

  if (!isShellRendered) {
    await renderDashboardShell();
  }

  await updatePageContent();
}

// ---- Auth Handlers ----
window.handleLogout = function () {
  logout();
  isShellRendered = false;
  clearInterval(autoRefreshInterval);
  autoRefreshInterval = null;
  navigateTo("login");
};

// ---- Clock & Auto-Refresh ----
let clockInterval;
let autoRefreshInterval;
let _refreshCycle = 0;

function startClock() {
  clearInterval(clockInterval);
  clockInterval = setInterval(() => {
    const timeEl = document.getElementById("header-time");
    if (timeEl) timeEl.textContent = getCurrentTime();
  }, 1000);
}

function startAutoRefresh() {
  if (autoRefreshInterval) clearInterval(autoRefreshInterval);

  autoRefreshInterval = setInterval(async () => {
    if (!isLoggedIn() || !isShellRendered) return;

    // Don't refresh if user is on scan page (to avoid resetting terminals)
    if (currentPage === "scan") return;

    // Refresh overview every 30s, others every 2m
    _refreshCycle++;
    if (currentPage !== "overview" && _refreshCycle % 4 !== 0) return;

    console.log(`[AutoRefresh] Updating ${currentPage}...`);
    await updatePageContent();
  }, 30000);
}

// ---- Initialization ----
window.addEventListener("hashchange", () => {
  const newPage = getPageFromHash();
  if (newPage !== currentPage) {
    navigateTo(newPage);
  }
});

document.addEventListener("DOMContentLoaded", renderApp);
// force cache bust
