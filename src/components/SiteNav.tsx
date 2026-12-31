'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCopy } from '@/components/LangProvider';

/** The main links: in the header on wide screens, a row of chips on phones. */
export function SiteNav({ mobile = false }: { mobile?: boolean }) {
  const copy = useCopy();
  const pathname = usePathname();
  const { categories, nav } = copy;
  const rooms = [
    { href: '/shop/kitchen', label: categories.kitchen },
    { href: '/shop/textiles', label: categories.textiles },
    { href: '/shop/lighting', label: categories.lighting },
  ];
  const links = mobile
    ? [{ href: '/shop', label: nav.all }, ...rooms, { href: '/shop/decor', label: categories.decor }, { href: '/tracking', label: nav.trackShort }]
    : [{ href: '/', label: nav.home }, { href: '/shop', label: nav.shop }, ...rooms, { href: '/tracking', label: nav.track }];
  return (
    <nav className={mobile ? 'mobile-nav' : 'site-nav'} aria-label={mobile ? nav.mobile : nav.main}>
      {links.map(({ href, label }) => (
        <Link key={href} className={mobile ? 'chip' : undefined} href={href} aria-current={pathname === href ? 'page' : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
