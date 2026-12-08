import { QuizRunnerPage } from '@/components/pages/student/QuizRunnerPage';

// `/qcm/<lessonId>?course=<courseId>`: a bank QCM on its own (spec §7 QCM bank).
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ course?: string | string[] }>;
}) {
  const { id } = await params;
  const { course } = await searchParams;
  return (
    <QuizRunnerPage
      key={id}
      lessonId={id}
      courseId={typeof course === 'string' && course ? course : undefined}
    />
  );
}
