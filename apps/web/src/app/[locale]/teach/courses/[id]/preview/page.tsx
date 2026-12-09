import { redirect } from 'next/navigation';

// The teacher preview is on the cut list (out of scope for #28): open the builder.
export default async function Page({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  redirect(`/${locale}/teach/courses/${encodeURIComponent(id)}`);
}
