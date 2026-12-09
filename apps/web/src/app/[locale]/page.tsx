import { redirect } from 'next/navigation';
import { LandingPage } from '@/components/pages/landing/LandingPage';
import { homePathFor } from '@/lib/route-guards';
import { getCurrentUser } from '@/lib/server-api';

// Visitors see the static landing page (spec §1, D-24); it is rendered on the
// server, so it works without JavaScript. Signed-in users go to their home.
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const me = await getCurrentUser();
  if (me) redirect(`/${locale}${homePathFor(me)}`);
  return <LandingPage />;
}
