import { redirect } from 'next/navigation';

// Reports are outside the MVP scope (spec §1, D-47): the overview tiles (/admin/stats) replace them.
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  redirect(`/${locale}/admin`);
}
