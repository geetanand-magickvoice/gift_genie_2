'use client';

import { useRouter } from 'next/navigation';

export default function LogoutButton({ endpoint = '/api/auth/logout', redirectTo = '/', className = 'header-link', children = 'Log out' }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        await fetch(endpoint, { method: 'POST' });
        router.push(redirectTo);
        router.refresh();
      }}
    >
      {children}
    </button>
  );
}
