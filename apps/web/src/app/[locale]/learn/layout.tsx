import type { ReactNode } from 'react';
import { requireMe } from '@/lib/route-guards';

// Learner area (spec §9): signed in and onboarded. Pending and refused users may open it; the API refuses lessons (D-25) and the banner explains why.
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
