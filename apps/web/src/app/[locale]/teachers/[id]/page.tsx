import { TeacherProfilePage } from '@/components/pages/student/TeacherProfilePage';

// `/teachers/<id>` (spec §9, #12): a teacher's public profile and published courses.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TeacherProfilePage key={id} teacherId={id} />;
}
