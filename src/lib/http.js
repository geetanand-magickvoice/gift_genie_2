import { getAdminSession, getUserSession } from './auth.js';

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers },
  });
}

export const badRequest = (error, extra = {}) => json({ error, ...extra }, 400);
export const notFound = (error = 'Not found') => json({ error }, 404);

export function requireAdminApi(request) {
  return getAdminSession(request) ? null : json({ error: 'Please sign in as an admin.' }, 401);
}

export function requireUserApi(request) {
  const s = getUserSession(request);
  return s ? { session: s, error: null } : { session: null, error: json({ error: 'Please log in first.' }, 401) };
}

export async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}
