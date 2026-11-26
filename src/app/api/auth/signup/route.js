import { hashPassword, isHttpsRequest, signUserSession, userCookie } from '../../../../lib/auth.js';
import { createUser } from '../../../../lib/db.js';
import { badRequest, json, readJson } from '../../../../lib/http.js';
import { cleanText, isEmail, normalizePhone } from '../../../../lib/validation.js';

export const runtime = 'nodejs';

export async function POST(request) {
  const body = await readJson(request);
  if (!body) return badRequest('Invalid request');
  const name = cleanText(body.name, 80);
  const email = cleanText(body.email, 120).toLowerCase();
  const phone = normalizePhone(body.phone);
  const password = String(body.password || '');
  const errors = {};
  if (name.length < 2) errors.name = 'Please enter your name';
  if (!isEmail(email)) errors.email = 'Please enter a valid email';
  if (!phone) errors.phone = 'Please enter a valid mobile number';
  if (password.length < 8) errors.password = 'Use at least 8 characters';
  if (Object.keys(errors).length) return badRequest('Please fix the highlighted fields', { errors });
  try {
    const user = createUser({ name, email, phone, passwordHash: hashPassword(password) });
    return json({ ok: true, user }, 201, { 'Set-Cookie': userCookie(signUserSession(user.id), isHttpsRequest(request)) });
  } catch (err) {
    if (err.code === 'EXISTS') return badRequest(err.message, { errors: { email: err.message } });
    throw err;
  }
}
