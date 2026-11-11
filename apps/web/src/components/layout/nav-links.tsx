'use client';

import { Link, usePathname } from '@/i18n/navigation';
import { cn } from '@/lib/utils';

export type NavItem = { href: string; label: string };

/** Main navigation; highlights the current section. */
export function NavLinks({ items, label }: { items: NavItem[]; label: string }) {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <nav aria-label={label} className="flex flex-wrap items-center gap-4">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={isActive(item.href) ? 'page' : undefined}
          className={cn(
            'text-sm font-medium text-muted-foreground hover:text-primary',
            isActive(item.href) && 'text-primary',
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
