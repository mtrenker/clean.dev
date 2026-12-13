'use client';

import { usePathname } from 'next/navigation';
import { Link } from './link';
import type { NavigationItem } from './navigation';

export function NavigationLinks({ items }: { items: NavigationItem[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Main navigation">
      {items.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          variant="unstyled"
          ariaLabel={label}
          ariaCurrent={path === href || path?.startsWith(`${href}/`) ? 'page' : undefined}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
