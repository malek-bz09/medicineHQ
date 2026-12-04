import type { ReactNode } from 'react';
import { ADMIN_ROLES, requireMe } from '@/lib/route-guards';

// Admin area (spec §9): admins and the super admin.
export default async function Layout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  await requireMe(locale, { roles: ADMIN_ROLES, fallback: '/learn' });
  return children;
}
