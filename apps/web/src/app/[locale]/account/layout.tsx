import type { ReactNode } from 'react';
import { requireMe } from '@/lib/route-guards';

// Profile (spec §9): every signed-in user, incomplete included (spec §4).
export default async function Layout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  await requireMe(locale, { allowIncomplete: true });
  return children;
}
