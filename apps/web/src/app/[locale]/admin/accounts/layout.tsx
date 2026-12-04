import type { ReactNode } from 'react';
import { requireMe } from '@/lib/route-guards';

// Account queue and paid-course grants need review_accounts (spec §4). The parent layout already checked the admin role.
export default async function Layout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  await requireMe(locale, { permission: 'review_accounts' });
  return children;
}
