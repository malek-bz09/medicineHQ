import { QuizRunnerPage } from '@/components/pages/student/QuizRunnerPage';

// `/qcm/lesson/<lessonId>`: a QCM opened from the lesson player (C-38), where the
// viewer is already enrolled. Same player as the bank.
export default async function Page({ params }: { params: Promise<{ lessonId: string }> }) {
  const { lessonId } = await params;
  return <QuizRunnerPage key={lessonId} lessonId={lessonId} />;
}
