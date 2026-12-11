'use client';

import React, { useState } from 'react';
import { Link } from '@/i18n/navigation';
import {
  BookOpenIcon,
  CaretDownIcon,
  ClockIcon,
  LockIcon,
  StethoscopeIcon,
} from '@phosphor-icons/react';
import { resolveAssetUrl } from '@/assets/media';
import { Badge, Card } from '@/components/ui';
import { Progress } from '@/components/ui/shadcn/progress';
import { useAuth } from '@/hooks/useAuth';
import {
  computeCourseProgress,
  isCourseUnlockedForYear,
  type Course,
  type Enrollment,
} from '@/lib/api';

export interface CourseCardProps {
  course: Course;
  enrollment?: Enrollment | null;
  studentAcademicYear?: string;
  /**
   * Show progress bar ONLY on My Learning. Never in the Catalogue or other surfaces.
   */
  showProgress?: boolean;
  /** Smaller content spacing for dense catalogue grids. */
  dense?: boolean;
  /**
   * Compact card layout for Master-Detail list panel
   */
  compact?: boolean;
  /**
   * Whether this course is currently selected in Master-Detail
   */
  isSelected?: boolean;
  /**
   * Optional selection callback
   */
  onSelect?: (course: Course) => void;
}

export const CourseCard: React.FC<CourseCardProps> = ({
  course,
  enrollment,
  studentAcademicYear,
  showProgress = false,
  dense = false,
  compact = false,
  isSelected = false,
  onSelect,
}) => {
  const { user } = useAuth();
  const [imgError, setImgError] = useState(false);
  const [isLessonsExpanded, setIsLessonsExpanded] = useState(false);
  const coverUrl = resolveAssetUrl(course.coverUrl);

  const isPractical = course.courseType === 'practical';
  const isTeacher = user?.role === 'teacher';
  const isUnlocked = isCourseUnlockedForYear(course, studentAcademicYear, user?.role);

  const priceLabel = course.isFree
    ? 'Gratuit'
    : `${course.priceAmount} ${course.currency}`;

  const progress = enrollment
    ? computeCourseProgress(enrollment.completedLessonIds, course.lessonsCount)
    : null;

  if (compact) {
    return (
      <div
        className={[
          'w-full overflow-hidden origami-transition',
          isSelected
            ? 'rounded-[var(--radius-lg)] bg-white/30 shadow-xs'
            : 'bg-transparent',
        ].join(' ')}
      >
        <div className="flex items-stretch">
          <button
            type="button"
            onClick={() => onSelect?.(course)}
            aria-pressed={isSelected}
            className="group flex min-w-0 flex-1 items-center gap-3 p-3 text-left rtl:text-right cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-azure"
          >
            <div className="relative shrink-0 w-14 h-14 rounded-[var(--radius-md)] overflow-hidden bg-surface-secondary border border-line-subtle">
              {!imgError && coverUrl ? (
                <img
                  src={coverUrl}
                  alt={course.title}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="h-full w-full object-cover group-hover:scale-105 transition-transform"
                />
              ) : (
                <div className="h-full w-full origami-grad-light flex items-center justify-center text-brand-navy">
                  <StethoscopeIcon className="h-5 w-5" />
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="mb-1">
                <span className="text-[11px] font-medium text-ink-muted truncate">
                  {course.academicModule}
                </span>
              </div>
              <h4
                className={[
                  'text-xs font-bold leading-snug line-clamp-2 transition-colors',
                  isSelected
                    ? 'text-brand-navy'
                    : 'text-ink-primary group-hover:text-brand-azure',
                ].join(' ')}
              >
                {course.title}
              </h4>
              <p className="mt-1 text-[10px] text-ink-muted truncate">
                {course.teacherName} · {course.academicYear}
              </p>
            </div>
          </button>

          {isSelected && (
            <button
              type="button"
              aria-expanded={isLessonsExpanded}
              aria-controls={`course-lessons-${course.id}`}
              aria-label={`${isLessonsExpanded ? 'Masquer' : 'Afficher'} les leçons de ${course.title}`}
              onClick={() => setIsLessonsExpanded((expanded) => !expanded)}
              className="shrink-0 self-center mr-2 inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] text-brand-navy hover:bg-brand-azure/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-azure"
            >
              <CaretDownIcon
                className={[
                  'h-4 w-4 transition-transform duration-200',
                  isLessonsExpanded ? 'rotate-180' : '',
                ].join(' ')}
                aria-hidden="true"
              />
            </button>
          )}
        </div>

        {isSelected && (
          <div
            id={`course-lessons-${course.id}`}
            className="border-t border-line-subtle px-3 py-2.5"
            hidden={!isLessonsExpanded}
          >
            {course.modules.length > 0 ? (
              <div className="flex flex-col gap-3">
                {course.modules.map((module) => (
                  <div key={module.id}>
                    <h5 className="mb-1 text-[10px] font-bold uppercase tracking-wide text-ink-muted">
                      {module.title}
                    </h5>
                    <ul className="flex flex-col gap-1">
                      {module.lessons.map((lesson) => (
                        <li
                          key={lesson.id}
                          className="flex items-center justify-between gap-2 text-xs text-ink-secondary"
                        >
                          <span className="min-w-0 truncate">{lesson.title}</span>
                          {lesson.durationMinutes > 0 && (
                            <span className="shrink-0 text-[10px] text-ink-muted">
                              {lesson.durationMinutes} min
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-ink-muted">Aucune leçon disponible.</p>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <Link
      to={`/courses/${course.slug}`}
      className="group block h-full focus-visible:rounded-[var(--radius-md)]"
    >
      <Card
        variant="interactive"
        padding="none"
        className={[
          'relative flex flex-col h-full overflow-hidden',
          dense
            ? 'rounded-[20px] border border-line-subtle bg-surface-canvas shadow-[var(--shadow-soft)]'
            : '',
        ].join(' ')}
      >
        {!isUnlocked && (
          <div
            className={[
              'absolute inset-0 z-10 bg-white/75 backdrop-blur-[2px] flex flex-col items-center justify-center text-center',
              dense ? 'p-[var(--space-4)] xl:p-[var(--space-3)]' : 'p-[var(--space-5)]',
            ].join(' ')}
            aria-label={`Cours pratique non débloquable avant ${course.academicYear}`}
          >
            <LockIcon
              className={[
                'text-brand-navy mb-[var(--space-2)]',
                dense ? 'h-7 w-7 xl:h-5 xl:w-5' : 'h-7 w-7',
              ].join(' ')}
              aria-hidden="true"
            />
            <p
              className={
                dense
                  ? 'text-sm xl:text-xs font-bold text-ink-primary'
                  : 'text-sm font-bold text-ink-primary'
              }
            >
              Pas encore débloquable
            </p>
            <p
              className={
                dense
                  ? 'mt-1 text-xs xl:text-[11px] font-medium text-ink-secondary max-w-[230px]'
                  : 'mt-1 text-xs font-medium text-ink-secondary max-w-[230px]'
              }
            >
              Cours pratique réservé au niveau {course.academicYear}
            </p>
          </div>
        )}

        {/* Cover Image */}
        <div
          className={[
            'relative w-full overflow-hidden',
            dense
              ? 'bg-transparent p-[var(--space-3)] pb-0'
              : 'aspect-[16/9] border-b border-line-subtle bg-surface-secondary',
          ].join(' ')}
        >
          <div
            className={[
              'relative h-full w-full overflow-hidden',
              dense
                ? 'aspect-[16/9] rounded-[var(--radius-md)] bg-surface-secondary'
                : '',
            ].join(' ')}
          >
            {!imgError && coverUrl ? (
              <img
                src={coverUrl}
                alt={course.title}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className={[
                  'h-full w-full object-cover transition-transform duration-300 ease-out',
                  isUnlocked ? 'group-hover:scale-[1.03]' : '',
                ].join(' ')}
              />
            ) : (
              <div className="h-full w-full origami-grad-light flex items-center justify-center text-brand-navy">
                <StethoscopeIcon className="h-10 w-10" aria-hidden="true" />
              </div>
            )}
          </div>
        </div>

        {/* Card Body — Strictly aligned with Course Card spec */}
        <div
          className={[
            'flex-1 flex flex-col justify-between',
            dense
              ? 'p-[var(--space-3)] gap-[var(--space-3)]'
              : 'p-[var(--space-5)] gap-[var(--space-4)]',
          ].join(' ')}
        >
          <div className={dense ? 'flex flex-col' : ''}>
            {/* Academic module · Academic year + Format badge */}
            <div
              className={[
                'flex flex-wrap items-center justify-between gap-1.5 mb-[var(--space-2)]',
                dense ? 'order-3 mt-[var(--space-3)] justify-start mb-0' : '',
              ].join(' ')}
            >
              <span
                className={
                  dense
                    ? 'text-xs xl:text-[10px] font-medium text-ink-muted truncate'
                    : 'text-xs font-medium text-ink-muted truncate'
                }
              >
                {course.academicModule} · {course.academicYear}
              </span>
              {isPractical ? (
                <Badge
                  variant="info"
                  icon={<StethoscopeIcon className="h-3 w-3" />}
                >
                  Pratique
                </Badge>
              ) : (
                <Badge
                  variant="neutral"
                  icon={<BookOpenIcon className="h-3 w-3" />}
                >
                  Théorique
                </Badge>
              )}
            </div>

            {/* Course title */}
            <h3
              className={[
                dense ? 'order-1 text-base sm:text-lg xl:text-sm 2xl:text-base' : 'text-base sm:text-lg',
                'font-bold text-ink-primary leading-snug line-clamp-2 group-hover:text-brand-azure origami-transition',
              ].join(' ')}
            >
              {course.title}
            </h3>

            {/* Teacher name */}
            <p
              className={[
                dense
                  ? 'order-2 mt-[var(--space-2)] text-xs xl:mt-1.5 xl:text-[11px] font-semibold text-ink-secondary truncate'
                  : 'mt-[var(--space-2)] text-xs font-semibold text-ink-secondary truncate',
              ].join(' ')}
            >
              {course.teacherName}
            </p>
          </div>

          {/* Footer: Progress (My Learning ONLY) OR Price/Free/Locked */}
          <div
            className={
              dense
                ? 'pt-0'
                : 'pt-[var(--space-3)] border-t border-line-subtle'
            }
          >
            {showProgress && enrollment?.status === 'access_granted' && progress ? (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-ink-secondary">
                    {progress.percentage}% terminé
                  </span>
                </div>
                <Progress value={progress.percentage} className="h-1.5" />
              </div>
            ) : !isUnlocked ? (
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted">
                  <LockIcon className="h-3.5 w-3.5 shrink-0" />
                  <span>Pas encore débloquable</span>
                </span>
                <span className="text-xs font-bold font-[var(--font-mono)] tabular-nums text-ink-muted">
                  {priceLabel}
                </span>
              </div>
            ) : enrollment?.status === 'pending_admin_approval' ? (
              <div className="flex items-center justify-between gap-2">
                <Badge variant="warning" icon={<ClockIcon className="h-3 w-3" />}>
                  En attente d’approbation
                </Badge>
                <span className="text-xs font-bold font-[var(--font-mono)] tabular-nums text-ink-primary">
                  {priceLabel}
                </span>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-ink-muted">
                  {isTeacher && isPractical ? 'Accès enseignant' : course.academicYear}
                </span>
                <span
                  className={[
                    'text-sm font-bold font-[var(--font-mono)] tabular-nums',
                    course.isFree ? 'text-brand-azure' : 'text-brand-navy',
                  ].join(' ')}
                >
                  {priceLabel}
                </span>
              </div>
            )}
          </div>
        </div>
      </Card>
    </Link>
  );
};
