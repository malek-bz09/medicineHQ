import type { ReactNode } from 'react';
import { requireMe } from '@/lib/route-guards';

// QCM bank and standalone player (spec §9, D-24): signed in and onboarded. Pending and
// refused users may open it; the API refuses the QCM itself (D-25) and the page shows why.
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
