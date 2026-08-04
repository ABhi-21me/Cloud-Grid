/* ============================================
   CLOUD GRID — LOGIN PAGE
   Light Theme 50/50 Split Design
   Background: #f8f8f8 with subtle scrolling grid,
   fixed blur orbs, thin scanline, and equal 50/50 split layout.
   ============================================ */
import { setToken, setUser } from '../auth.js';
import { API_BASE } from '../config.js';

// ── Inject / remove the light-theme body override ─────────────────
function applyLoginTheme() {
  if (document.getElementById('cg-login-theme')) return;
  const style = document.createElement('style');
  style.id = 'cg-login-theme';
  style.textContent = `
    body, #app {
      background-color: #f8f8f8 !important;
      background-image:
        linear-gradient(rgba(245,158,11,0.08) 1px, transparent 1px),
        linear-gradient(90deg, rgba(245,158,11,0.08) 1px, transparent 1px) !important;
      background-size: 44px 44px !important;
      background-attachment: fixed !important;
      background-position: 0 0 !important;
      animation: gridScroll 20s linear infinite !important;
      color: #1a1a1a !important;
    }
    @keyframes gridScroll {
      from { background-position: 0 0; }
      to   { background-position: 0 44px; }
    }

    .cg-login-scan {
      position: fixed; left: 0; width: 100vw; height: 1px;
      background: linear-gradient(90deg, transparent 0%, rgba(245,158,11,0.20) 50%, transparent 100%);
      animation: cgScan 8s ease-in-out infinite;
      z-index: 2; pointer-events: none;
    }
    @keyframes cgScan {
      0%   { top: -2px; opacity: 0; }
      10%  { opacity: 1; }
      90%  { opacity: 1; }
      100% { top: 100vh; opacity: 0; }
    }

    #login-email::placeholder,
    #login-password::placeholder { color: #aaaaaa !important; }
  `;
  document.head.appendChild(style);
}

export function removeLoginTheme() {
  const el = document.getElementById('cg-login-theme');
  if (el) el.remove();
}

export function renderLogin() {
  applyLoginTheme();
  setTimeout(() => { initThreatTicker(); }, 80);

  return `
    <!-- Orb 1 — top-left (450px x 450px, opacity 0.10, blur 140px) -->
    <div style="
      position: fixed; top: -100px; left: -100px;
      width: 450px; height: 450px;
      background: rgba(245,158,11,0.10);
      border-radius: 50%; filter: blur(140px);
      z-index: 1; pointer-events: none;
    "></div>

    <!-- Orb 2 — bottom-right (380px x 380px, opacity 0.08, blur 120px) -->
    <div style="
      position: fixed; bottom: -100px; right: -100px;
      width: 380px; height: 380px;
      background: rgba(245,158,11,0.08);
      border-radius: 50%; filter: blur(120px);
      z-index: 1; pointer-events: none;
    "></div>

    <!-- Scan line -->
    <div class="cg-login-scan"></div>

    <!-- ══ 50/50 SPLIT GRID CONTAINER ══════════════════════════════ -->
    <div style="
      position: relative; z-index: 3;
      display: grid; grid-template-columns: 1fr 1fr;
      min-height: 100vh; width: 100%;
      max-width: 1100px; margin: 0 auto;
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
    ">

      <!-- ═══ LEFT — Branding ═══════════════════════════════ -->
      <div style="
        display: flex; flex-direction: column;
        justify-content: center; padding: 60px 48px;
      ">
        <!-- Logo row -->
        <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 50px;">
          <img src="/logo-dark.png" alt="CloudGrid Logo" style="width: 42px; height: 42px; object-fit: contain;" />
          <span style="color: #1a1a1a; font-weight: 700; font-size: 20px; letter-spacing: -0.02em;">CloudGrid</span>
        </div>

        <!-- Headline -->
        <h1 style="
          font-size: 44px; font-weight: 800;
          line-height: 1.1; letter-spacing: -0.03em;
          margin: 0 0 20px 0;
        ">
          <span style="color: #1a1a1a; display: block;">Your cloud,</span>
          <span style="color: #f59e0b; display: block;">self-healing.</span>
        </h1>

        <!-- Description -->
        <p style="
          color: #555555; font-size: 15px;
          line-height: 1.75; max-width: 380px;
          margin: 0 0 48px 0;
        ">
          AI-driven threat detection and automated<br>
          remediation — powered by Amazon Bedrock<br>
          and AWS Systems Manager.
        </p>

        <!-- Threat Ticker Box -->
        <div style="
          background: #ffffff;
          border: 1px solid rgba(245,158,11,0.25);
          border-radius: 12px; padding: 20px 22px;
          box-shadow: 0 4px 20px rgba(0,0,0,0.05);
          max-width: 380px;
        ">
          <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 14px;">
            <span style="
              width: 8px; height: 8px; border-radius: 50%;
              background: #f59e0b;
              box-shadow: 0 0 8px rgba(245,158,11,0.6);
              flex-shrink: 0;
            "></span>
            <span style="
              font-family: 'JetBrains Mono', 'Fira Code', monospace;
              font-size: 11px; font-weight: 700;
              color: #f59e0b;
              text-transform: uppercase; letter-spacing: 0.12em;
            ">LIVE THREAT FEED</span>
          </div>
          <div id="threat-lines" style="display: flex; flex-direction: column; gap: 10px; transition: opacity 0.3s ease;">
            <div style="display: flex; align-items: center; gap: 9px;">
              <span style="width: 7px; height: 7px; border-radius: 50%; background: #ef4444; flex-shrink: 0;"></span>
              <span style="font-family: 'JetBrains Mono', 'Fira Code', monospace; font-size: 11px; color: #444444;">CRITICAL · SSH Brute Force · i-0ab4f3...</span>
            </div>
            <div style="display: flex; align-items: center; gap: 9px;">
              <span style="width: 7px; height: 7px; border-radius: 50%; background: #f59e0b; flex-shrink: 0;"></span>
              <span style="font-family: 'JetBrains Mono', 'Fira Code', monospace; font-size: 11px; color: #444444;">HIGH · IAM Key Anomaly · us-east-1</span>
            </div>
            <div style="display: flex; align-items: center; gap: 9px;">
              <span style="width: 7px; height: 7px; border-radius: 50%; background: #22c55e; flex-shrink: 0;"></span>
              <span style="font-family: 'JetBrains Mono', 'Fira Code', monospace; font-size: 11px; color: #444444;">RESOLVED · Port 3333 blocked · 2s</span>
            </div>
          </div>
        </div>
      </div>
      <!-- ═══ END LEFT ═══ -->

      <!-- ═══ RIGHT — Login Card ════════════════════════════ -->
      <div style="
        display: flex; align-items: center; justify-content: center;
        padding: 40px 48px;
      ">
        <div style="
          width: 100%; max-width: 420px;
          background: #ffffff;
          border: 1px solid rgba(245,158,11,0.30);
          border-radius: 20px;
          padding: 40px 36px;
          box-shadow: 0 8px 40px rgba(0,0,0,0.10);
        ">

          <!-- Card Cloud Icon Badge -->
          <div style="display: flex; flex-direction: column; align-items: center; margin-bottom: 22px;">
            <img src="/logo-dark.png" alt="CloudGrid Badge" style="width: 56px; height: 56px; object-fit: contain; margin-bottom: 16px;" />
            <h2 style="
              margin: 0 0 6px 0;
              font-size: 26px; font-weight: 800;
              color: #1a1a1a; letter-spacing: -0.025em;
            ">Sign in</h2>
            <p style="margin: 0; font-size: 13px; color: #888888; font-weight: 400;">
              Access your AI-driven security dashboard
            </p>
          </div>

          <!-- Status Pill -->
          <div style="
            display: flex; align-items: center; justify-content: center; gap: 7px;
            background: rgba(34,197,94,0.10);
            border: 1px solid rgba(34,197,94,0.25);
            border-radius: 100px; padding: 7px 16px;
            margin-bottom: 26px;
          ">
            <span style="
              width: 7px; height: 7px; border-radius: 50%;
              background: #22c55e; flex-shrink: 0;
              box-shadow: 0 0 6px rgba(34,197,94,0.6);
              animation: cgPulse 2s ease-in-out infinite;
            "></span>
            <span style="font-size: 12px; font-weight: 600; color: #16a34a;">
              All systems operational · AWS connected
            </span>
          </div>

          <!-- Error Box -->
          <div id="auth-error" style="
            display: none; margin-bottom: 16px;
            padding: 12px 14px;
            background: #fef2f2;
            border: 1px solid #fecaca;
            border-radius: 10px;
            color: #dc2626; font-size: 13px;
            font-weight: 500; line-height: 1.5;
          "></div>

          <!-- Form -->
          <form id="login-form" onsubmit="handleLogin(event)">

            <!-- Email Address -->
            <div style="margin-bottom: 16px;">
              <label for="login-email" style="
                display: block;
                font-size: 11px; font-weight: 700;
                color: #555555;
                text-transform: uppercase; letter-spacing: 0.09em;
                margin-bottom: 8px;
              ">Email address</label>
              <input
                type="email" id="login-email"
                placeholder="you@example.com"
                required autocomplete="email"
                style="
                  width: 100%; box-sizing: border-box;
                  padding: 13px 15px;
                  background: #f9f9f9;
                  border: 1px solid #e0e0e0;
                  border-radius: 10px;
                  color: #1a1a1a;
                  font-size: 14px; font-family: inherit;
                  outline: none;
                  transition: border-color 0.2s, box-shadow 0.2s;
                "
                onfocus="this.style.borderColor='#f59e0b';this.style.boxShadow='0 0 0 3px rgba(245,158,11,0.15)'"
                onblur="this.style.borderColor='#e0e0e0';this.style.boxShadow='none'"
              />
            </div>

            <!-- Password -->
            <div style="margin-bottom: 24px;">
              <label for="login-password" style="
                display: block;
                font-size: 11px; font-weight: 700;
                color: #555555;
                text-transform: uppercase; letter-spacing: 0.09em;
                margin-bottom: 8px;
              ">Password</label>
              <input
                type="password" id="login-password"
                placeholder="Enter your password"
                required autocomplete="current-password"
                minlength="6"
                style="
                  width: 100%; box-sizing: border-box;
                  padding: 13px 15px;
                  background: #f9f9f9;
                  border: 1px solid #e0e0e0;
                  border-radius: 10px;
                  color: #1a1a1a;
                  font-size: 14px; font-family: inherit;
                  outline: none;
                  transition: border-color 0.2s, box-shadow 0.2s;
                "
                onfocus="this.style.borderColor='#f59e0b';this.style.boxShadow='0 0 0 3px rgba(245,158,11,0.15)'"
                onblur="this.style.borderColor='#e0e0e0';this.style.boxShadow='none'"
              />
            </div>

            <!-- Submit Button -->
            <button
              type="submit" id="login-btn"
              style="
                width: 100%; padding: 14px;
                background: #f59e0b;
                border: none; border-radius: 10px;
                color: #ffffff;
                font-size: 14px; font-weight: 700;
                font-family: inherit; cursor: pointer;
                box-shadow: 0 4px 14px rgba(245,158,11,0.30);
                transition: background 0.2s, box-shadow 0.2s, transform 0.1s;
                display: flex; align-items: center; justify-content: center; gap: 8px;
              "
              onmouseover="this.style.background='#d97706';this.style.boxShadow='0 6px 20px rgba(245,158,11,0.40)'"
              onmouseout="this.style.background='#f59e0b';this.style.boxShadow='0 4px 14px rgba(245,158,11,0.30)'"
              onmousedown="this.style.transform='scale(0.98)'"
              onmouseup="this.style.transform='scale(1)'"
            >
              <span class="auth-btn-text">Sign in to Cloud Grid</span>
              <span class="auth-btn-loader" style="display:none; align-items:center; gap:6px;">
                <svg style="animation: cgSpin 1s linear infinite; width: 16px; height: 16px;"
                     xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle style="opacity:0.25" cx="12" cy="12" r="10"
                          stroke="currentColor" stroke-width="4"></circle>
                  <path style="opacity:0.75" fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
                </svg>
                Signing in...
              </span>
            </button>
          </form>

          <!-- Signup Link -->
          <p style="text-align: center; margin: 20px 0 0; font-size: 13px; color: #888888;">
            Don't have an account?
            <a href="#" onclick="navigateTo('signup'); return false;" style="
              color: #f59e0b; font-weight: 600;
              text-decoration: none; margin-left: 4px;
            "
            onmouseover="this.style.textDecoration='underline'"
            onmouseout="this.style.textDecoration='none'"
            >Create one</a>
          </p>

          <!-- Security Footer -->
          <p style="
            text-align: center;
            margin: 22px 0 0;
            padding-top: 18px;
            border-top: 1px solid #eeeeee;
            font-size: 11px;
            color: #aaaaaa;
            font-family: 'JetBrains Mono', 'Fira Code', monospace;
          ">🔒 AES 256 GCM encrypted · Zero credentials stored in plaintext</p>
        </div>
      </div>
      <!-- ═══ END RIGHT ═══ -->

    </div>
    <!-- ══ END SPLIT ════════════════════════════════════════ -->

    <!-- Inline keyframes -->
    <style>
      @keyframes cgSpin  { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      @keyframes cgPulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
      @media (max-width: 768px) {
        div[style*="grid-template-columns"] {
          grid-template-columns: 1fr !important;
        }
      }
    </style>
  `;
}

// ── Threat Ticker ────────────────────────────────────────────────
const THREAT_SETS = [
  [
    { c: '#ef4444', t: 'CRITICAL · SSH Brute Force · i-0ab4f3...' },
    { c: '#f59e0b', t: 'HIGH · IAM Key Anomaly · us-east-1' },
    { c: '#22c55e', t: 'RESOLVED · Port 3333 blocked · 2s' },
  ],
  [
    { c: '#f59e0b', t: 'HIGH · Crypto Miner Detected · i-0cc9...' },
    { c: '#ef4444', t: 'CRITICAL · RDP Brute Force · 10.0.1.44' },
    { c: '#22c55e', t: 'RESOLVED · Process killed · 1.2s' },
  ],
  [
    { c: '#ef4444', t: 'CRITICAL · Privilege Escalation · i-0fe2...' },
    { c: '#f59e0b', t: 'HIGH · Unusual S3 Access · us-west-2' },
    { c: '#22c55e', t: 'RESOLVED · Outbound blocked · 0.8s' },
  ],
];

let _tickerIdx = 0;
let _tickerTimer = null;

function initThreatTicker() {
  if (_tickerTimer) clearInterval(_tickerTimer);
  _tickerTimer = setInterval(() => {
    const el = document.getElementById('threat-lines');
    if (!el) { clearInterval(_tickerTimer); return; }
    el.style.opacity = '0';
    setTimeout(() => {
      _tickerIdx = (_tickerIdx + 1) % THREAT_SETS.length;
      el.innerHTML = THREAT_SETS[_tickerIdx].map(r => `
        <div style="display: flex; align-items: center; gap: 9px;">
          <span style="width: 7px; height: 7px; border-radius: 50%; background: ${r.c}; flex-shrink: 0;"></span>
          <span style="font-family: 'JetBrains Mono', 'Fira Code', monospace; font-size: 11px; color: #444444;">${r.t}</span>
        </div>`).join('');
      el.style.opacity = '1';
    }, 300);
  }, 2500);
}

// ── handleLogin ──────────────────────────────────────────────────
window.handleLogin = async function (e) {
  e.preventDefault();

  const btn      = document.getElementById('login-btn');
  const btnText  = btn.querySelector('.auth-btn-text');
  const btnLoad  = btn.querySelector('.auth-btn-loader');
  const errorEl  = document.getElementById('auth-error');

  const email    = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;

  btnText.style.display = 'none';
  btnLoad.style.display = 'flex';
  btn.disabled = true;
  errorEl.style.display = 'none';

  try {
    const resp = await fetch(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    const text = await resp.text();
    let data = {};
    try { data = JSON.parse(text); } catch (_) {
      throw new Error('Server is not responding. Please restart the backend (npm run shiva).');
    }

    if (!resp.ok) throw new Error(data.error || 'Login failed');

    setToken(data.token);
    setUser(data.user);

    window.location.hash = 'overview';
    window.location.reload();
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.style.display = 'block';
  } finally {
    btnText.style.display = 'inline';
    btnLoad.style.display  = 'none';
    btn.disabled = false;
  }
};
