export function sanitizeString(value) {
  if (typeof value !== 'string') return value;
  return value.replace(/[<>'"&]/g, character => ({
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;',
    '&': '&amp;',
  })[character]);
}

export function sanitizeObject(value) {
  if (Array.isArray(value)) {
    return value.map(item => typeof item === 'string' ? sanitizeString(item) : sanitizeObject(item));
  }
  if (!value || typeof value !== 'object') return value;
  const sanitized = {};
  for (const [key, item] of Object.entries(value)) {
    sanitized[key] = typeof item === 'string' ? sanitizeString(item) : sanitizeObject(item);
  }
  return sanitized;
}
