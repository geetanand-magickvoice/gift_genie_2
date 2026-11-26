'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  ['/admin', 'Requests'],
  ['/admin/customers', 'Customers'],
  ['/admin/products', 'Products'],
  ['/admin/integration', 'MagickVoice'],
];

export default function AdminNav() {
  const path = usePathname();
  return (
    <nav className="nav">
      {LINKS.map(([href, label]) => {
        const active = href === '/admin' ? path === '/admin' || path.startsWith('/admin/requests') : path.startsWith(href);
        return (
          <Link key={href} href={href} className={active ? 'active' : ''}>
            {label}
          </Link>
        );
      })}
      <Link href="/" target="_blank">View store ↗</Link>
    </nav>
  );
}
