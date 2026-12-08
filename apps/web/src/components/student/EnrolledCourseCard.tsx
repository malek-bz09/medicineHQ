'use client';

import React from 'react';
import { useLocale } from 'next-intl';
import type { Enrollment } from '@mhq/contracts';
import { BookOpenIcon, StethoscopeIcon } from '@phosphor-icons/react';
import { Link } from '@/i18n/navigation';
import { Badge, Card } from '@/components/ui';
import { Progress } from '@/components/ui/shadcn/progress';

const STRINGS = {
  fr: {
    practical: 'Pratique',
    theoretical: 'Théorique',
    percentDone: '% terminé',
    lessonsDone: (done: number, total: number) => `${done}/${total} leçons`,
    year: (year: number) => (year === 1 ? '1re année' : `${year}e année`),
  },
  ar: {
    practical: 'تطبيقي',
    theoretical: 'نظري',
    percentDone: '% مكتمل',
    lessonsDone: (done: number, total: number) => `${done}/${total} دروس`,
    year: (year: number) => `السنة ${year}`,
  },
} as const;

export interface EnrolledCourseCardProps {
  enrollment: Enrollment;
}

/** My learning card: one enrolled course with its progress (GET /api/me/enrollments). */
export const EnrolledCourseCard: React.FC<EnrolledCourseCardProps> = ({ enrollment }) => {
  const locale = useLocale() === 'ar' ? 'ar' : 'fr';
  const t = STRINGS[locale];
  const { course, progress } = enrollment;
  const isPractical = course.category === 'practical';
  const fieldName = locale === 'ar' ? course.field.nameAr : course.field.nameFr;
  const meta = [fieldName, course.academicYear === null ? null : t.year(course.academicYear)]
    .filter(Boolean)
    .join(' · ');

  return (
    <Link
      to={`/courses/${encodeURIComponent(course.slug)}`}
      className="group block h-full focus-visible:rounded-[var(--radius-md)]"
    >
      <Card variant="interactive" padding="none" className="flex h-full flex-col overflow-hidden">
        <div className="flex aspect-[16/9] w-full items-center justify-center border-b border-line-subtle origami-grad-light text-brand-navy">
          {isPractical ? (
            <StethoscopeIcon className="h-10 w-10" aria-hidden="true" />
          ) : (
            <BookOpenIcon className="h-10 w-10" aria-hidden="true" />
          )}
        </div>

        <div className="flex flex-1 flex-col justify-between gap-[var(--space-4)] p-[var(--space-5)]">
          <div>
            <div className="mb-[var(--space-2)] flex flex-wrap items-center justify-between gap-2">
              <span className="truncate text-xs font-medium text-ink-muted">{meta}</span>
              <Badge
                variant={isPractical ? 'info' : 'neutral'}
                icon={
                  isPractical ? (
                    <StethoscopeIcon className="h-3 w-3" />
                  ) : (
                    <BookOpenIcon className="h-3 w-3" />
                  )
                }
              >
                {isPractical ? t.practical : t.theoretical}
              </Badge>
            </div>
            <h3 className="line-clamp-2 text-base font-bold leading-snug text-ink-primary origami-transition group-hover:text-brand-azure sm:text-lg">
              {course.title}
            </h3>
            <p className="mt-[var(--space-2)] truncate text-xs font-semibold text-ink-secondary">
              {course.author.name}
            </p>
          </div>

          <div className="flex flex-col gap-1.5 border-t border-line-subtle pt-[var(--space-3)]">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-ink-secondary">
                {progress.percent}
                {t.percentDone}
              </span>
              <span className="tabular-nums text-ink-muted">
                {t.lessonsDone(progress.completedLessons, progress.totalLessons)}
              </span>
            </div>
            <Progress value={progress.percent} className="h-1.5" />
          </div>
        </div>
      </Card>
    </Link>
  );
};
