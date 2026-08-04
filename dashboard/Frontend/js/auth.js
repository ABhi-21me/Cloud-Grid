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
  localStorage.removeItem('cloudgrid_active_cred');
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

/**
 * Multi-Account: Manage the active AWS Credential ID
 */
export function setActiveCredentialId(id) {
  if (!id) localStorage.removeItem('cloudgrid_active_cred');
  else localStorage.setItem('cloudgrid_active_cred', id);
}

export function getActiveCredentialId() {
  return localStorage.getItem('cloudgrid_active_cred');
}

/**
 * Region: Manage the active AWS Region
 */
export function setActiveRegion(region) {
  if (!region) localStorage.removeItem('cloudgrid_active_region');
  else localStorage.setItem('cloudgrid_active_region', region);
}

export function getActiveRegion() {
  return localStorage.getItem('cloudgrid_active_region');
}

/**
 * Persistence for the active credential label to prevent UI flicker
 */
export function setActiveCredentialLabel(label) {
  if (!label) localStorage.removeItem('cloudgrid_active_cred_label');
  else localStorage.setItem('cloudgrid_active_cred_label', label);
}

export function getActiveCredentialLabel() {
  return localStorage.getItem('cloudgrid_active_cred_label') || "Select Account";
}
