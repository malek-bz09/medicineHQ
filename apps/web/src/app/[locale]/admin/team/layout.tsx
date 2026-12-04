import type { ReactNode } from 'react';
import { requireMe } from '@/lib/route-guards';

// Admin team management: super admin only (spec §4).
export default async function Layout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  await requireMe(locale, { roles: ['super_admin'], fallback: '/admin' });
  return children;
}
