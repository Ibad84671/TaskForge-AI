export const AWS_REGION = '__AWS_REGION__';
export const COGNITO_CONFIG = Object.freeze({
  region: AWS_REGION,
  userPoolId: '__USER_POOL_ID__',
  clientId: '__USER_POOL_CLIENT_ID__',
});
export const API_CONFIG = Object.freeze({
  baseUrl: '__API_BASE_URL__',
  endpoints: Object.freeze({ tasks: '/tasks', ai: '/ai' }),
});
export const STORAGE_KEYS = Object.freeze({
  idToken: 'tf_id_token',
  accessToken: 'tf_access_token',
  refreshToken: 'tf_refresh_token',
  username: 'tf_username',
  pendingConfirmation: 'tf_pending_confirmation',
});
