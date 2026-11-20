'use client';

import React, { useState } from 'react';
import { Link } from '@/i18n/navigation';
import { BookOpen, Clock, Lock, Stethoscope } from 'lucide-react';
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
}

export const CourseCard: React.FC<CourseCardProps> = ({
  course,
  enrollment,
  studentAcademicYear,
  showProgress = false,
}) => {
  const { user } = useAuth();
  const [imgError, setImgError] = useState(false);

  const isPractical = course.courseType === 'practical';
  const isTeacher = user?.role === 'teacher';
  const isUnlocked = isCourseUnlockedForYear(course, studentAcademicYear, user?.role);

  const priceLabel = course.isFree
    ? 'Gratuit'
    : `${course.priceAmount} ${course.currency}`;

  const progress = enrollment
    ? computeCourseProgress(enrollment.completedLessonIds, course.lessonsCount)
    : null;

  return (
    <Link
      to={`/courses/${course.id}`}
      className="group block h-full focus-visible:rounded-[var(--radius-md)]"
    >
      <Card
        variant="interactive"
        padding="none"
        className="relative flex flex-col h-full overflow-hidden"
      >
        {!isUnlocked && (
          <div
            className="absolute inset-0 z-10 bg-white/75 backdrop-blur-[2px] flex flex-col items-center justify-center p-[var(--space-5)] text-center"
            aria-label={`Cours pratique non débloquable avant ${course.academicYear}`}
          >
            <Lock
              className="h-7 w-7 text-brand-navy mb-[var(--space-2)]"
              strokeWidth={1.85}
              aria-hidden="true"
            />
            <p className="text-sm font-bold text-ink-primary">
              Pas encore débloquable
            </p>
            <p className="mt-1 text-xs font-medium text-ink-secondary max-w-[230px]">
              Cours pratique réservé au niveau {course.academicYear}
            </p>
          </div>
        )}

        {/* Cover Image */}
        <div className="relative aspect-[16/9] w-full bg-surface-secondary overflow-hidden border-b border-line-subtle">
          {!imgError && course.coverUrl ? (
            <img
              src={resolveAssetUrl(course.coverUrl)}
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
              <Stethoscope className="h-10 w-10" strokeWidth={1.6} aria-hidden="true" />
            </div>
          )}
        </div>

        {/* Card Body — Strictly aligned with Course Card spec */}
        <div className="p-[var(--space-5)] flex-1 flex flex-col justify-between gap-[var(--space-4)]">
          <div>
            {/* Academic module · Academic year + Format badge */}
            <div className="flex flex-wrap items-center justify-between gap-2 mb-[var(--space-2)]">
              <span className="text-xs font-medium text-ink-muted truncate">
                {course.academicModule} · {course.academicYear}
              </span>
              {isPractical ? (
                <Badge
                  variant="info"
                  icon={<Stethoscope className="h-3 w-3" strokeWidth={1.85} />}
                >
                  Pratique
                </Badge>
              ) : (
                <Badge
                  variant="neutral"
                  icon={<BookOpen className="h-3 w-3" strokeWidth={1.85} />}
                >
                  Théorique
                </Badge>
              )}
            </div>

            {/* Course title */}
            <h3 className="text-base sm:text-lg font-bold text-ink-primary leading-snug line-clamp-2 group-hover:text-brand-azure origami-transition">
              {course.title}
            </h3>

            {/* Teacher name */}
            <p className="mt-[var(--space-2)] text-xs font-semibold text-ink-secondary truncate">
              {course.teacherName}
            </p>
          </div>

          {/* Footer: Progress (My Learning ONLY) OR Price/Free/Locked */}
          <div className="pt-[var(--space-3)] border-t border-line-subtle">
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
                  <Lock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.85} />
                  <span>Pas encore débloquable</span>
                </span>
                <span className="text-xs font-bold font-[var(--font-mono)] tabular-nums text-ink-muted">
                  {priceLabel}
                </span>
              </div>
            ) : enrollment?.status === 'pending_admin_approval' ? (
              <div className="flex items-center justify-between gap-2">
                <Badge variant="warning" icon={<Clock className="h-3 w-3" />}>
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
