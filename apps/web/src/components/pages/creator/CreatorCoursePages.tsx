'use client';

import React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeftIcon } from '@phosphor-icons/react';
import { CourseBuilder, CourseDetailsForm, CreatorShell } from '@/components/creator';
import { useCreatorLocale } from '@/components/creator/courseBuilderShared';
import { Link, useRouter } from '@/i18n/navigation';
import { queryKeys } from '@/lib/query-keys';

const STRINGS = {
  fr: {
    newTitle: 'Nouveau cours',
    newSubtitle:
      'Renseignez les informations du cours. Vous ajouterez ensuite la couverture, les chapitres et les leçons.',
    back: 'Mes cours',
  },
  ar: {
    newTitle: 'درس جديد',
    newSubtitle: 'أدخل معلومات الدرس. ستضيف بعد ذلك الغلاف والفصول والدروس.',
    back: 'دروسي',
  },
} as const;

/** `/teach/courses/new`: creates a draft, then opens its builder. */
export function CreatorNewCoursePage() {
  const t = STRINGS[useCreatorLocale()];
  const router = useRouter();
  const queryClient = useQueryClient();
  return (
    <CreatorShell
      activeSection="new-course"
      sectionTitle={t.newTitle}
      sectionSubtitle={t.newSubtitle}
    >
      <div className="flex flex-col gap-[var(--space-4)]">
        <Link
          href="/teach"
          className="inline-flex w-fit items-center gap-1 text-sm font-semibold text-brand-azure hover:underline"
        >
          <ArrowLeftIcon className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          {t.back}
        </Link>
        <CourseDetailsForm
          onCreated={(course) => {
            queryClient.setQueryData(queryKeys.teacherCourse(course.id), course);
            router.replace(`/teach/courses/${course.id}`);
          }}
        />
      </div>
    </CreatorShell>
  );
}

/** `/teach/courses/[id]`: the course builder. */
export function CreatorCourseBuilderPage({ courseId }: { courseId: string }) {
  return (
    <CreatorShell activeSection="courses">
      <CourseBuilder courseId={courseId} />
    </CreatorShell>
  );
}
