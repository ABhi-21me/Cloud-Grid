/**
 * Simple utility to escape HTML and prevent XSS
 * @param {string} str 
 * @returns {string}
 */
export function escapeHTML(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

/**
 * Sanitize an object's string properties
 * @param {Object} obj 
 * @returns {Object}
 */
export function sanitizeObject(obj) {
  if (!obj) return obj;
  const sanitized = Array.isArray(obj) ? [] : {};
  
  for (let key in obj) {
    if (typeof obj[key] === 'string') {
      sanitized[key] = escapeHTML(obj[key]);
    } else if (typeof obj[key] === 'object' && obj[key] !== null) {
      sanitized[key] = sanitizeObject(obj[key]);
    } else {
      sanitized[key] = obj[key];
    }
  }
  return sanitized;
}
