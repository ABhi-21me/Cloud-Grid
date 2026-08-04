/* ============================================
   CLOUD GRID — CREATE ACCOUNT (SIGNUP) PAGE
   Light theme with full-viewport scrolling grid,
   subtle blur orbs, top orange accent line,
   cloud icon header badge, and password strength meter.
   ============================================ */
import { setToken, setUser } from '../auth.js';
import { API_BASE } from '../config.js';

// ── Inject / remove the light-theme body override ─────────────────
function applySignupTheme() {
  if (document.getElementById('cg-signup-theme')) return;
  const style = document.createElement('style');
  style.id = 'cg-signup-theme';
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

    .cg-signup-scan {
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

    #signup-name::placeholder,
    #signup-email::placeholder,
    #signup-password::placeholder,
    #signup-confirm::placeholder { color: #aaaaaa !important; }
  `;
  document.head.appendChild(style);
}

export function removeSignupTheme() {
  const el = document.getElementById('cg-signup-theme');
  if (el) el.remove();
}

export function renderSignup() {
  applySignupTheme();

  return `
    <!-- Orb 1 — top-left (450px x 450px, opacity 0.08, blur 130px) -->
    <div style="
      position: fixed; top: -100px; left: -100px;
      width: 450px; height: 450px;
      background: rgba(245,158,11,0.08);
      border-radius: 50%; filter: blur(130px);
      z-index: 1; pointer-events: none;
    "></div>

    <!-- Orb 2 — bottom-right (380px x 380px, opacity 0.06, blur 110px) -->
    <div style="
      position: fixed; bottom: -100px; right: -100px;
      width: 380px; height: 380px;
      background: rgba(245,158,11,0.06);
      border-radius: 50%; filter: blur(110px);
      z-index: 1; pointer-events: none;
    "></div>

    <!-- Scan Line -->
    <div class="cg-signup-scan"></div>

    <!-- Main Outer Container -->
    <div style="
      position: relative; z-index: 3;
      min-height: 100vh; width: 100%;
      display: flex; align-items: center; justify-content: center;
      padding: 40px 20px;
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
    ">

      <!-- Premium Card Container -->
      <div style="
        position: relative; overflow: hidden;
        width: 100%; max-width: 440px;
        background: #ffffff;
        border: 1px solid rgba(245,158,11,0.35);
        border-radius: 20px;
        padding: 40px 36px;
        box-shadow: 0 4px 24px rgba(245,158,11,0.08), 0 1px 3px rgba(0,0,0,0.06);
      ">

        <!-- Top Orange Accent Line -->
        <div style="
          position: absolute; top: 0; left: 50%;
          transform: translateX(-50%);
          width: 80px; height: 3px;
          background: #f59e0b;
          border-radius: 0 0 4px 4px;
        "></div>

        <!-- Card Header with Cloud Badge -->
        <div style="display: flex; flex-direction: column; align-items: center; margin-bottom: 24px;">
          <img src="/logo-dark.png" alt="CloudGrid Badge" style="width: 56px; height: 56px; object-fit: contain; margin-bottom: 16px;" />
          <h1 style="
            margin: 0 0 6px 0;
            font-size: 24px; font-weight: 800;
            color: #1a1a1a; letter-spacing: -0.025em;
          ">Create account</h1>
          <p style="margin: 0; font-size: 13px; color: #888888; font-weight: 400; text-align: center;">
            Set up your AI-driven security dashboard
          </p>
        </div>

        <!-- Error Container -->
        <div id="auth-error" style="
          display: none; margin-bottom: 18px;
          padding: 12px 14px;
          background: #fef2f2;
          border: 1px solid #fecaca;
          border-radius: 10px;
          color: #dc2626; font-size: 13px;
          font-weight: 500; line-height: 1.5;
        "></div>

        <!-- Form -->
        <form id="signup-form" onsubmit="handleSignup(event)" style="display: flex; flex-direction: column; gap: 16px;">
          
          <!-- 1. Full Name -->
          <div>
            <label for="signup-name" style="
              display: block;
              font-size: 11px; font-weight: 700;
              color: #555555;
              text-transform: uppercase; letter-spacing: 0.09em;
              margin-bottom: 8px;
            ">Full Name</label>
            <input 
              type="text" 
              id="signup-name" 
              placeholder="John Doe" 
              required 
              autocomplete="name"
              style="
                width: 100%; box-sizing: border-box;
                padding: 12px 14px;
                background: #f9f9f9;
                border: 1px solid #e0e0e0;
                border-radius: 10px;
                color: #1a1a1a;
                font-size: 14px; font-family: inherit;
                outline: none;
                transition: border-color 0.2s, box-shadow 0.2s;
              "
              onfocus="this.style.borderColor='#f59e0b';this.style.boxShadow='0 0 0 3px rgba(245,158,11,0.12)'"
              onblur="this.style.borderColor='#e0e0e0';this.style.boxShadow='none'"
            />
          </div>

          <!-- 2. Email Address -->
          <div>
            <label for="signup-email" style="
              display: block;
              font-size: 11px; font-weight: 700;
              color: #555555;
              text-transform: uppercase; letter-spacing: 0.09em;
              margin-bottom: 8px;
            ">Email address</label>
            <input 
              type="email" 
              id="signup-email" 
              placeholder="you@example.com" 
              required 
              autocomplete="email"
              style="
                width: 100%; box-sizing: border-box;
                padding: 12px 14px;
                background: #f9f9f9;
                border: 1px solid #e0e0e0;
                border-radius: 10px;
                color: #1a1a1a;
                font-size: 14px; font-family: inherit;
                outline: none;
                transition: border-color 0.2s, box-shadow 0.2s;
              "
              onfocus="this.style.borderColor='#f59e0b';this.style.boxShadow='0 0 0 3px rgba(245,158,11,0.12)'"
              onblur="this.style.borderColor='#e0e0e0';this.style.boxShadow='none'"
            />
          </div>

          <!-- 3. Password -->
          <div>
            <label for="signup-password" style="
              display: block;
              font-size: 11px; font-weight: 700;
              color: #555555;
              text-transform: uppercase; letter-spacing: 0.09em;
              margin-bottom: 8px;
            ">Password</label>
            <input 
              type="password" 
              id="signup-password" 
              placeholder="Create a strong password" 
              required 
              autocomplete="new-password"
              minlength="6"
              oninput="updatePasswordStrength(this.value)"
              style="
                width: 100%; box-sizing: border-box;
                padding: 12px 14px;
                background: #f9f9f9;
                border: 1px solid #e0e0e0;
                border-radius: 10px;
                color: #1a1a1a;
                font-size: 14px; font-family: inherit;
                outline: none;
                transition: border-color 0.2s, box-shadow 0.2s;
              "
              onfocus="this.style.borderColor='#f59e0b';this.style.boxShadow='0 0 0 3px rgba(245,158,11,0.12)'"
              onblur="this.style.borderColor='#e0e0e0';this.style.boxShadow='none'"
            />

            <!-- Password Strength Bar -->
            <div id="pwd-strength-container" style="display: none; margin-top: 8px;">
              <div style="width: 100%; height: 4px; background: #e0e0e0; border-radius: 4px; overflow: hidden;">
                <div id="pwd-bar-inner" style="height: 100%; width: 33%; background-color: #ef4444; border-radius: 4px; transition: width 0.3s ease, background-color 0.3s ease;"></div>
              </div>
              <div style="display: flex; justify-content: space-between; align-items: center; font-size: 11px; margin-top: 4px;">
                <span style="color: #888888;">Password strength:</span>
                <span id="pwd-strength-label" style="font-weight: 700; color: #ef4444;">Weak</span>
              </div>
            </div>
          </div>

          <!-- 4. Confirm Password -->
          <div>
            <label for="signup-confirm" style="
              display: block;
              font-size: 11px; font-weight: 700;
              color: #555555;
              text-transform: uppercase; letter-spacing: 0.09em;
              margin-bottom: 8px;
            ">Confirm Password</label>
            <input 
              type="password" 
              id="signup-confirm" 
              placeholder="Repeat your password" 
              required 
              autocomplete="new-password"
              minlength="6"
              style="
                width: 100%; box-sizing: border-box;
                padding: 12px 14px;
                background: #f9f9f9;
                border: 1px solid #e0e0e0;
                border-radius: 10px;
                color: #1a1a1a;
                font-size: 14px; font-family: inherit;
                outline: none;
                transition: border-color 0.2s, box-shadow 0.2s;
              "
              onfocus="this.style.borderColor='#f59e0b';this.style.boxShadow='0 0 0 3px rgba(245,158,11,0.12)'"
              onblur="this.style.borderColor='#e0e0e0';this.style.boxShadow='none'"
            />
          </div>

          <!-- Submit Button -->
          <button 
            type="submit" 
            id="signup-btn"
            style="
              width: 100%; padding: 14px;
              margin-top: 6px;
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
            <span class="auth-btn-text">Create account</span>
            <span class="auth-btn-loader" style="display: none; align-items: center; gap: 6px;">
              <svg style="animation: cgSpin 1s linear infinite; width: 16px; height: 16px;"
                   xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle style="opacity:0.25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path style="opacity:0.75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Creating account...
            </span>
          </button>
        </form>

        <!-- Sign in Link -->
        <p style="text-align: center; margin: 20px 0 0; font-size: 13px; color: #888888;">
          Already have an account? 
          <a href="#" onclick="navigateTo('login'); return false;" style="
            color: #f59e0b; font-weight: 600;
            text-decoration: none; margin-left: 4px;
          "
          onmouseover="this.style.textDecoration='underline'"
          onmouseout="this.style.textDecoration='none'"
          >Sign in</a>
        </p>

        <!-- Bottom Security Note -->
        <p style="
          text-align: center;
          margin: 22px 0 0;
          padding-top: 18px;
          border-top: 1px solid #eeeeee;
          font-size: 11px;
          color: #aaaaaa;
          font-family: 'JetBrains Mono', 'Fira Code', monospace;
          display: flex; align-items: center; justify-content: center; gap: 6px;
        ">
          <span style="width: 6px; height: 6px; border-radius: 50%; background: #22c55e; display: inline-block;"></span>
          AES-256-GCM encrypted · AWS secured
        </p>
      </div>
    </div>

    <!-- Inline keyframe helper -->
    <style>
      @keyframes cgSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    </style>
  `;
}

window.updatePasswordStrength = function (val) {
  const container = document.getElementById('pwd-strength-container');
  const label = document.getElementById('pwd-strength-label');
  const barInner = document.getElementById('pwd-bar-inner');

  if (!container || !label || !barInner) return;

  if (!val) {
    container.style.display = 'none';
    return;
  }

  container.style.display = 'block';

  let score = 0;
  if (val.length >= 6) score++;
  if (val.length >= 10 && /[A-Z]/.test(val) && /[0-9]/.test(val)) score++;
  if (val.length >= 12 && /[^A-Za-z0-9]/.test(val)) score++;

  if (score <= 1) {
    label.textContent = 'Weak';
    label.style.color = '#ef4444';
    barInner.style.width = '33%';
    barInner.style.backgroundColor = '#ef4444';
  } else if (score === 2) {
    label.textContent = 'Medium';
    label.style.color = '#f59e0b';
    barInner.style.width = '66%';
    barInner.style.backgroundColor = '#f59e0b';
  } else {
    label.textContent = 'Strong';
    label.style.color = '#22c55e';
    barInner.style.width = '100%';
    barInner.style.backgroundColor = '#22c55e';
  }
};

window.handleSignup = async function (e) {
  e.preventDefault();

  const btn = document.getElementById('signup-btn');
  const btnText = btn.querySelector('.auth-btn-text');
  const btnLoader = btn.querySelector('.auth-btn-loader');
  const errorEl = document.getElementById('auth-error');

  const name = document.getElementById('signup-name').value.trim();
  const email = document.getElementById('signup-email').value.trim();
  const password = document.getElementById('signup-password').value;
  const confirm = document.getElementById('signup-confirm').value;

  if (password !== confirm) {
    errorEl.textContent = 'Passwords do not match.';
    errorEl.style.display = 'block';
    return;
  }

  if (password.length < 6) {
    errorEl.textContent = 'Password must be at least 6 characters long.';
    errorEl.style.display = 'block';
    return;
  }

  btnText.style.display = 'none';
  btnLoader.style.display = 'flex';
  btn.disabled = true;
  errorEl.style.display = 'none';

  try {
    const resp = await fetch(`${API_BASE}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });

    const text = await resp.text();
    let data = {};
    try { data = JSON.parse(text); } catch (_) {
      throw new Error('Server is not responding. Please make sure the backend is running.');
    }

    if (!resp.ok) {
      throw new Error(data.error || 'Signup failed');
    }

    setToken(data.token);
    setUser(data.user);

    window.location.hash = 'credentials';
    window.location.reload();
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.style.display = 'block';
  } finally {
    btnText.style.display = 'inline';
    btnLoader.style.display = 'none';
    btn.disabled = false;
  }
};
