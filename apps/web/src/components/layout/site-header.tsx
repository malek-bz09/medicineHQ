import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { getCurrentUser } from '@/lib/server-api';
import { LanguageSwitch } from './language-switch';
import { NavLinks, type NavItem } from './nav-links';

/** Header: brand, main navigation (Teach or Admin by role, spec §9), language switch, account. */
export async function SiteHeader() {
  const [t, user] = await Promise.all([getTranslations(), getCurrentUser()]);

  const items: NavItem[] = [
    { href: '/', label: t('nav.home') },
    { href: '/courses', label: t('nav.courses') },
    { href: '/qcm', label: t('nav.qcm') },
    { href: '/opportunities', label: t('nav.opportunities') },
  ];
  if (user?.role === 'teacher') {
    items.push({ href: '/teach', label: t('nav.teach') });
  } else {
    items.push({ href: '/learn', label: t('nav.learning') });
  }
  if (user?.role === 'admin' || user?.role === 'super_admin') {
    items.push({ href: '/admin', label: t('nav.admin') });
  }

  return (
    <header className="border-b bg-surface">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
        <Link href="/" className="font-heading text-lg font-semibold text-primary-deep">
          {t('brand.name')}
        </Link>
        <NavLinks items={items} label={t('nav.main')} />
        <div className="ms-auto flex items-center gap-3">
          <Suspense fallback={null}>
            <LanguageSwitch />
          </Suspense>
          {user ? (
            <Link href="/account" className="text-sm font-medium text-primary">
              {t('header.account')}
            </Link>
          ) : (
            <>
              <Link href="/login" className="text-sm font-medium text-foreground">
                {t('header.signIn')}
              </Link>
              <Link
                href="/register"
                className="rounded-md bg-primary px-3 py-2 text-sm font-medium text-white hover:bg-primary-deep"
              >
                {t('header.signUp')}
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
