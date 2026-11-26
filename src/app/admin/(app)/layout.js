import Link from 'next/link';
import AdminNav from '../../../components/AdminNav.jsx';
import LogoutButton from '../../../components/LogoutButton.jsx';
import { requireAdminPage } from '../../../lib/page-auth.js';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }) {
  const session = await requireAdminPage();
  return (
    <>
      <header className="admin-top">
        <div className="container admin-top-inner">
          <Link href="/admin" className="admin-brand">
            <span className="logo-mark">🎁</span> Gift Genie CRM
          </Link>
          <AdminNav />
          <div className="row small">
            <span className="muted">{session.email}</span>
            <LogoutButton endpoint="/api/admin/logout" redirectTo="/admin/login" className="btn btn-sm" />
          </div>
        </div>
      </header>
      <main className="container page">{children}</main>
    </>
  );
}
