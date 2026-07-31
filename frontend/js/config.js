export const AWS_REGION = 'eu-north-1';

export const COGNITO_CONFIG = Object.freeze({
  region: AWS_REGION,
  userPoolId: 'eu-north-1_Du4wB9W6y',
  clientId: 'jjebvn4vq7nui0j7fvt2hc622',
});

export const API_CONFIG = Object.freeze({
  baseUrl: 'https://cet9w23eve.execute-api.eu-north-1.amazonaws.com/dev',
  endpoints: Object.freeze({
    tasks: '/tasks',
  }),
});

export const STORAGE_KEYS = Object.freeze({
  idToken: 'tf_id_token',
  accessToken: 'tf_access_token',
  refreshToken: 'tf_refresh_token',
  username: 'tf_username',
  pendingConfirmation: 'tf_pending_confirmation',
});
