import { CognitoIdentityProviderClient, InitiateAuthCommand, SignUpCommand, ConfirmSignUpCommand, ResendConfirmationCodeCommand, GlobalSignOutCommand } from 'https://cdn.jsdelivr.net/npm/@aws-sdk/client-cognito-identity-provider@3.850.0/+esm';
import { COGNITO_CONFIG, STORAGE_KEYS } from './config.js';

const client = new CognitoIdentityProviderClient({ region: COGNITO_CONFIG.region });
const ERRORS = { NotAuthorizedException: 'Incorrect email or password.', UserNotFoundException: 'Incorrect email or password.', UsernameExistsException: 'An account with that email already exists.', CodeMismatchException: 'That verification code is not valid.', ExpiredCodeException: 'That verification code expired.', InvalidPasswordException: 'Password does not meet the required policy.', TooManyRequestsException: 'Too many attempts. Please wait and try again.' };
const friendly = (e) => ERRORS[e.name] || e.message || 'Something went wrong. Please try again.';
export const PASSWORD_RULES = [
  { test: p => p.length >= 12, message: '12+ characters' },
  { test: p => /[A-Z]/.test(p), message: 'Uppercase letter' },
  { test: p => /[a-z]/.test(p), message: 'Lowercase letter' },
  { test: p => /[0-9]/.test(p), message: 'Number' },
  { test: p => /[^A-Za-z0-9]/.test(p), message: 'Special character' },
];
export function validatePassword(p) { const failed = PASSWORD_RULES.filter(r => !r.test(p)).map(r => r.message); return { valid: !failed.length, failed }; }
export async function signUp(email, password) {
  const check = validatePassword(password); if (!check.valid) throw new Error(`Password needs: ${check.failed.join(', ')}.`);
  try { await client.send(new SignUpCommand({ ClientId: COGNITO_CONFIG.clientId, Username: email, Password: password, UserAttributes: [{ Name: 'email', Value: email }] })); sessionStorage.setItem(STORAGE_KEYS.pendingConfirmation, email); return { nextStep: 'CONFIRM_SIGN_UP' }; }
  catch (e) { if (e.name === 'UsernameExistsException') sessionStorage.setItem(STORAGE_KEYS.pendingConfirmation, email); throw Object.assign(new Error(friendly(e)), { code: e.name, email }); }
}
export async function confirmSignUp(email, code) { await client.send(new ConfirmSignUpCommand({ ClientId: COGNITO_CONFIG.clientId, Username: email, ConfirmationCode: code })); sessionStorage.removeItem(STORAGE_KEYS.pendingConfirmation); }
export async function resendConfirmationCode(email) { await client.send(new ResendConfirmationCodeCommand({ ClientId: COGNITO_CONFIG.clientId, Username: email })); }
export function getPendingConfirmationEmail() { return sessionStorage.getItem(STORAGE_KEYS.pendingConfirmation); }
export async function signIn(email, password) {
  try {
    const result = await client.send(new InitiateAuthCommand({ AuthFlow: 'USER_PASSWORD_AUTH', ClientId: COGNITO_CONFIG.clientId, AuthParameters: { USERNAME: email, PASSWORD: password } }));
    const auth = result.AuthenticationResult || {};
    if (!auth.IdToken) throw new Error('Authentication did not return a valid session.');
    sessionStorage.setItem(STORAGE_KEYS.idToken, auth.IdToken); sessionStorage.setItem(STORAGE_KEYS.accessToken, auth.AccessToken || ''); sessionStorage.setItem(STORAGE_KEYS.refreshToken, auth.RefreshToken || ''); sessionStorage.setItem(STORAGE_KEYS.username, email); return { success: true };
  } catch (e) { if (e.name === 'UserNotConfirmedException') { sessionStorage.setItem(STORAGE_KEYS.pendingConfirmation, email); await resendConfirmationCode(email).catch(() => {}); throw Object.assign(new Error('Please verify your email first.'), { code: 'UNCONFIRMED', email }); } throw new Error(friendly(e)); }
}
export async function signOut() { const access = sessionStorage.getItem(STORAGE_KEYS.accessToken); if (access) { try { await client.send(new GlobalSignOutCommand({ AccessToken: access })); } catch {} } Object.values(STORAGE_KEYS).forEach(k => sessionStorage.removeItem(k)); }
export function isAuthenticated() { const t = sessionStorage.getItem(STORAGE_KEYS.idToken); if (!t) return false; try { const p = JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); return Number(p.exp) * 1000 > Date.now() + 5000; } catch { return false; } }
export function getCurrentUsername() { return sessionStorage.getItem(STORAGE_KEYS.username); }
function msg(el, text) { if (!el) return; el.textContent = text || ''; el.hidden = !text; }
function busy(btn, value, on, off) { if (!btn) return; btn.disabled = value; btn.textContent = value ? on : off; }
function wireLogin() { const form = document.getElementById('login-form'); if (!form) return; const email = document.getElementById('login-email'), password = document.getElementById('login-password'), error = document.getElementById('login-error'), submit = document.getElementById('login-submit'); form.addEventListener('submit', async e => { e.preventDefault(); msg(error, ''); busy(submit, true, 'Signing in…', 'Sign in'); try { await signIn(email.value.trim(), password.value); location.href = 'dashboard.html'; } catch (err) { if (err.code === 'UNCONFIRMED') { location.href = 'signup.html?step=verify'; return; } msg(error, err.message); busy(submit, false, 'Signing in…', 'Sign in'); } }); }
function renderRules(el, password) { if (!el) return; el.innerHTML = PASSWORD_RULES.map(r => `<li class="password-rule ${r.test(password) ? 'password-rule--met' : ''}">${r.test(password) ? '✓' : '○'} ${r.message}</li>`).join(''); }
function wireSignup() { const form = document.getElementById('signup-form'), otp = document.getElementById('otp-form'); if (!form && !otp) return; const email = document.getElementById('signup-email'), password = document.getElementById('signup-password'), rules = document.getElementById('password-rules'), error = document.getElementById('signup-error'), submit = document.getElementById('signup-submit'), otpEmail = document.getElementById('otp-target-email'), otpCode = document.getElementById('otp-code'), otpError = document.getElementById('otp-error'), otpSubmit = document.getElementById('otp-submit'), resend = document.getElementById('otp-resend'); const showVerify = value => { document.getElementById('signup-step').hidden = value; document.getElementById('otp-step').hidden = !value; if (value) { otpEmail.textContent = value; otpCode.focus(); } }; password?.addEventListener('input', () => renderRules(rules, password.value)); renderRules(rules, ''); form?.addEventListener('submit', async e => { e.preventDefault(); msg(error, ''); busy(submit, true, 'Creating…', 'Create account'); try { const value = email.value.trim(); await signUp(value, password.value); showVerify(value); } catch (err) { msg(error, err.message); if (err.code === 'UsernameExistsException') showVerify(err.email); } finally { busy(submit, false, 'Creating…', 'Create account'); } }); otp?.addEventListener('submit', async e => { e.preventDefault(); msg(otpError, ''); busy(otpSubmit, true, 'Verifying…', 'Verify'); try { await confirmSignUp(otpEmail.textContent || getPendingConfirmationEmail(), otpCode.value.trim()); location.href = 'login.html?confirmed=1'; } catch (err) { msg(otpError, friendly(err)); busy(otpSubmit, false, 'Verifying…', 'Verify'); } }); resend?.addEventListener('click', async () => { resend.disabled = true; try { await resendConfirmationCode(otpEmail.textContent || getPendingConfirmationEmail()); } catch (err) { msg(otpError, friendly(err)); } finally { setTimeout(() => resend.disabled = false, 10000); } }); const pending = getPendingConfirmationEmail(); if (otp && (new URLSearchParams(location.search).get('step') === 'verify' || pending)) showVerify(pending); }
document.addEventListener('DOMContentLoaded', () => { wireLogin(); wireSignup(); });
