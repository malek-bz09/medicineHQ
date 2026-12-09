import { CreatorCourseBuilderPage } from '@/components/pages/creator/CreatorCoursePages';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CreatorCourseBuilderPage courseId={id} />;
}
