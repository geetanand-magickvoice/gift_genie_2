import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import AuthForm from '../../../components/AuthForm.jsx';
import { ADMIN_COOKIE, verifyAdminSession } from '../../../lib/auth.js';

export const dynamic = 'force-dynamic';

export default async function AdminLogin() {
  const store = await cookies();
  if (verifyAdminSession(store.get(ADMIN_COOKIE)?.value)) redirect('/admin');
  return (
    <main className="auth-shell" style={{ minHeight: '100vh' }}>
      <AuthForm mode="login" endpoint="/api/admin/login" next="/admin" title="Gift Genie CRM" subtitle="Sign in with ADMIN_EMAIL / ADMIN_PASSWORD from .env." />
    </main>
  );
}
