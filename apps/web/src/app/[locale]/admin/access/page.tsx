import { redirect } from 'next/navigation';

// Paid-course grants live on each account's page (/admin/accounts/[id], C-39); the old demo screen is gone.
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  redirect(`/${locale}/admin/accounts`);
}
