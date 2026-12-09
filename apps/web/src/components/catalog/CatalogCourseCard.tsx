'use client';

import React from 'react';
import type { CourseCard } from '@mhq/contracts';
import { useLocale } from 'next-intl';
import { BookOpenIcon, LockIcon, StethoscopeIcon } from '@phosphor-icons/react';
import { Badge, Card } from '@/components/ui';
import { Link } from '@/i18n/navigation';
import { formatCoursePriceBadge } from '@/lib/api/courseMappers';

const STRINGS = {
  fr: {
    practical: 'Pratique',
    theoretical: 'Théorique',
    yearPlus: (year: number) => `Année ${year}+`,
    lessons: (count: number) => (count > 1 ? `${count} leçons` : `${count} leçon`),
    locked: 'Pas encore débloquable',
    lockedHint: (year: number) => `Réservé aux étudiants à partir de l’année ${year}.`,
    imported: 'Importé de YouTube',
  },
  ar: {
    practical: 'تطبيقي',
    theoretical: 'نظري',
    yearPlus: (year: number) => `السنة ${year}+`,
    lessons: (count: number) => `${count} دروس`,
    locked: 'غير متاح بعد',
    lockedHint: (year: number) => `مخصص للطلبة ابتداءً من السنة ${year}.`,
    imported: 'مستورد من يوتيوب',
  },
} as const;

export interface CatalogCourseCardProps {
  course: CourseCard;
  /** The viewer's academic year when they are a student; locks practical courses above it. */
  studentYear?: number | null;
  /** Compact row for the list next to an open course. */
  compact?: boolean;
  isSelected?: boolean;
  /** Query string (with `?`) kept on the link, e.g. the catalogue filters. */
  search?: string;
}

/**
 * Catalogue course card (spec §9, #12): title, field, category, "Year N+"
 * badge, price badge, author and lesson count. Practical courses above a
 * student's year show a lock (spec §7 year rule; the course page shows the
 * API's own `lockedReason`).
 */
export function CatalogCourseCard({
  course,
  studentYear = null,
  compact = false,
  isSelected = false,
  search = '',
}: CatalogCourseCardProps) {
  const locale = useLocale();
  const t = STRINGS[locale === 'ar' ? 'ar' : 'fr'];
  const fieldName = locale === 'ar' ? course.field.nameAr : course.field.nameFr;
  const isPractical = course.category === 'practical';
  const isLocked =
    isPractical &&
    course.academicYear !== null &&
    studentYear !== null &&
    studentYear < course.academicYear;
  const href = `/courses/${encodeURIComponent(course.slug)}${search}`;
  const priceBadge = (
    <Badge variant={course.priceDzd > 0 ? 'info' : 'success'} className="tabular-nums">
      {formatCoursePriceBadge(course.priceDzd, locale)}
    </Badge>
  );

  if (compact) {
    return (
      <Link
        to={href}
        aria-current={isSelected ? 'page' : undefined}
        className={[
          'flex items-start gap-3 p-3 text-start origami-transition',
          isSelected ? 'rounded-[var(--radius-lg)] bg-white/30 shadow-xs' : 'hover:bg-surface-secondary/50',
        ].join(' ')}
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-line-subtle origami-grad-light text-brand-navy">
          {isLocked ? (
            <LockIcon className="h-4 w-4" aria-hidden="true" />
          ) : (
            <StethoscopeIcon className="h-4 w-4" aria-hidden="true" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[11px] font-medium text-ink-muted">{fieldName}</p>
          <p
            dir="auto"
            className={[
              'line-clamp-2 text-xs font-bold leading-snug',
              isSelected ? 'text-brand-navy' : 'text-ink-primary',
            ].join(' ')}
          >
            {course.title}
          </p>
          <p dir="auto" className="mt-1 truncate text-[10px] text-ink-muted">
            {course.author.name}
          </p>
        </div>
      </Link>
    );
  }

  return (
    <Link to={href} className="group block h-full focus-visible:rounded-[var(--radius-md)]">
      <Card variant="interactive" padding="none" className="relative flex h-full flex-col overflow-hidden">
        <div className="flex flex-1 flex-col justify-between gap-[var(--space-4)] p-[var(--space-5)]">
          <div>
            <div className="mb-[var(--space-2)] flex flex-wrap items-center justify-between gap-2">
              <span className="truncate text-xs font-medium text-ink-muted">{fieldName}</span>
              <span className="flex flex-wrap items-center gap-1.5">
                {isPractical && course.academicYear !== null && (
                  <Badge variant="warning">{t.yearPlus(course.academicYear)}</Badge>
                )}
                {isPractical ? (
                  <Badge variant="info" icon={<StethoscopeIcon className="h-3 w-3" />}>
                    {t.practical}
                  </Badge>
                ) : (
                  <Badge variant="neutral" icon={<BookOpenIcon className="h-3 w-3" />}>
                    {t.theoretical}
                  </Badge>
                )}
              </span>
            </div>
            <h3
              dir="auto"
              className="line-clamp-2 text-base font-bold leading-snug text-ink-primary origami-transition group-hover:text-brand-azure sm:text-lg"
            >
              {course.title}
            </h3>
            {course.description && (
              <p dir="auto" className="mt-2 line-clamp-2 text-sm text-ink-secondary">
                {course.description}
              </p>
            )}
            <p dir="auto" className="mt-[var(--space-2)] truncate text-xs font-semibold text-ink-secondary">
              {course.author.name}
            </p>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-line-subtle pt-[var(--space-3)]">
            {isLocked ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted">
                <LockIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t.locked}</span>
              </span>
            ) : (
              <span className="text-xs text-ink-muted tabular-nums">
                {course.source === 'youtube_playlist' ? t.imported : t.lessons(course.lessonCount)}
              </span>
            )}
            {priceBadge}
          </div>
          {isLocked && course.academicYear !== null && (
            <p className="-mt-2 text-xs text-ink-muted">{t.lockedHint(course.academicYear)}</p>
          )}
        </div>
      </Card>
    </Link>
  );
}
