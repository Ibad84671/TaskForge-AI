import { API_CONFIG, STORAGE_KEYS } from './config.js';

function token() { return sessionStorage.getItem(STORAGE_KEYS.idToken); }

export async function apiRequest(endpoint, options = {}) {
  const auth = token();
  if (!auth) throw new Error('Your session has expired. Please sign in again.');
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${auth}`, ...(options.headers || {}) };
  const response = await fetch(`${API_CONFIG.baseUrl}${endpoint}`, { ...options, headers });
  if (response.status === 401) {
    Object.values(STORAGE_KEYS).forEach((key) => sessionStorage.removeItem(key));
    window.location.href = 'login.html?reason=session_expired';
    throw new Error('Session expired');
  }
  const payload = response.status === 204 ? null : await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload?.error || payload?.message || `Request failed (${response.status})`);
  return payload;
}

export function taskQuery({ q = '', status = '', priority = '' } = {}) {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (status) params.set('status', status);
  if (priority) params.set('priority', priority);
  return params.toString() ? `${API_CONFIG.endpoints.tasks}?${params}` : API_CONFIG.endpoints.tasks;
}
