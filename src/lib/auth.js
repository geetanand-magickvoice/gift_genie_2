import crypto from 'node:crypto';
import { getConfig } from './config.js';

export const USER_COOKIE = 'gg_session';
export const ADMIN_COOKIE = 'gg_admin';
const USER_DAYS = 30;
const ADMIN_HOURS = 12;

export function safeEqual(a, b) {
  const ab = Buffer.from(String(a ?? ''));
  const bb = Buffer.from(String(b ?? ''));
  return ab.length === bb.length && ab.length > 0 && crypto.timingSafeEqual(ab, bb);
}

/* ── Passwords (scrypt) ─────────────────────────────────── */

export function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(String(password), salt, 64);
  return `scrypt$${salt.toString('base64')}$${hash.toString('base64')}`;
}

export function verifyPassword(password, stored) {
  if (!stored || !stored.startsWith('scrypt$')) return false;
  const [, saltB64, hashB64] = stored.split('$');
  const expected = Buffer.from(hashB64, 'base64');
  const actual = crypto.scryptSync(String(password ?? ''), Buffer.from(saltB64, 'base64'), expected.length);
  return crypto.timingSafeEqual(actual, expected);
}

/* ── Signed session tokens ──────────────────────────────── */

function secret() {
  const s = getConfig().sessionSecret;
  if (!s) throw new Error('SESSION_SECRET is not set in .env');
  return s;
}

function sign(data, ttlMs) {
  const payload = Buffer.from(JSON.stringify({ ...data, exp: Date.now() + ttlMs })).toString('base64url');
  const sig = crypto.createHmac('sha256', secret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verify(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  let expected;
  try {
    expected = crypto.createHmac('sha256', secret()).update(payload).digest('base64url');
  } catch {
    return null;
  }
  if (!safeEqual(sig, expected)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return data.exp && data.exp > Date.now() ? data : null;
  } catch {
    return null;
  }
}

export const signUserSession = (userId) => sign({ k: 'u', uid: userId }, USER_DAYS * 86400000);
export function verifyUserSession(token) {
  const d = verify(token);
  return d && d.k === 'u' ? { userId: d.uid } : null;
}

export const signAdminSession = (email) => sign({ k: 'a', e: email }, ADMIN_HOURS * 3600000);
export function verifyAdminSession(token) {
  const d = verify(token);
  return d && d.k === 'a' ? { email: d.e } : null;
}

export function checkAdminCredentials(email, password) {
  const { admin } = getConfig();
  if (!admin.email || !admin.password) return false;
  const emailOk = safeEqual(String(email || '').trim().toLowerCase(), admin.email.toLowerCase());
  const passOk = safeEqual(String(password || ''), admin.password);
  return emailOk && passOk;
}

/* ── Cookies ────────────────────────────────────────────── */

export function readCookie(request, name) {
  const header = request.headers.get('cookie') || '';
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    if (part.slice(0, i).trim() === name) {
      try {
        return decodeURIComponent(part.slice(i + 1).trim());
      } catch {
        return null;
      }
    }
  }
  return null;
}

export const getUserSession = (request) => verifyUserSession(readCookie(request, USER_COOKIE));
export const getAdminSession = (request) => verifyAdminSession(readCookie(request, ADMIN_COOKIE));

export function isHttpsRequest(request) {
  const forwarded = (request.headers.get('x-forwarded-proto') || '').split(',')[0].trim().toLowerCase();
  if (forwarded) return forwarded === 'https';
  try {
    return new URL(request.url).protocol === 'https:';
  } catch {
    return false;
  }
}

export function makeCookie(name, value, { secure = false, maxAgeSeconds }) {
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${secure ? '; Secure' : ''}`;
}
export const userCookie = (token, secure) => makeCookie(USER_COOKIE, token, { secure, maxAgeSeconds: USER_DAYS * 86400 });
export const adminCookie = (token, secure) => makeCookie(ADMIN_COOKIE, token, { secure, maxAgeSeconds: ADMIN_HOURS * 3600 });
export const clearCookie = (name) => `${name}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
