import { NewOpportunityPage } from '@/components/opportunities/NewOpportunityPage';
import { requireMe } from '@/lib/route-guards';

// Validated students and teachers post; everyone else sees why they cannot (issue #38).
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const me = await requireMe(locale);
  return <NewOpportunityPage role={me.role} status={me.status} />;
}
