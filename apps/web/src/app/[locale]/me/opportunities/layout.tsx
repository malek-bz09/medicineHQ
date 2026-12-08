import type { ReactNode } from 'react';
import { requireMe } from '@/lib/route-guards';

// My posts (spec §9): signed in and onboarded; pending and refused users can still read and edit their posts.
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
