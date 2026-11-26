import { USER_COOKIE, clearCookie } from '../../../../lib/auth.js';
import { json } from '../../../../lib/http.js';

export async function POST() {
  return json({ ok: true }, 200, { 'Set-Cookie': clearCookie(USER_COOKIE) });
}
