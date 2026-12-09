import { QcmBuilderPage } from '@/components/creator/qcm-builder/QcmBuilderPage';

// QCM builder (spec §9): the `/teach` layout already guards the teacher role.
export default async function Page({
  params,
}: {
  params: Promise<{ id: string; lessonId: string }>;
}) {
  const { id, lessonId } = await params;
  return <QcmBuilderPage key={lessonId} courseId={id} lessonId={lessonId} />;
}
