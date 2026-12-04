import { redirect } from 'next/navigation';
import { OnboardingPage } from '@/components/pages/onboarding/OnboardingPage';
import { homePathFor, requireMe } from '@/lib/route-guards';

// Only `incomplete` students and teachers fill the form; everyone else goes home (spec §9).
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const me = await requireMe(locale, { allowIncomplete: true });
  if (me.status !== 'incomplete' || (me.role !== 'student' && me.role !== 'teacher')) {
    redirect(`/${locale}${homePathFor(me)}`);
  }
  return <OnboardingPage role={me.role} />;
}
