import type { ReactNode } from 'react';
import { requireMe } from '@/lib/route-guards';

// Opportunity board (spec §9, D-24): signed in and onboarded. Pending and refused users browse; posting needs `validated`.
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
