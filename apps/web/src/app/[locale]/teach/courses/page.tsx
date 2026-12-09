import { redirect } from 'next/navigation';

// `/teach/courses` is the course list at `/teach`; `?edit=<id>` (link from the
// public course page) opens that course's builder.
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ edit?: string | string[] }>;
}) {
  const [{ locale }, { edit }] = await Promise.all([params, searchParams]);
  const courseId = typeof edit === 'string' && /^[0-9a-f-]{36}$/i.test(edit) ? edit : null;
  redirect(courseId ? `/${locale}/teach/courses/${courseId}` : `/${locale}/teach`);
}
