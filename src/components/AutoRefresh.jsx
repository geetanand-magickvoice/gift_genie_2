'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function AutoRefresh({ seconds = 5, enabled = true }) {
  const router = useRouter();
  useEffect(() => {
    if (!enabled) return undefined;
    const t = setInterval(() => router.refresh(), seconds * 1000);
    return () => clearInterval(t);
  }, [enabled, seconds, router]);
  return null;
}
