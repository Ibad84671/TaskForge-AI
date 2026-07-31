import { API_CONFIG, STORAGE_KEYS } from './config.js';

export async function apiRequest(endpoint, options = {}) {
  const token = sessionStorage.getItem(STORAGE_KEYS.idToken);
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: \Bearer \eyJraWQiOiJpUTFXL3lhVEFDSm85cjZZRFVTcloxV2owMTY3U0lDVUtQVzR4cHc5enVJPSIsImFsZyI6IlJTMjU2In0.eyJzdWIiOiIxMGRjNDk1Yy00MDgxLTcwYjEtMDUyMy05M2M3MDUyNTcyNDUiLCJlbWFpbF92ZXJpZmllZCI6ZmFsc2UsImlzcyI6Imh0dHBzOi8vY29nbml0by1pZHAuZXUtbm9ydGgtMS5hbWF6b25hd3MuY29tL2V1LW5vcnRoLTFfRHU0d0I5VzZ5IiwiY29nbml0bzp1c2VybmFtZSI6IjEwZGM0OTVjLTQwODEtNzBiMS0wNTIzLTkzYzcwNTI1NzI0NSIsIm9yaWdpbl9qdGkiOiI3YTVhNWU2YS0yNDZkLTQwMTEtYWUzMS0xZjdkMDdhN2YyNGQiLCJhdWQiOiJqamVidm40dnE3bnVpMGo3ZnZ0MmhjNjIyIiwiZXZlbnRfaWQiOiJiYjJlZDJkOS1jZDgwLTRlZTItYWU0Mi1mMzY0OWU4NzY1NWUiLCJ0b2tlbl91c2UiOiJpZCIsImF1dGhfdGltZSI6MTc4NTQ4OTg4MywiZXhwIjoxNzg1NDkzNDgzLCJpYXQiOjE3ODU0ODk4ODMsImp0aSI6IjcxNmY5OGI4LTVjNTktNDFlMi05YWQ0LTQ1MWVhZTZlODNjYyIsImVtYWlsIjoidGVzdHVzZXJAdGFza2ZvcmdlLmFpIn0.ay1e_Zf_NETjG-FLxlnfCRcYTX4Wa97eWnTRYzd8kglSogN5gWsoLxokeOMT2gGzqhFbbpFIjl8OVc9-dzj3uo35eFp9bnRStBdoINYBk4vyVuk2_Vqj_OS0eL5zwZ_GRs6WI9uDJnVRXo-UjPmBmY326xfCEsT_Y5BmbKs2a_AbefZcf0a35xiFNvPtZcclUeyRYvoML0y1KzDusZMFSwrwmgzwZgjkzCkBT8WBg4wXnplsG9FAUW6fBOHFRLOHeJbG66c-DgwN-c8iPFkVpgxUfNoKA81AC2_jx-BcNgOGJcGbg-JUapCf9-fzTJiJWPgzlwIxU52D4onxpMvaHw\ } : {}),
    ...options.headers,
  };

  const response = await fetch(\\\\, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    sessionStorage.clear();
    window.location.href = 'login.html?reason=session_expired';
    throw new Error('Session expired');
  }

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.message || 'API request failed with status ' + response.status);
  }

  return response.status !== 204 ? response.json() : null;
}
