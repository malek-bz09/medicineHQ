import { redirect } from 'next/navigation';

// The API has no single-post endpoint and spec §9 lists no detail route:
// the board shows each post in full, so old detail links go back to it.
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  redirect(`/${locale}/opportunities`);
}
