import { adminCookie, checkAdminCredentials, isHttpsRequest, signAdminSession } from '../../../../lib/auth.js';
import { badRequest, json, readJson } from '../../../../lib/http.js';

export const runtime = 'nodejs';

export async function POST(request) {
  const body = await readJson(request);
  if (!body) return badRequest('Invalid request');
  if (!checkAdminCredentials(body.email, body.password)) return json({ error: 'Email or password is incorrect.' }, 401);
  return json({ ok: true }, 200, { 'Set-Cookie': adminCookie(signAdminSession(String(body.email).trim().toLowerCase()), isHttpsRequest(request)) });
}
