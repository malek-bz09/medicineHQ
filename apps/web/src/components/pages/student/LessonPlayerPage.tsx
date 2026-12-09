'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowsClockwiseIcon,
  CheckCircleIcon,
  ListChecksIcon,
} from '@phosphor-icons/react';
import type { CourseDetail, LessonContent, LessonProgress, LessonType } from '@mhq/contracts';
import { StudentShell } from '@/components/layout';
import { ArticleLesson } from '@/components/player/ArticleLesson';
import { FileLesson, SlidesLesson } from '@/components/player/DocumentLesson';
import { ImageLesson } from '@/components/player/ImageLesson';
import { LinkLesson } from '@/components/player/LinkLesson';
import { isImageFileUrl } from '@/components/player/media';
import { VideoLesson } from '@/components/player/VideoLesson';
import { YoutubeLesson } from '@/components/player/YoutubeLesson';
import { QcmLessonRunner } from '@/components/qcm/QcmLessonRunner';
import { LessonTypeIcon } from '@/components/student/LessonTypeIcon';
import { Alert, Badge, Button, Card } from '@/components/ui';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/shadcn/dialog';
import { Progress } from '@/components/ui/shadcn/progress';
import { Link, useNavigate, useParams } from '@/i18n/navigation';
import {
  ApiClientError,
  completeLesson,
  getCourseDetail,
  getLesson,
  getMyEnrollments,
  learnLessonPath,
} from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';

const STRINGS = {
  fr: {
    backToCourse: 'Retour au cours',
    curriculum: 'Programme',
    curriculumTitle: 'Programme du cours',
    courseProgress: 'Progression du cours',
    lessonsDone: (done: number, total: number) => `${done} sur ${total} leçons`,
    percent: (value: number) => `${value} %`,
    loadErrorTitle: 'Accès à la leçon impossible',
    loadError: 'Impossible de charger cette leçon.',
    notFound: 'Cette leçon n’existe pas ou ne fait pas partie de ce cours.',
    redirecting: 'Redirection vers la page du cours…',
    retry: 'Réessayer',
    completedBadge: 'Terminée',
    completedLabel: (title: string) => `${title} (terminée)`,
    previous: 'Précédent',
    next: 'Suivant',
    markComplete: 'Marquer comme terminé',
    lessonCompleted: 'Leçon terminée',
    completeError: 'Impossible d’enregistrer la progression. Réessayez.',
    types: {
      video: 'Vidéo',
      youtube: 'Vidéo YouTube',
      article: 'Article',
      slides: 'Diaporama',
      file: 'Fichier',
      link: 'Lien externe',
      qcm: 'QCM',
    } satisfies Record<LessonType, string>,
  },
  ar: {
    backToCourse: 'العودة إلى الدورة',
    curriculum: 'البرنامج',
    curriculumTitle: 'برنامج الدورة',
    courseProgress: 'تقدّم الدورة',
    lessonsDone: (done: number, total: number) => `${done} من ${total} دروس`,
    percent: (value: number) => `${value} %`,
    loadErrorTitle: 'تعذّر الوصول إلى الدرس',
    loadError: 'تعذّر تحميل هذا الدرس.',
    notFound: 'هذا الدرس غير موجود أو لا ينتمي إلى هذه الدورة.',
    redirecting: 'جارٍ التحويل إلى صفحة الدورة…',
    retry: 'إعادة المحاولة',
    completedBadge: 'مكتمل',
    completedLabel: (title: string) => `${title} (مكتمل)`,
    previous: 'السابق',
    next: 'التالي',
    markComplete: 'تحديد كمكتمل',
    lessonCompleted: 'الدرس مكتمل',
    completeError: 'تعذّر حفظ التقدّم. أعد المحاولة.',
    types: {
      video: 'فيديو',
      youtube: 'فيديو يوتيوب',
      article: 'مقال',
      slides: 'عرض تقديمي',
      file: 'ملف',
      link: 'رابط خارجي',
      qcm: 'اختبار',
    } satisfies Record<LessonType, string>,
  },
} as const;

/** Lesson errors that mean "this viewer cannot follow the course": the course page explains why. */
const BACK_TO_COURSE_CODES = new Set([
  'NOT_ENROLLED',
  'YEAR_REQUIRED',
  'PAYMENT_REQUIRED',
  'ACCOUNT_PENDING',
  'ACCOUNT_REFUSED',
  'FORBIDDEN',
]);

/** Refetch interval for lessons with a signed URL (valid 5 minutes, spec §7). */
const SIGNED_URL_REFRESH_MS = 4 * 60_000;

/** Lessons completed with "Mark as complete" (spec §7 Progress); video, link and QCM complete themselves. */
const MANUAL_COMPLETION_TYPES: ReadonlySet<LessonType> = new Set(['article', 'slides', 'file']);

const isNotFound = (error: unknown) =>
  error instanceof ApiClientError && (error.code === 'NOT_FOUND' || error.code === 'VALIDATION');

const shouldRetry = (count: number, error: unknown) =>
  !(error instanceof ApiClientError && error.statusCode < 500) && count < 2;

/**
 * `/learn/[courseSlug]/[lessonId]` (spec §9, #18): the lesson by type with the
 * curriculum on the side (completed ticks), previous / next, and progress
 * saved by each lesson type. A viewer who may not follow the course is sent
 * back to the course page, which shows the reason.
 */
export const LessonPlayerPage: React.FC = () => {
  const { courseSlug = '', lessonId = '' } = useParams<{
    courseSlug: string;
    lessonId: string;
  }>();
  const t = STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [mobileCurriculumOpen, setMobileCurriculumOpen] = useState(false);

  const courseQuery = useQuery({
    queryKey: queryKeys.course(courseSlug),
    queryFn: () => getCourseDetail(courseSlug),
    enabled: Boolean(courseSlug),
    retry: shouldRetry,
  });
  const lessonQuery = useQuery({
    queryKey: queryKeys.lesson(lessonId),
    queryFn: () => getLesson(lessonId),
    enabled: Boolean(lessonId),
    retry: shouldRetry,
    refetchOnWindowFocus: false,
    refetchInterval: (query) => {
      const type = query.state.data?.type;
      return type === 'slides' || type === 'file' ? SIGNED_URL_REFRESH_MS : false;
    },
  });
  const enrollmentsQuery = useQuery({
    queryKey: queryKeys.enrollments,
    queryFn: getMyEnrollments,
  });

  const course = courseQuery.data;
  const lesson = lessonQuery.data;
  const courseId = course?.id ?? '';

  const completionsKey = queryKeys.lessonCompletions(courseId);
  const completionsQuery = useQuery({
    queryKey: completionsKey,
    queryFn: () => [] as string[],
    enabled: Boolean(courseId),
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 30 * 60_000,
  });

  const completedIds = useMemo(() => {
    const ids = new Set(completionsQuery.data ?? []);
    if (lesson?.completed) ids.add(lesson.id);
    return ids;
  }, [completionsQuery.data, lesson]);

  // Remember lessons seen completed, so the sidebar keeps their ticks.
  useEffect(() => {
    if (!courseId || !lesson?.completed) return;
    queryClient.setQueryData<string[]>(queryKeys.lessonCompletions(courseId), (prev = []) =>
      prev.includes(lesson.id) ? prev : [...prev, lesson.id]
    );
  }, [courseId, lesson, queryClient]);

  const lessonErrorCode =
    lessonQuery.error instanceof ApiClientError ? lessonQuery.error.code : null;
  const mustLeave = lessonErrorCode !== null && BACK_TO_COURSE_CODES.has(lessonErrorCode);

  // NOT_ENROLLED (and the other access refusals) → the course page (#18).
  useEffect(() => {
    if (mustLeave && courseSlug) {
      navigate(`/courses/${encodeURIComponent(courseSlug)}`, { replace: true });
    }
  }, [mustLeave, courseSlug, navigate]);

  /** Marks a lesson completed in every cache the player and My learning read. */
  const recordCompletion = (completedLessonId: string) => {
    if (courseId) {
      queryClient.setQueryData<string[]>(queryKeys.lessonCompletions(courseId), (prev = []) =>
        prev.includes(completedLessonId) ? prev : [...prev, completedLessonId]
      );
    }
    queryClient.setQueryData<LessonContent>(queryKeys.lesson(completedLessonId), (prev) =>
      prev ? { ...prev, completed: true } : prev
    );
    void queryClient.invalidateQueries({ queryKey: queryKeys.enrollments });
    void queryClient.invalidateQueries({ queryKey: queryKeys.continueLearning });
  };

  const handleProgressSaved = (progress: LessonProgress) => {
    if (progress.completed && !completedIds.has(progress.lessonId)) {
      recordCompletion(progress.lessonId);
    }
  };

  const completeMutation = useMutation({
    mutationFn: (id: string) => completeLesson(id),
    onSuccess: (progress) => {
      if (progress.completed) recordCompletion(progress.lessonId);
    },
  });

  const ordered = useMemo(
    () =>
      (course?.modules ?? []).flatMap((module) =>
        module.lessons.map((item) => ({ module, lesson: item }))
      ),
    [course]
  );
  const activeIndex = ordered.findIndex((item) => item.lesson.id === lessonId);
  const activeEntry = activeIndex >= 0 ? ordered[activeIndex] : null;
  const previousLessonId = activeIndex > 0 ? ordered[activeIndex - 1]?.lesson.id : undefined;
  const nextLessonId =
    activeIndex >= 0 && activeIndex < ordered.length - 1
      ? ordered[activeIndex + 1]?.lesson.id
      : undefined;

  const totalLessons = ordered.length;
  const enrollment = enrollmentsQuery.data?.find((item) => item.course.id === courseId);
  const completedCount = Math.min(
    totalLessons,
    Math.max(enrollment?.progress.completedLessons ?? 0, completedIds.size)
  );
  const percent = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

  const isLoading = courseQuery.isPending || lessonQuery.isPending || mustLeave;
  const notFound =
    isNotFound(courseQuery.error) ||
    isNotFound(lessonQuery.error) ||
    Boolean(course && lesson && (lesson.courseId !== course.id || !activeEntry));
  const loadError = !mustLeave && (courseQuery.error ?? lessonQuery.error);

  const isCompleted = lesson ? completedIds.has(lesson.id) : false;
  const coursePath = `/courses/${encodeURIComponent(courseSlug)}`;

  const renderLessonContent = (content: LessonContent) => {
    switch (content.type) {
      case 'youtube':
        return (
          <YoutubeLesson
            key={content.id}
            lessonId={content.id}
            title={content.title}
            videoId={content.youtubeVideoId}
            positionSec={content.positionSec}
            durationSec={content.durationSec}
            onProgressSaved={handleProgressSaved}
          />
        );
      case 'video':
        return (
          <VideoLesson
            key={content.id}
            lessonId={content.id}
            title={content.title}
            fileUrl={content.fileUrl}
            positionSec={content.positionSec}
            onProgressSaved={handleProgressSaved}
          />
        );
      case 'article':
        return <ArticleLesson key={content.id} body={content.articleBody} />;
      case 'slides':
        return <SlidesLesson key={content.id} title={content.title} fileUrl={content.fileUrl} />;
      case 'file':
        if (content.fileUrl && isImageFileUrl(content.fileUrl)) {
          return (
            <ImageLesson
              key={content.id}
              lessonId={content.id}
              title={content.title}
              fileUrl={content.fileUrl}
            />
          );
        }
        return <FileLesson key={content.id} title={content.title} fileUrl={content.fileUrl} />;
      case 'link':
        return (
          <LinkLesson
            key={content.id}
            externalUrl={content.externalUrl}
            completed={isCompleted}
            onMarkComplete={async () => {
              await completeMutation.mutateAsync(content.id);
            }}
          />
        );
      case 'qcm':
        return (
          <QcmLessonRunner
            key={content.id}
            lesson={content}
            onAttemptSubmitted={() => recordCompletion(content.id)}
            onReload={() => void lessonQuery.refetch()}
          />
        );
    }
  };

  const renderCurriculum = (course: CourseDetail) => (
    <Card variant="default" padding="none" className="overflow-hidden">
      <div className="border-b border-line-subtle bg-surface-primary p-[var(--space-4)]">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-ink-primary">{t.courseProgress}</span>
          <span className="text-xs font-semibold tabular-nums text-brand-navy">
            {t.lessonsDone(completedCount, totalLessons)}
          </span>
        </div>
        <Progress value={percent} className="h-1.5" />
      </div>

      <nav
        aria-label={t.curriculumTitle}
        className="max-h-[calc(100vh-190px)] divide-y divide-line-subtle overflow-y-auto"
      >
        {course.modules.map((module) => (
          <div key={module.id}>
            <p
              dir="auto"
              className="border-b border-line-subtle bg-surface-secondary/60 px-[var(--space-4)] py-[var(--space-3)] text-xs font-bold leading-snug text-ink-primary"
            >
              {module.title}
            </p>
            <ul className="divide-y divide-line-subtle">
              {module.lessons.map((item) => {
                const isActive = item.id === lessonId;
                const isDone = completedIds.has(item.id);
                return (
                  <li key={item.id}>
                    <Link
                      to={learnLessonPath(courseSlug, item.id)}
                      onClick={() => setMobileCurriculumOpen(false)}
                      aria-current={isActive ? 'page' : undefined}
                      aria-label={isDone ? t.completedLabel(item.title) : undefined}
                      className={[
                        'flex items-start gap-[var(--space-3)] px-[var(--space-4)] py-[var(--space-3)] text-start origami-transition',
                        isActive ? 'bg-brand-sky/18' : 'hover:bg-surface-secondary/50',
                      ].join(' ')}
                    >
                      {isDone ? (
                        <CheckCircleIcon
                          weight="fill"
                          aria-hidden="true"
                          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-semantic-success-text)]"
                        />
                      ) : (
                        <LessonTypeIcon
                          type={item.type}
                          className={[
                            'mt-0.5 h-4 w-4 shrink-0',
                            isActive ? 'text-brand-azure' : 'text-ink-muted',
                          ].join(' ')}
                        />
                      )}
                      <span
                        dir="auto"
                        className={[
                          'text-xs leading-snug sm:text-sm',
                          isActive
                            ? 'font-bold text-brand-navy'
                            : isDone
                              ? 'text-ink-secondary'
                              : 'font-medium text-ink-primary',
                        ].join(' ')}
                      >
                        {item.title}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </Card>
  );

  let body: React.ReactNode;
  if (isLoading && !loadError) {
    body = (
      <div
        aria-busy="true"
        aria-label={mustLeave ? t.redirecting : undefined}
        className="h-[460px] animate-pulse rounded-[var(--radius-md)] border border-line-subtle bg-surface-primary"
      />
    );
  } else if (notFound || loadError || !course || !lesson || !activeEntry) {
    body = (
      <Alert
        variant="danger"
        title={t.loadErrorTitle}
        action={
          <div className="flex flex-wrap items-center gap-2">
            {!notFound && (
              <Button
                variant="outline"
                size="sm"
                leftIcon={<ArrowsClockwiseIcon className="h-4 w-4" />}
                onClick={() => {
                  void courseQuery.refetch();
                  void lessonQuery.refetch();
                }}
              >
                {t.retry}
              </Button>
            )}
            <Button variant="primary" size="sm" onClick={() => navigate(coursePath)}>
              {t.backToCourse}
            </Button>
          </div>
        }
      >
        {notFound ? t.notFound : t.loadError}
      </Alert>
    );
  } else {
    const description =
      (lesson.type === 'video' || lesson.type === 'link') && lesson.description
        ? lesson.description
        : null;
    const showMarkComplete = MANUAL_COMPLETION_TYPES.has(lesson.type);

    body = (
      <div className="grid grid-cols-1 items-start gap-[var(--space-6)] lg:grid-cols-12">
        <div className="flex flex-col gap-[var(--space-6)] lg:col-span-8">
          <Card variant="default" padding="lg">
            {renderLessonContent(lesson)}

            <div className="mt-[var(--space-6)] border-t border-line-subtle pt-[var(--space-5)]">
              <div className="mb-[var(--space-2)] flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-brand-azure">
                  <LessonTypeIcon type={lesson.type} className="h-4 w-4" />
                  <span>{t.types[lesson.type]}</span>
                  <span aria-hidden="true">·</span>
                  <span dir="auto" className="font-normal text-ink-muted">
                    {activeEntry.module.title}
                  </span>
                </div>
                {isCompleted && (
                  <Badge variant="success" icon={<CheckCircleIcon className="h-3.5 w-3.5" />}>
                    {t.completedBadge}
                  </Badge>
                )}
              </div>
              <h1
                dir="auto"
                className="text-xl font-bold leading-snug text-ink-primary sm:text-2xl"
              >
                {lesson.title}
              </h1>
              {description && (
                <p
                  dir="auto"
                  className="mt-[var(--space-2)] whitespace-pre-line text-sm leading-relaxed text-ink-secondary sm:text-base"
                >
                  {description}
                </p>
              )}
            </div>

            <div className="mt-[var(--space-6)] flex flex-col items-stretch justify-between gap-[var(--space-3)] border-t border-line-subtle pt-[var(--space-5)] sm:flex-row sm:items-center">
              <Button
                variant="outline"
                size="md"
                leftIcon={<ArrowLeftIcon className="h-4 w-4 rtl:rotate-180" />}
                disabled={!previousLessonId}
                onClick={() => {
                  if (previousLessonId) navigate(learnLessonPath(courseSlug, previousLessonId));
                }}
              >
                {t.previous}
              </Button>

              {showMarkComplete && (
                <Button
                  variant={isCompleted ? 'secondary' : 'primary'}
                  size="md"
                  leftIcon={<CheckCircleIcon className="h-4 w-4" />}
                  disabled={isCompleted}
                  isLoading={completeMutation.isPending}
                  onClick={() => completeMutation.mutate(lesson.id)}
                >
                  {isCompleted ? t.lessonCompleted : t.markComplete}
                </Button>
              )}

              <Button
                variant={isCompleted && nextLessonId ? 'primary' : 'outline'}
                size="md"
                rightIcon={<ArrowRightIcon className="h-4 w-4 rtl:rotate-180" />}
                disabled={!nextLessonId}
                onClick={() => {
                  if (nextLessonId) navigate(learnLessonPath(courseSlug, nextLessonId));
                }}
              >
                {t.next}
              </Button>
            </div>
            {completeMutation.isError && lesson.type !== 'link' && (
              <Alert variant="danger" className="mt-[var(--space-3)]">
                {t.completeError}
              </Alert>
            )}
          </Card>
        </div>

        <aside className="hidden lg:sticky lg:top-[76px] lg:col-span-4 lg:block">
          {renderCurriculum(course)}
        </aside>
      </div>
    );
  }

  return (
    <StudentShell
      fullHeightContent
      breadcrumb={
        <div className="flex min-w-0 items-center gap-[var(--space-3)]">
          <Link
            to={coursePath}
            className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-brand-navy origami-transition hover:text-brand-azure sm:text-sm"
          >
            <ArrowLeftIcon className="h-4 w-4 rtl:rotate-180" />
            <span>{t.backToCourse}</span>
          </Link>
          {course && (
            <>
              <span className="hidden text-line-default sm:inline" aria-hidden="true">
                |
              </span>
              <span dir="auto" className="hidden truncate text-sm font-bold text-ink-primary sm:block">
                {course.title}
              </span>
            </>
          )}
        </div>
      }
      headerAction={
        course ? (
          <div className="flex shrink-0 items-center gap-[var(--space-4)]">
            <div className="hidden w-[200px] items-center gap-3 md:flex">
              <Progress value={percent} className="h-1.5" />
              <span className="shrink-0 text-xs font-bold tabular-nums text-brand-navy">
                {t.percent(percent)}
              </span>
            </div>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<ListChecksIcon className="h-4 w-4" />}
              onClick={() => setMobileCurriculumOpen(true)}
              className="lg:hidden"
            >
              {t.curriculum}
            </Button>
          </div>
        ) : undefined
      }
    >
      {body}

      <Dialog open={mobileCurriculumOpen} onOpenChange={setMobileCurriculumOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t.curriculumTitle}</DialogTitle>
            <DialogDescription dir="auto">{course?.title}</DialogDescription>
          </DialogHeader>
          {course && renderCurriculum(course)}
        </DialogContent>
      </Dialog>
    </StudentShell>
  );
};

export default LessonPlayerPage;
