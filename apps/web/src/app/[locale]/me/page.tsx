import { redirect } from 'next/navigation';

// The profile lives in /account (spec v3 §9, D-31); /me only redirects there.
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  redirect(`/${locale}/account`);
}
