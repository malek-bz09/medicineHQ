import { redirect } from 'next/navigation';

// Platform settings have no API (spec §1, D-47): the old demo screen is gone.
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  redirect(`/${locale}/admin`);
}
