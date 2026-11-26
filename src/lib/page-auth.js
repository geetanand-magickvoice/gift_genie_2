import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { ADMIN_COOKIE, USER_COOKIE, verifyAdminSession, verifyUserSession } from './auth.js';
import { getUser } from './db.js';

/** Signed-in shopper (or null) for server components. */
export async function currentUser() {
  const store = await cookies();
  const s = verifyUserSession(store.get(USER_COOKIE)?.value);
  return s ? getUser(s.userId) : null;
}

export async function requireUserPage(nextPath = '/') {
  const user = await currentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  return user;
}

export async function requireAdminPage() {
  const store = await cookies();
  const s = verifyAdminSession(store.get(ADMIN_COOKIE)?.value);
  if (!s) redirect('/admin/login');
  return s;
}
