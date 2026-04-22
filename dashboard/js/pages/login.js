/* ============================================
   CLOUD GRID — LOGIN PAGE
   AWS Console-styled authentication
   ============================================ */
import { setToken, setUser } from '../auth.js';

export function renderLogin() {
  return `
    <div class="auth-page">
      <div class="auth-container">
        <div class="auth-logo">
          <div class="auth-logo-icon">☁️</div>
          <div class="auth-logo-text">Cloud<span>Grid</span></div>
        </div>
        <h1 class="auth-title">Sign in</h1>
        <p class="auth-subtitle">Access your AI-driven cloud security dashboard</p>

        <div id="auth-error" class="auth-error" style="display:none;"></div>

        <form id="login-form" class="auth-form" onsubmit="handleLogin(event)">
          <div class="auth-field">
            <label for="login-email">Email address</label>
            <input type="email" id="login-email" placeholder="you@example.com" required autocomplete="email" />
          </div>

          <div class="auth-field">
            <label for="login-password">Password</label>
            <input type="password" id="login-password" placeholder="Enter your password" required autocomplete="current-password" minlength="6" />
          </div>

          <button type="submit" class="auth-btn" id="login-btn">
            <span class="auth-btn-text">Sign in</span>
            <span class="auth-btn-loader" style="display:none;">⏳ Signing in...</span>
          </button>
        </form>

        <div class="auth-footer">
          <span>Don't have an account?</span>
          <a href="#" onclick="navigateTo('signup'); return false;" class="auth-link">Create one</a>
        </div>
      </div>

      <div class="auth-info">
        <div class="auth-info-card">
          <div class="auth-info-icon">🛡️</div>
          <h3>AI-Powered Security</h3>
          <p>Automated threat detection and remediation using Amazon Bedrock AI</p>
        </div>
        <div class="auth-info-card">
          <div class="auth-info-icon">⚡</div>
          <h3>Self-Healing Infrastructure</h3>
          <p>Real-time monitoring with automatic remediation via AWS Systems Manager</p>
        </div>
        <div class="auth-info-card">
          <div class="auth-info-icon">🔒</div>
          <h3>Secure by Design</h3>
          <p>Your AWS credentials are encrypted with AES-256-GCM at rest</p>
        </div>
      </div>
    </div>
  `;
}

window.handleLogin = async function (e) {
  e.preventDefault();

  const btn = document.getElementById('login-btn');
  const btnText = btn.querySelector('.auth-btn-text');
  const btnLoader = btn.querySelector('.auth-btn-loader');
  const errorEl = document.getElementById('auth-error');

  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;

  // Show loading
  btnText.style.display = 'none';
  btnLoader.style.display = 'inline';
  btn.disabled = true;
  errorEl.style.display = 'none';

  try {
    const resp = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    const data = await resp.json();

    if (!resp.ok) {
      throw new Error(data.error || 'Login failed');
    }

    // Store token and user
    setToken(data.token);
    setUser(data.user);

    // Navigate to dashboard
    window.location.hash = 'overview';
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
