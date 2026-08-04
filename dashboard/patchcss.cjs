const fs = require('fs');
const path = require('path');

let css = fs.readFileSync('styles/components.css', 'utf8');

// --- APPEND new Stitch-aligned overrides at end of file ---
const additions = `
/* =============================================
   STITCH CLOUDGRID OVERRIDES — Mission Control
   ============================================= */

/* Font override: ensure Space Grotesk everywhere */
.aws-header,
.sidebar,
.sidebar-link,
.sidebar-section-label,
.aws-subheader,
.aws-subheader-tab,
.card,
.metric-card,
.stat-card,
.badge,
.btn,
button {
  font-family: var(--font-sans);
}

/* Metric numbers: JetBrains Mono */
.metric-value,
.stat-value,
.metric-number,
.kpi-value,
.metric-xl,
.font-mono { font-family: var(--font-mono); }

/* ---- Header: Cyber Teal bottom glow ---- */
.aws-header {
  border-bottom: 1px solid var(--border-divider) !important;
  box-shadow: 0 1px 0 rgba(0,229,204,0.1), 0 4px 20px rgba(0,0,0,0.4) !important;
}

/* ---- Logo gradient icon ---- */
.aws-header-logo-icon {
  background: linear-gradient(135deg, var(--primary) 0%, #71FFE8 100%) !important;
  box-shadow: 0 0 12px rgba(0,229,204,0.3);
}

/* ---- Sidebar: power bar on active ---- */
.sidebar-link {
  border-radius: var(--radius-sm) !important;
  margin: 2px 10px !important;
  transition: all 120ms ease !important;
  position: relative;
}

.sidebar-link.active {
  color: var(--primary) !important;
  background: rgba(0,229,204,0.08) !important;
  font-weight: 600 !important;
}

.sidebar-link.active::before {
  content: '';
  position: absolute;
  left: -10px;
  top: 20%;
  height: 60%;
  width: 2px;
  background: var(--primary);
  border-radius: 0 2px 2px 0;
  box-shadow: 0 0 8px rgba(0,229,204,0.5);
}

.sidebar-link:hover {
  background: rgba(0,229,204,0.05) !important;
  color: var(--text-primary) !important;
}

.sidebar-link.active .sidebar-link-icon {
  filter: drop-shadow(0 0 5px rgba(0,229,204,0.5));
}

/* ---- Sidebar footer status ---- */
.status-dot.online {
  animation: statusPulse 2s infinite;
}

/* ---- Subheader: teal active tab ---- */
.aws-subheader {
  border-bottom: 1px solid var(--border-divider) !important;
  background: var(--bg-subheader) !important;
}

.aws-subheader-tab.active {
  color: var(--primary) !important;
  border-bottom-color: var(--primary) !important;
  font-weight: 600 !important;
}

.aws-subheader-tab:hover {
  color: var(--primary) !important;
  opacity: 0.85;
}

/* ---- Cards: Stitch surface layering ---- */
.card,
.metric-card,
.stat-card,
.panel {
  background: var(--bg-card) !important;
  border: 1px solid var(--border-subtle) !important;
  border-radius: var(--radius-lg) !important;
  box-shadow: var(--shadow-card) !important;
  transition: all 180ms ease !important;
}

.card:hover,
.metric-card:hover {
  border-color: rgba(0,229,204,0.15) !important;
  box-shadow: var(--shadow-card-hover) !important;
  transform: translateY(-1px);
}

/* ---- Metric values in JetBrains Mono ---- */
.metric-value,
.stat-value,
.kpi-value {
  font-family: var(--font-mono) !important;
  letter-spacing: -0.02em;
}

/* ---- Buttons: primary uses teal ---- */
.btn-primary,
button.btn-primary {
  background: var(--primary) !important;
  color: var(--text-inverse) !important;
  border: none !important;
  font-weight: 600 !important;
  box-shadow: 0 0 0 0 rgba(0,229,204,0) !important;
  transition: all 180ms ease !important;
}

.btn-primary:hover {
  background: #00DFC6 !important;
  box-shadow: 0 4px 16px rgba(0,229,204,0.3) !important;
  transform: translateY(-1px);
}

/* ---- Badges ---- */
.badge-success, .badge-low  { background: var(--low-bg)  !important; color: var(--low)      !important; border: 1px solid var(--low-border)   !important; }
.badge-warning, .badge-med  { background: var(--medium-bg)!important; color: var(--medium)   !important; border: 1px solid var(--medium-border)!important; }
.badge-danger,  .badge-high { background: var(--high-bg) !important; color: var(--high)     !important; border: 1px solid var(--high-border)  !important; }
.badge-critical             { background: var(--critical-bg)!important;color: var(--critical)!important; border: 1px solid var(--critical-border)!important; }
.badge-info                 { background: var(--info-bg)  !important; color: var(--primary)  !important; border: 1px solid rgba(0,229,204,0.2)  !important; }

/* ---- Theme toggle: pill style ---- */
.theme-toggle-btn {
  border-radius: var(--radius-full) !important;
  width: 36px !important;
  height: 36px !important;
  font-size: 1rem !important;
  transition: all var(--transition-bounce) !important;
}

/* ---- Light mode overrides ---- */
[data-theme='light'] .aws-header {
  box-shadow: 0 1px 0 rgba(0,162,144,0.12), 0 2px 8px rgba(0,0,0,0.06) !important;
}
[data-theme='light'] .sidebar-link.active {
  background: rgba(0,162,144,0.08) !important;
  color: #007A6E !important;
}
[data-theme='light'] .sidebar-link.active::before {
  background: #007A6E !important;
  box-shadow: 0 0 6px rgba(0,122,110,0.4) !important;
}
[data-theme='light'] .aws-subheader-tab.active {
  color: #007A6E !important;
  border-bottom-color: #007A6E !important;
}
[data-theme='light'] .btn-primary {
  background: #007A6E !important;
  color: #fff !important;
}
[data-theme='light'] .text-gradient {
  background: linear-gradient(135deg, #007A6E 0%, #00A290 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

/* ---- Account / Region switcher: teal active ---- */
.account-item.active,
.region-item.active {
  color: var(--primary) !important;
  font-weight: 600 !important;
}

.account-item-check,
.region-item-check {
  color: var(--primary) !important;
}

/* ---- Tables ---- */
.table th {
  font-family: var(--font-sans);
  font-size: var(--text-xs);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-muted);
}

/* ---- Loading spinner teal ---- */
.spinner {
  border-color: var(--border-divider) !important;
  border-top-color: var(--primary) !important;
}

/* ---- Toast teal accent ---- */
.toast-success {
  border-left-color: var(--primary) !important;
}

/* ---- Page header title: tight tracking ---- */
.page-title {
  letter-spacing: -0.02em !important;
  font-weight: 700 !important;
}
`;

// Append only if not already applied
if (!css.includes('STITCH CLOUDGRID OVERRIDES')) {
  css += additions;
  fs.writeFileSync('styles/components.css', css);
  console.log('SUCCESS: All Stitch overrides appended to components.css');
} else {
  console.log('SKIP: Overrides already present');
}
