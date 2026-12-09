import type { ReactNode } from 'react';
import { requireMe } from '@/lib/route-guards';

// Catalogue and course detail (spec §9, D-24): signed in and onboarded; visitors go to /login.
export default async function Layout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  await requireMe(locale);
  return children;
}
