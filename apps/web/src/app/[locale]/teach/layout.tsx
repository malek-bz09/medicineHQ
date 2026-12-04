import type { ReactNode } from 'react';
import { requireMe } from '@/lib/route-guards';

// Teacher area (spec §9): onboarded teachers only, any review status (spec §4 access matrix).
export default async function Layout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  await requireMe(locale, { roles: ['teacher'], fallback: '/learn' });
  return children;
}
