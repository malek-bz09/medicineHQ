import { redirect } from 'next/navigation';

// Student Q&A is outside the MVP scope (spec §1): the old demo screen is gone, like D-47/D-49.
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  redirect(`/${locale}/learn`);
}
