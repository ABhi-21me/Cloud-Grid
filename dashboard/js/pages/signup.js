/* ============================================
   CLOUD GRID — SIGNUP PAGE
   AWS Console-styled registration
   ============================================ */
import { setToken, setUser } from '../auth.js';

export function renderSignup() {
  return `
    <div class="auth-page">
      <div class="auth-container">
        <div class="auth-logo">
          <div class="auth-logo-icon">☁️</div>
          <div class="auth-logo-text">Cloud<span>Grid</span></div>
        </div>
        <h1 class="auth-title">Create account</h1>
        <p class="auth-subtitle">Get started with Cloud Grid security monitoring</p>

        <div id="auth-error" class="auth-error" style="display:none;"></div>

        <form id="signup-form" class="auth-form" onsubmit="handleSignup(event)">
          <div class="auth-field">
            <label for="signup-name">Full name</label>
            <input type="text" id="signup-name" placeholder="John Doe" required autocomplete="name" />
          </div>

          <div class="auth-field">
            <label for="signup-email">Email address</label>
            <input type="email" id="signup-email" placeholder="you@example.com" required autocomplete="email" />
          </div>

          <div class="auth-field">
            <label for="signup-password">Password</label>
            <input type="password" id="signup-password" placeholder="At least 6 characters" required autocomplete="new-password" minlength="6" />
            <div class="auth-field-hint">Minimum 6 characters</div>
          </div>

          <div class="auth-field">
            <label for="signup-confirm">Confirm password</label>
            <input type="password" id="signup-confirm" placeholder="Re-enter your password" required autocomplete="new-password" minlength="6" />
          </div>

          <button type="submit" class="auth-btn" id="signup-btn">
            <span class="auth-btn-text">Create account</span>
            <span class="auth-btn-loader" style="display:none;">⏳ Creating...</span>
          </button>
        </form>

        <div class="auth-footer">
          <span>Already have an account?</span>
          <a href="#" onclick="navigateTo('login'); return false;" class="auth-link">Sign in</a>
        </div>
      </div>

      <div class="auth-info">
        <div class="auth-info-card">
          <div class="auth-info-icon">🚀</div>
          <h3>Quick Setup</h3>
          <p>Create your account, add your AWS credentials, and start monitoring in minutes</p>
        </div>
        <div class="auth-info-card">
          <div class="auth-info-icon">👥</div>
          <h3>Multi-User</h3>
          <p>Each team member gets their own isolated view with personal AWS credentials</p>
        </div>
        <div class="auth-info-card">
          <div class="auth-info-icon">🔐</div>
          <h3>Zero Trust</h3>
          <p>Credentials never leave your server — encrypted at rest, decrypted only in memory</p>
        </div>
      </div>
    </div>
  `;
}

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

  // Client-side validation
  if (password !== confirm) {
    errorEl.textContent = 'Passwords do not match.';
    errorEl.style.display = 'block';
    return;
  }

  if (password.length < 6) {
    errorEl.textContent = 'Password must be at least 6 characters.';
    errorEl.style.display = 'block';
    return;
  }

  // Show loading
  btnText.style.display = 'none';
  btnLoader.style.display = 'inline';
  btn.disabled = true;
  errorEl.style.display = 'none';

  try {
    const resp = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });

    const data = await resp.json();

    if (!resp.ok) {
      throw new Error(data.error || 'Signup failed');
    }

    // Store token and user
    setToken(data.token);
    setUser(data.user);

    // Navigate to credentials page so user can add AWS keys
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
