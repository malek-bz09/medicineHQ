'use client';

import { Suspense, type ReactNode } from 'react';
import { usePathname } from '@/i18n/navigation';

const SHELL_PREFIXES = ['/admin', '/courses', '/learn', '/opportunities', '/questions', '/teach'];

// Auth pages and the onboarding form render their own branded header
// (`AuthLayout`, `DashboardLayout` or the page itself).
const AUTH_PATHS = [
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
  '/onboarding',
  '/onboarding/suspended',
];

function hasDedicatedNavigation(path: string): boolean {
  if (path === '/me' || path === '/account' || path === '/qcm' || AUTH_PATHS.includes(path)) {
    return true;
  }

  if (path.startsWith('/qcm/') && !path.startsWith('/qcm/lesson/')) {
    return true;
  }

  return (
    SHELL_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`)) &&
    path !== '/opportunities/new'
  );
}

export function LocaleChrome({
  children,
  header,
  footer,
}: {
  children: ReactNode;
  header: ReactNode;
  footer: ReactNode;
}) {
  const pathname = usePathname();
  const path = pathname.replace(/^\/(fr|ar)(?=\/|$)/, '') || '/';
  const hasShellNavigation = hasDedicatedNavigation(path);
  const isLandingPage = path === '/';

  return (
    <div className="flex min-h-dvh flex-col">
      {!hasShellNavigation && !isLandingPage && header}
      <div className="flex-1">
        <Suspense fallback={null}>{children}</Suspense>
      </div>
      {!hasShellNavigation && !isLandingPage && footer}
    </div>
  );
}
