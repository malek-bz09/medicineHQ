import { redirect } from 'next/navigation';

// The old demo sections (overview, live sessions, questions, books, trainings,
// quizzes, revenue) are outside the MVP scope (spec §1) and had no API: every
// `/teach/<section>` goes to the course list.
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  redirect(`/${locale}/teach`);
}
