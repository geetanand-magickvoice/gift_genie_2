import { redirect } from 'next/navigation';
import AuthForm from '../../components/AuthForm.jsx';
import StoreHeader from '../../components/StoreHeader.jsx';
import { getConfig } from '../../lib/config.js';
import { currentUser } from '../../lib/page-auth.js';

export const dynamic = 'force-dynamic';

export default async function Page({ searchParams }) {
  const sp = await searchParams;
  const next = typeof sp.next === 'string' && sp.next.startsWith('/') ? sp.next : '/';
  if (await currentUser()) redirect(next);
  const cfg = getConfig();
  return (
    <>
      <StoreHeader user={null} storeName={cfg.store.name} showCategories={false} />
      <main className="auth-shell">
        <AuthForm
          mode="signup"
          next={next}
          title={'signup' === 'signup' ? 'Create your account' : 'Welcome back'}
          subtitle={'signup' === 'signup' ? 'We use your mobile number for gift-assistant calls and WhatsApp picks.' : 'Log in to see your gift suggestions.'}
        />
      </main>
    </>
  );
}
