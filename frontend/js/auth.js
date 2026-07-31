import {
  CognitoIdentityProviderClient,
  InitiateAuthCommand,
  SignUpCommand,
  ConfirmSignUpCommand,
  ResendConfirmationCodeCommand,
  GlobalSignOutCommand,
} from 'https://cdn.jsdelivr.net/npm/@aws-sdk/client-cognito-identity-provider@3.490.0/+esm';

import { COGNITO_CONFIG, STORAGE_KEYS } from './config.js';

const client = new CognitoIdentityProviderClient({ region: COGNITO_CONFIG.region });

const ERROR_MESSAGES = {
  NotAuthorizedException: 'Incorrect email or password.',
  UserNotFoundException: 'Incorrect email or password.',
  UsernameExistsException: 'An account with that email already exists.',
  CodeMismatchException: "That code doesn't match. Double-check it and try again.",
  ExpiredCodeException: 'That code expired. Request a new one below.',
  InvalidPasswordException: "That password doesn't meet the strength requirements.",
  InvalidParameterException: 'Please check the form for missing or invalid fields.',
  LimitExceededException: 'Too many attempts. Wait a few minutes and try again.',
  TooManyRequestsException: 'Too many attempts. Wait a moment and try again.',
};

function friendlyError(err) {
  return ERROR_MESSAGES[err.name] || err.message || 'Something went wrong. Please try again.';
}

export const PASSWORD_RULES = [
  { test: (p) => p.length >= 8, message: 'At least 8 characters' },
  { test: (p) => /[A-Z]/.test(p), message: 'One uppercase letter' },
  { test: (p) => /[a-z]/.test(p), message: 'One lowercase letter' },
  { test: (p) => /[0-9]/.test(p), message: 'One number' },
  { test: (p) => /[^A-Za-z0-9]/.test(p), message: 'One special character' },
];

export function validatePassword(password) {
  const failed = PASSWORD_RULES.filter((rule) => !rule.test(password)).map((rule) => rule.message);
  return { valid: failed.length === 0, failed };
}

export async function signUp(email, password) {
  const { valid, failed } = validatePassword(password);
  if (!valid) {
    throw new Error('Password needs: ' + failed.join(', ') + '.');
  }

  try {
    await client.send(
      new SignUpCommand({
        ClientId: COGNITO_CONFIG.clientId,
        Username: email,
        Password: password,
        UserAttributes: [{ Name: 'email', Value: email }],
      })
    );
    sessionStorage.setItem(STORAGE_KEYS.pendingConfirmation, email);
    return { nextStep: 'CONFIRM_SIGN_UP' };
  } catch (err) {
    if (err.name === 'UsernameExistsException') {
      sessionStorage.setItem(STORAGE_KEYS.pendingConfirmation, email);
      throw Object.assign(new Error(friendlyError(err)), { code: 'USERNAME_EXISTS', email });
    }
    throw new Error(friendlyError(err));
  }
}

export async function confirmSignUp(email, code) {
  try {
    await client.send(
      new ConfirmSignUpCommand({
        ClientId: COGNITO_CONFIG.clientId,
        Username: email,
        ConfirmationCode: code,
      })
    );
    sessionStorage.removeItem(STORAGE_KEYS.pendingConfirmation);
  } catch (err) {
    throw new Error(friendlyError(err));
  }
}

export async function resendConfirmationCode(email) {
  try {
    await client.send(
      new ResendConfirmationCodeCommand({ ClientId: COGNITO_CONFIG.clientId, Username: email })
    );
  } catch (err) {
    throw new Error(friendlyError(err));
  }
}

export function getPendingConfirmationEmail() {
  return sessionStorage.getItem(STORAGE_KEYS.pendingConfirmation);
}

export async function signIn(email, password) {
  try {
    const result = await client.send(
      new InitiateAuthCommand({
        AuthFlow: 'USER_PASSWORD_AUTH',
        ClientId: COGNITO_CONFIG.clientId,
        AuthParameters: { USERNAME: email, PASSWORD: password },
      })
    );

    const { IdToken, AccessToken, RefreshToken } = result.AuthenticationResult;
    sessionStorage.setItem(STORAGE_KEYS.idToken, IdToken);
    sessionStorage.setItem(STORAGE_KEYS.accessToken, AccessToken);
    sessionStorage.setItem(STORAGE_KEYS.refreshToken, RefreshToken);
    sessionStorage.setItem(STORAGE_KEYS.username, email);

    return { success: true };
  } catch (err) {
    if (err.name === 'UserNotConfirmedException') {
      sessionStorage.setItem(STORAGE_KEYS.pendingConfirmation, email);
      await resendConfirmationCode(email).catch(() => {});
      throw Object.assign(new Error('Please verify your email — we just sent a fresh code.'), {
        code: 'UNCONFIRMED',
        email,
      });
    }
    throw new Error(friendlyError(err));
  }
}

export async function signOut() {
  const accessToken = sessionStorage.getItem(STORAGE_KEYS.accessToken);
  if (accessToken) {
    try {
      await client.send(new GlobalSignOutCommand({ AccessToken: accessToken }));
    } catch {}
  }
  Object.values(STORAGE_KEYS).forEach((key) => sessionStorage.removeItem(key));
}

export function isAuthenticated() {
  const token = sessionStorage.getItem(STORAGE_KEYS.idToken);
  if (!token) return false;

  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

export function getCurrentUsername() {
  return sessionStorage.getItem(STORAGE_KEYS.username);
}

function setMessage(el, message) {
  if (!el) return;
  el.textContent = message || '';
  el.hidden = !message;
}

function setButtonBusy(button, busy, busyLabel, idleLabel) {
  if (!button) return;
  button.disabled = busy;
  button.textContent = busy ? busyLabel : idleLabel;
}

function wireLoginForm() {
  const form = document.getElementById('login-form');
  if (!form) return;

  const emailInput = document.getElementById('login-email');
  const passwordInput = document.getElementById('login-password');
  const errorEl = document.getElementById('login-error');
  const noticeEl = document.getElementById('login-notice');
  const submitBtn = document.getElementById('login-submit');

  const params = new URLSearchParams(window.location.search);
  if (params.get('reason') === 'session_expired') {
    setMessage(errorEl, 'Your session expired. Please sign in again.');
  }
  if (params.get('confirmed') === '1') {
    setMessage(noticeEl, 'Account verified — sign in below.');
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    setMessage(errorEl, '');
    setButtonBusy(submitBtn, true, 'Signing in…', 'Sign in');
    try {
      await signIn(emailInput.value.trim(), passwordInput.value);
      window.location.href = 'dashboard.html';
    } catch (err) {
      if (err.code === 'UNCONFIRMED') {
        window.location.href = 'signup.html?step=verify';
        return;
      }
      setMessage(errorEl, err.message);
      setButtonBusy(submitBtn, false, 'Signing in…', 'Sign in');
    }
  });
}

function renderPasswordRules(container, password) {
  if (!container) return;
  container.innerHTML = '';
  PASSWORD_RULES.forEach((rule) => {
    const item = document.createElement('li');
    item.className = 'password-rule' + (rule.test(password) ? ' password-rule--met' : '');
    item.textContent = rule.message;
    container.appendChild(item);
  });
}

function showSignupStep(step) {
  const signupSection = document.getElementById('signup-step');
  const otpSection = document.getElementById('otp-step');
  if (!signupSection || !otpSection) return;
  signupSection.hidden = step !== 'signup';
  otpSection.hidden = step !== 'verify';
}

function wireSignupForm() {
  const form = document.getElementById('signup-form');
  const otpForm = document.getElementById('otp-form');
  if (!form && !otpForm) return;

  const emailInput = document.getElementById('signup-email');
  const passwordInput = document.getElementById('signup-password');
  const rulesList = document.getElementById('password-rules');
  const errorEl = document.getElementById('signup-error');
  const submitBtn = document.getElementById('signup-submit');

  const otpEmailLabel = document.getElementById('otp-target-email');
  const otpCodeInput = document.getElementById('otp-code');
  const otpError = document.getElementById('otp-error');
  const otpSubmit = document.getElementById('otp-submit');
  const otpResend = document.getElementById('otp-resend');
  const otpResendStatus = document.getElementById('otp-resend-status');

  function goToVerifyStep(email) {
    if (otpEmailLabel) otpEmailLabel.textContent = email || '';
    showSignupStep('verify');
    otpCodeInput?.focus();
  }

  passwordInput?.addEventListener('input', () => renderPasswordRules(rulesList, passwordInput.value));
  renderPasswordRules(rulesList, '');

  form?.addEventListener('submit', async (event) => {
    event.preventDefault();
    setMessage(errorEl, '');
    setButtonBusy(submitBtn, true, 'Creating account…', 'Create account');
    try {
      const email = emailInput.value.trim();
      await signUp(email, passwordInput.value);
      goToVerifyStep(email);
    } catch (err) {
      setMessage(errorEl, err.message);
      if (err.code === 'USERNAME_EXISTS') goToVerifyStep(err.email);
    } finally {
      setButtonBusy(submitBtn, false, 'Creating account…', 'Create account');
    }
  });

  otpForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    setMessage(otpError, '');
    setButtonBusy(otpSubmit, true, 'Verifying…', 'Verify');
    try {
      const email = otpEmailLabel?.textContent || getPendingConfirmationEmail();
      await confirmSignUp(email, otpCodeInput.value.trim());
      window.location.href = 'login.html?confirmed=1';
    } catch (err) {
      setMessage(otpError, err.message);
      setButtonBusy(otpSubmit, false, 'Verifying…', 'Verify');
    }
  });

  otpResend?.addEventListener('click', async () => {
    const email = otpEmailLabel?.textContent || getPendingConfirmationEmail();
    if (!email) return;
    otpResend.disabled = true;
    setMessage(otpResendStatus, '');
    try {
      await resendConfirmationCode(email);
      setMessage(otpResendStatus, 'New code sent.');
    } catch (err) {
      setMessage(otpError, err.message);
    } finally {
      setTimeout(() => { otpResend.disabled = false; }, 10000);
    }
  });

  const requestedStep = new URLSearchParams(window.location.search).get('step');
  const pendingEmail = getPendingConfirmationEmail();
  if (otpForm && (requestedStep === 'verify' / pendingEmail)) {
    goToVerifyStep(pendingEmail);
  } else {
    showSignupStep('signup');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  wireLoginForm();
  wireSignupForm();
});
