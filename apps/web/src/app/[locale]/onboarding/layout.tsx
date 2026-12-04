import type { ReactNode } from 'react';
import { getCurrentUser } from '@/lib/server-api';
import { redirect } from 'next/navigation';

// Onboarding and its status screens (spec §9): any signed-in user, so the
// suspended screen stays reachable. The form page checks the status itself.
export default async function Layout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!(await getCurrentUser())) redirect(`/${locale}/login`);
  return children;
}
