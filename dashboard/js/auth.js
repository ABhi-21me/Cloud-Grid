/* ============================================
   CLOUD GRID — AUTH STATE MANAGER
   Handles JWT token storage and user session
   ============================================ */

const TOKEN_KEY = 'cloudgrid_token';
const USER_KEY = 'cloudgrid_user';

/**
 * Store the JWT token
 */
export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

/**
 * Get the stored JWT token
 */
export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

/**
 * Remove the stored token
 */
export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

/**
 * Store user info
 */
export function setUser(user) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

/**
 * Get stored user info
 */
export function getUser() {
  try {
    const data = localStorage.getItem(USER_KEY);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
}

/**
 * Check if user is logged in (has a non-expired token)
 */
export function isLoggedIn() {
  const token = getToken();
  if (!token) return false;

  try {
    // Decode JWT payload (base64)
    const payload = JSON.parse(atob(token.split('.')[1]));
    // Check expiry
    if (payload.exp && payload.exp * 1000 < Date.now()) {
      clearToken();
      return false;
    }
    return true;
  } catch {
    clearToken();
    return false;
  }
}

/**
 * Logout — clear token and redirect to login
 */
export function logout() {
  clearToken();
  window.location.hash = 'login';
  window.location.reload();
}
