import { API_CONFIG, STORAGE_KEYS } from './config.js';

export class ApiError extends Error {
  constructor(message, status, cause) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.cause = cause;
  }
}

function getIdToken() {
  return localStorage.getItem(STORAGE_KEYS.idToken);
}

function clearSession() {
  Object.values(STORAGE_KEYS).forEach((key) => localStorage.removeItem(key));
}

let redirecting = false;

function redirectToLogin(reason) {
  clearSession();
  if (redirecting) return;
  redirecting = true;
  const params = new URLSearchParams({ reason: reason || 'session_expired' });
  window.location.href = login.html?\;
}

async function parseErrorBody(response) {
  const fallback = Request failed (\);
  let text;
  try {
    text = await response.text();
  } catch {
    return fallback;
  }
  if (!text) return fallback;
  try {
    const parsed = JSON.parse(text);
    return parsed.message || parsed.error || fallback;
  } catch {
    return fallback;
  }
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, auth = true } = options;
  const headers = { 'Content-Type': 'application/json' };

  if (auth) {
    const token = getIdToken();
    if (!token) {
      redirectToLogin('not_authenticated');
      throw new ApiError('Not authenticated.', 401);
    }
    headers.Authorization = Bearer \eyJraWQiOiJpUTFXL3lhVEFDSm85cjZZRFVTcloxV2owMTY3U0lDVUtQVzR4cHc5enVJPSIsImFsZyI6IlJTMjU2In0.eyJzdWIiOiIxMGRjNDk1Yy00MDgxLTcwYjEtMDUyMy05M2M3MDUyNTcyNDUiLCJlbWFpbF92ZXJpZmllZCI6ZmFsc2UsImlzcyI6Imh0dHBzOi8vY29nbml0by1pZHAuZXUtbm9ydGgtMS5hbWF6b25hd3MuY29tL2V1LW5vcnRoLTFfRHU0d0I5VzZ5IiwiY29nbml0bzp1c2VybmFtZSI6IjEwZGM0OTVjLTQwODEtNzBiMS0wNTIzLTkzYzcwNTI1NzI0NSIsIm9yaWdpbl9qdGkiOiI3YTVhNWU2YS0yNDZkLTQwMTEtYWUzMS0xZjdkMDdhN2YyNGQiLCJhdWQiOiJqamVidm40dnE3bnVpMGo3ZnZ0MmhjNjIyIiwiZXZlbnRfaWQiOiJiYjJlZDJkOS1jZDgwLTRlZTItYWU0Mi1mMzY0OWU4NzY1NWUiLCJ0b2tlbl91c2UiOiJpZCIsImF1dGhfdGltZSI6MTc4NTQ4OTg4MywiZXhwIjoxNzg1NDkzNDgzLCJpYXQiOjE3ODU0ODk4ODMsImp0aSI6IjcxNmY5OGI4LTVjNTktNDFlMi05YWQ0LTQ1MWVhZTZlODNjYyIsImVtYWlsIjoidGVzdHVzZXJAdGFza2ZvcmdlLmFpIn0.ay1e_Zf_NETjG-FLxlnfCRcYTX4Wa97eWnTRYzd8kglSogN5gWsoLxokeOMT2gGzqhFbbpFIjl8OVc9-dzj3uo35eFp9bnRStBdoINYBk4vyVuk2_Vqj_OS0eL5zwZ_GRs6WI9uDJnVRXo-UjPmBmY326xfCEsT_Y5BmbKs2a_AbefZcf0a35xiFNvPtZcclUeyRYvoML0y1KzDusZMFSwrwmgzwZgjkzCkBT8WBg4wXnplsG9FAUW6fBOHFRLOHeJbG66c-DgwN-c8iPFkVpgxUfNoKA81AC2_jx-BcNgOGJcGbg-JUapCf9-fzTJiJWPgzlwIxU52D4onxpMvaHw;
  }

  let response;
  try {
    response = await fetch(\\, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (networkError) {
    throw new ApiError('Network error — check your connection and try again.', 0, networkError);
  }

  if (response.status === 401) {
    redirectToLogin('session_expired');
    throw new ApiError('Your session has expired. Please sign in again.', 401);
  }

  if (!response.ok) {
    throw new ApiError(await parseErrorBody(response), response.status);
  }

  if (response.status === 204) return null;

  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

export const apiGet = (path) => apiRequest(path, { method: 'GET' });
export const apiPost = (path, body) => apiRequest(path, { method: 'POST', body });
export const apiPut = (path, body) => apiRequest(path, { method: 'PUT', body });
export const apiDelete = (path) => apiRequest(path, { method: 'DELETE' });
