import { isHttpsRequest, signUserSession, userCookie, verifyPassword } from '../../../../lib/auth.js';
import { findUserWithHashByEmail, now, updateUser } from '../../../../lib/db.js';
import { badRequest, json, readJson } from '../../../../lib/http.js';

export const runtime = 'nodejs';

export async function POST(request) {
  const body = await readJson(request);
  if (!body) return badRequest('Invalid request');
  const user = findUserWithHashByEmail(body.email);
  if (!user || !verifyPassword(body.password, user.passwordHash)) return json({ error: 'Email or password is incorrect.' }, 401);
  updateUser(user.id, { lastLoginAt: now() });
  return json({ ok: true }, 200, { 'Set-Cookie': userCookie(signUserSession(user.id), isHttpsRequest(request)) });
}
