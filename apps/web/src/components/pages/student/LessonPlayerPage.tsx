'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { Link, useNavigate, useParams } from '@/i18n/navigation';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowsClockwiseIcon,
  CaretLeftIcon,
  CaretRightIcon,
  ChatCircleTextIcon,
  CheckCircleIcon,
  CheckIcon,
  DownloadSimpleIcon,
  FileArrowDownIcon,
  ListChecksIcon,
  PaperPlaneTiltIcon,
  PlayIcon,
} from '@phosphor-icons/react';
import type { LessonProgress } from '@mhq/contracts';
import { StudentShell } from '@/components/layout';
import { ImageLesson } from '@/components/player/ImageLesson';
import { LinkLesson } from '@/components/player/LinkLesson';
import { isImageFileUrl } from '@/components/player/media';
import { VideoLesson } from '@/components/player/VideoLesson';
import { LESSON_TYPE_LABELS, LessonTypeIcon } from '@/components/student/LessonTypeIcon';
import { Alert, Badge, Button, Card, Textarea } from '@/components/ui';
import { Checkbox } from '@/components/ui/shadcn/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/shadcn/dialog';
import { Progress } from '@/components/ui/shadcn/progress';
import { useAuth } from '@/hooks/useAuth';
import {
  askCourseQuestion,
  computeCourseProgress,
  getLessonPlayerData,
  markLessonComplete,
  type CourseSupport,
  type Lesson,
  type LessonPlayerResponse,
} from '@/lib/api';

const STRINGS = {
  fr: {
    openSlides: 'Ouvrir le diaporama dans un nouvel onglet',
    slidesOpenNotice: 'Le diaporama s’ouvrira dans un nouvel onglet.',
    openFile: 'Ouvrir le fichier',
    downloadSheet: 'Télécharger la fiche',
    youtubeOpen: 'Ouvrir la vidéo YouTube',
    videoUnavailable: 'Vidéo non disponible.',
    openQuiz: 'Ouvrir le QCM',
    clinicalKeyPoint: 'Point clé clinique',
    slideCounter: (current: number, total: number) => `Diapositive ${current} / ${total}`,
    courseMaterial: 'Support de cours',
    clinicalNote: 'Remarque clinique : ',
    previousSlide: 'Précédente',
    nextSlide: 'Suivante',
    courseProgress: 'Progression du cours',
    lessonsDone: (done: number, total: number) => `${done} sur ${total} leçons`,
    markLesson: (title: string) => `Marquer « ${title} » comme terminée`,
    backToCourse: 'Retour au cours',
    curriculum: 'Programme',
    curriculumTitle: 'Programme du cours',
    loadErrorTitle: 'Accès à la leçon impossible',
    loadError: 'Impossible de charger cette leçon.',
    notFound: 'Leçon introuvable.',
    retry: 'Réessayer',
    completedBadge: 'Terminée',
    previous: 'Précédent',
    next: 'Suivant',
    markComplete: 'Marquer comme terminé',
    lessonCompleted: 'Leçon terminée',
    completeError: 'Impossible d’enregistrer la progression. Réessayez.',
    supports: 'Supports téléchargeables',
    download: 'Télécharger',
    supportDownloaded: (title: string) => `Support « ${title} » téléchargé.`,
    qna: 'Questions et réponses',
    askLabel: 'Poser une question sur cette leçon',
    askPlaceholder: 'Saisissez votre question pour l’enseignant...',
    askSubmit: 'Publier la question',
    askError: 'Impossible d’envoyer votre question.',
    noQuestions: 'Aucune question posée pour le moment.',
    teacherName: 'Enseignant MedHQ',
    studentName: 'Étudiant MedHQ',
    teacherYear: 'Enseignant',
  },
  ar: {
    openSlides: 'فتح العرض التقديمي في علامة تبويب جديدة',
    slidesOpenNotice: 'سيُفتح العرض التقديمي في علامة تبويب جديدة.',
    openFile: 'فتح الملف',
    downloadSheet: 'تنزيل البطاقة',
    youtubeOpen: 'فتح فيديو يوتيوب',
    videoUnavailable: 'الفيديو غير متوفر.',
    openQuiz: 'فتح الاختبار',
    clinicalKeyPoint: 'نقطة سريرية أساسية',
    slideCounter: (current: number, total: number) => `الشريحة ${current} / ${total}`,
    courseMaterial: 'مادة الدرس',
    clinicalNote: 'ملاحظة سريرية: ',
    previousSlide: 'السابقة',
    nextSlide: 'التالية',
    courseProgress: 'تقدّم الدورة',
    lessonsDone: (done: number, total: number) => `${done} من ${total} دروس`,
    markLesson: (title: string) => `تحديد «${title}» كمكتمل`,
    backToCourse: 'العودة إلى الدورة',
    curriculum: 'البرنامج',
    curriculumTitle: 'برنامج الدورة',
    loadErrorTitle: 'تعذّر الوصول إلى الدرس',
    loadError: 'تعذّر تحميل هذا الدرس.',
    notFound: 'الدرس غير موجود.',
    retry: 'إعادة المحاولة',
    completedBadge: 'مكتمل',
    previous: 'السابق',
    next: 'التالي',
    markComplete: 'تحديد كمكتمل',
    lessonCompleted: 'الدرس مكتمل',
    completeError: 'تعذّر حفظ التقدّم. أعد المحاولة.',
    supports: 'مواد قابلة للتنزيل',
    download: 'تنزيل',
    supportDownloaded: (title: string) => `تم تنزيل «${title}».`,
    qna: 'الأسئلة والأجوبة',
    askLabel: 'اطرح سؤالًا حول هذا الدرس',
    askPlaceholder: 'اكتب سؤالك للأستاذ...',
    askSubmit: 'نشر السؤال',
    askError: 'تعذّر إرسال سؤالك.',
    noQuestions: 'لا توجد أسئلة حتى الآن.',
    teacherName: 'أستاذ MedHQ',
    studentName: 'طالب MedHQ',
    teacherYear: 'أستاذ',
  },
} as const;

/** Player route (spec §9): `/learn/<courseSlug>/<lessonId>`. */
const lessonPath = (courseSlug: string, lessonId: string) =>
  `/learn/${encodeURIComponent(courseSlug)}/${encodeURIComponent(lessonId)}`;

const isUploadedDocumentLesson = (lesson: Lesson): boolean =>
  Boolean(lesson.fileUrl && (lesson.type === 'file' || lesson.type === 'slides'));

export const LessonPlayerPage: React.FC = () => {
  // Route: app/[locale]/learn/[courseSlug]/[lessonId]
  const { courseSlug, lessonId } = useParams<{
    courseSlug: string;
    lessonId: string;
  }>();
  const t = STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
  const navigate = useNavigate();
  const { user } = useAuth();

  const isTeacher = user?.role === 'teacher';
  const studentFullName = user
    ? `${user.firstName} ${user.lastName}`
    : isTeacher
      ? t.teacherName
      : t.studentName;
  const studentAcademicYear = isTeacher
    ? t.teacherYear
    : user?.academicLevel || 'DFASM2 (5e année)';

  const [playerData, setPlayerData] = useState<LessonPlayerResponse | null>(null);
  // The request the last completed load was made for, and its error.
  // Loading is derived: true until a response for the current lesson lands.
  const requestKey = `${courseSlug ?? ''}|${lessonId ?? ''}|${isTeacher ? 'teacher' : 'student'}`;
  const [fetchState, setFetchState] = useState<{
    key: string | null;
    error: string | null;
  }>({ key: null, error: null });
  const [isRefetching, setIsRefetching] = useState(false);
  const isLoading = fetchState.key !== requestKey || isRefetching;
  const error = isLoading ? null : fetchState.error;

  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [downloadedMessage, setDownloadedMessage] = useState<string | null>(null);
  const [mobileCurriculumOpen, setMobileCurriculumOpen] = useState(false);
  const [completeError, setCompleteError] = useState(false);

  // Q&A inside player
  const [questionDraft, setQuestionDraft] = useState('');
  const [qnaSubmitting, setQnaSubmitting] = useState(false);
  const [qnaError, setQnaError] = useState<string | null>(null);

  const fetchLesson = useCallback(async () => {
    if (!courseSlug) return;
    await getLessonPlayerData(courseSlug, lessonId, isTeacher)
      .then((res) => {
        setPlayerData(res);
        setActiveSlideIndex(0);
        setDownloadedMessage(null);
        setCompleteError(false);
        setFetchState({ key: requestKey, error: null });
      })
      .catch((err: unknown) => {
        setFetchState({
          key: requestKey,
          error: err instanceof Error ? err.message : t.loadError,
        });
      })
      .finally(() => {
        setIsRefetching(false);
      });
  }, [courseSlug, lessonId, isTeacher, requestKey, t]);

  const loadLesson = useCallback(async () => {
    if (!courseSlug) return;
    setIsRefetching(true);
    await fetchLesson();
  }, [courseSlug, fetchLesson]);

  useEffect(() => {
    void fetchLesson();
  }, [fetchLesson]);

  /**
   * Optimistic update when completing a lesson (checkbox, button or link
   * lesson). The API never un-completes a lesson (D-32). Resolves to whether
   * the progress was saved.
   */
  const handleOptimisticCompletion = useCallback(
    async (
      targetLessonId: string,
      nextCompleted: boolean,
      advanceIfNext = false
    ): Promise<boolean> => {
      if (!playerData) return false;

      const { course, enrollment, nextLessonId } = playerData;
      const previousIds = enrollment.completedLessonIds;
      const nextSet = new Set(previousIds);
      if (nextCompleted) {
        nextSet.add(targetLessonId);
      } else {
        nextSet.delete(targetLessonId);
      }

      const optimisticIds = Array.from(nextSet);
      const optimisticProgress = computeCourseProgress(
        optimisticIds,
        course.lessonsCount
      ).percentage;

      // Apply optimistic state immediately
      setPlayerData((prev) =>
        prev
          ? {
              ...prev,
              enrollment: {
                ...prev.enrollment,
                completedLessonIds: optimisticIds,
                progressPercent: optimisticProgress,
              },
            }
          : prev
      );

      // Navigate automatically to the next lesson if triggered by completion button or video end
      if (advanceIfNext && nextCompleted && nextLessonId) {
        navigate(lessonPath(course.slug, nextLessonId));
      }

      try {
        const synced = await markLessonComplete(course.id, targetLessonId, nextCompleted);
        setPlayerData((prev) =>
          prev
            ? {
                ...prev,
                enrollment: {
                  ...synced,
                  // The real API's enrollment list carries no lesson IDs:
                  // keep the ones this page already knows about.
                  completedLessonIds: nextCompleted
                    ? Array.from(
                        new Set([
                          ...prev.enrollment.completedLessonIds,
                          ...synced.completedLessonIds,
                        ])
                      )
                    : synced.completedLessonIds,
                },
              }
            : prev
        );
        return true;
      } catch {
        // Revert optimistic update on API failure
        const revertedProgress = computeCourseProgress(
          previousIds,
          course.lessonsCount
        ).percentage;
        setPlayerData((prev) =>
          prev
            ? {
                ...prev,
                enrollment: {
                  ...prev.enrollment,
                  completedLessonIds: previousIds,
                  progressPercent: revertedProgress,
                },
              }
            : prev
        );
        return false;
      }
    },
    [playerData, navigate]
  );

  /** The API completes a video at ≥ 90 % of its duration or at the end (D-36). */
  const handleProgressSaved = useCallback((progress: LessonProgress) => {
    if (!progress.completed) return;
    setPlayerData((prev) => {
      if (!prev || prev.enrollment.completedLessonIds.includes(progress.lessonId)) return prev;
      const completedLessonIds = [...prev.enrollment.completedLessonIds, progress.lessonId];
      return {
        ...prev,
        enrollment: {
          ...prev.enrollment,
          completedLessonIds,
          progressPercent: computeCourseProgress(
            completedLessonIds,
            prev.course.lessonsCount
          ).percentage,
        },
      };
    });
  }, []);

  const handleDownloadTextSupport = (title: string, bodyLines: string[]) => {
    const content = bodyLines.join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${title.toLowerCase().replace(/[^a-z0-9]+/gi, '_')}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setDownloadedMessage(t.supportDownloaded(title));
  };

  const handleDownloadFileLesson = (lesson: Lesson) => {
    if (!lesson.fileMeta) return;
    handleDownloadTextSupport(lesson.fileMeta.name.replace(/\.pdf$/i, ''), [
      `MedHQ — Support pédagogique`,
      `Leçon : ${lesson.title}`,
      `Fichier : ${lesson.fileMeta.name}`,
      '',
      lesson.fileMeta.previewSummary,
      '',
      `Points clés :`,
      ...lesson.fileMeta.highlights.map((h) => `- ${h}`),
    ]);
  };

  const handleDownloadCourseSupport = (support: CourseSupport) => {
    handleDownloadTextSupport(support.title, [
      `MedHQ — Support du cours`,
      `Document : ${support.title}`,
      `Publié par : ${support.uploadedBy}`,
      '',
      support.description,
    ]);
  };

  const handleSubmitQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerData) return;
    setQnaError(null);
    setQnaSubmitting(true);
    try {
      const created = await askCourseQuestion({
        courseId: playerData.course.id,
        lessonId: playerData.activeLesson.id,
        authorName: studentFullName,
        authorYear: studentAcademicYear,
        question: questionDraft,
      });
      setPlayerData((prev) =>
        prev
          ? {
              ...prev,
              course: {
                ...prev.course,
                qna: [created, ...prev.course.qna],
              },
            }
          : prev
      );
      setQuestionDraft('');
    } catch (err) {
      setQnaError(
        err instanceof Error ? err.message : t.askError
      );
    } finally {
      setQnaSubmitting(false);
    }
  };

  const isCompleted =
    playerData?.enrollment.completedLessonIds.includes(
      playerData.activeLesson.id
    ) ?? false;

  const renderLessonContent = (lesson: Lesson) => {
    const articleSections =
      lesson.articleSections ??
      (lesson.articleBody
        ? lesson.articleBody
            .split(/(?=^##\s)/m)
            .map((section) => {
              const [firstLine, ...bodyLines] = section.trim().split(/\r?\n/);
              const hasHeading = firstLine.startsWith('## ');
              const paragraphs = (hasHeading ? bodyLines : [firstLine, ...bodyLines])
                .join('\n')
                .split(/\n{2,}/)
                .map((paragraph) => paragraph.trim())
                .filter(Boolean);
              const pearlIndex = paragraphs.findIndex((paragraph) =>
                paragraph.startsWith('Point clinique :')
              );
              const clinicalPearl =
                pearlIndex >= 0
                  ? paragraphs[pearlIndex].slice('Point clinique :'.length).trim()
                  : undefined;
              return {
                heading: hasHeading ? firstLine.slice(3).trim() : lesson.title,
                paragraphs: paragraphs.filter((_, index) => index !== pearlIndex),
                clinicalPearl,
              };
            })
        : []);

    switch (lesson.type) {
      case 'video':
        return (
          <VideoLesson
            key={lesson.id}
            lessonId={lesson.id}
            title={lesson.title}
            fileUrl={lesson.fileUrl ?? null}
            positionSec={lesson.positionSec ?? 0}
            onProgressSaved={handleProgressSaved}
          />
        );

      case 'article':
        return (
          <div className="max-h-[65vh] min-h-[320px] overflow-y-auto rounded-[var(--radius-xl)] border border-line-subtle bg-surface-primary p-[var(--space-5)] sm:p-[var(--space-6)] flex flex-col gap-[var(--space-5)]">
            {articleSections.map((section) => (
              <div key={section.heading} className="flex flex-col gap-[var(--space-3)]">
                <h3 className="text-lg font-bold text-ink-primary">{section.heading}</h3>
                {section.paragraphs.map((p, idx) => (
                  <p
                    key={idx}
                    className="text-sm sm:text-base text-ink-secondary leading-relaxed max-w-[70ch]"
                  >
                    {p}
                  </p>
                ))}
                {section.clinicalPearl && (
                  <Alert variant="info" title={t.clinicalKeyPoint}>
                    {section.clinicalPearl}
                  </Alert>
                )}
              </div>
            ))}
          </div>
        );

      case 'slides': {
        const slides = lesson.slides || [];
        const activeSlide = slides[activeSlideIndex];
        if (lesson.fileUrl) {
          return (
            <div className="flex flex-col gap-[var(--space-3)]">
              <div className="flex aspect-video items-center justify-center rounded-[var(--radius-xl)] border border-line-subtle bg-surface-deep p-6">
                <div className="text-center text-ink-inverse">
                  <LessonTypeIcon type="slides" className="mx-auto h-10 w-10" />
                  <p className="mt-3 text-sm font-semibold">{lesson.title}</p>
                  <p className="mt-1 text-xs text-ink-inverse-muted">
                    {t.slidesOpenNotice}
                  </p>
                </div>
              </div>
              <a
                href={lesson.fileUrl}
                target="_blank"
                rel="noreferrer"
                className="text-sm font-semibold text-brand-azure hover:underline"
              >
                {t.openSlides}
              </a>
            </div>
          );
        }
        return (
          <div className="flex flex-col gap-[var(--space-4)]">
            {activeSlide && (
              <Card
                variant="layered"
                padding="lg"
                className="min-h-[320px] rounded-[var(--radius-xl)] flex flex-col justify-between gap-[var(--space-5)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-[var(--space-4)]">
                    <Badge variant="info">
                      {t.slideCounter(activeSlideIndex + 1, slides.length)}
                    </Badge>
                    <span className="text-xs text-ink-muted">{t.courseMaterial}</span>
                  </div>

                  <h3 className="text-xl font-bold text-ink-primary mb-[var(--space-4)]">
                    {activeSlide.title}
                  </h3>

                  <ul className="flex flex-col gap-[var(--space-3)]">
                    {activeSlide.points.map((pt) => (
                      <li
                        key={pt}
                        className="flex items-start gap-[var(--space-2)] text-sm sm:text-base text-ink-secondary"
                      >
                        <CheckIcon
                          className="h-4 w-4 text-brand-azure shrink-0 mt-1"
                        />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {activeSlide.note && (
                  <div className="pt-[var(--space-3)] border-t border-line-subtle text-xs text-ink-muted">
                    <span className="font-semibold text-brand-navy">{t.clinicalNote}</span>
                    {activeSlide.note}
                  </div>
                )}
              </Card>
            )}

            <div className="flex items-center justify-between gap-3">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<CaretLeftIcon className="h-4 w-4 rtl:-scale-x-100" />}
                disabled={activeSlideIndex === 0}
                onClick={() => setActiveSlideIndex((prev) => Math.max(0, prev - 1))}
              >
                {t.previousSlide}
              </Button>
              <span className="text-xs font-mono tabular-nums text-ink-muted">
                {activeSlideIndex + 1} / {slides.length}
              </span>
              <Button
                variant="outline"
                size="sm"
                rightIcon={<CaretRightIcon className="h-4 w-4 rtl:-scale-x-100" />}
                disabled={activeSlideIndex >= slides.length - 1}
                onClick={() =>
                  setActiveSlideIndex((prev) => Math.min(slides.length - 1, prev + 1))
                }
              >
                {t.nextSlide}
              </Button>
            </div>
          </div>
        );
      }

      case 'file':
        if (lesson.fileUrl && isImageFileUrl(lesson.fileUrl)) {
          return (
            <ImageLesson
              key={lesson.id}
              lessonId={lesson.id}
              title={lesson.title}
              fileUrl={lesson.fileUrl}
            />
          );
        }
        return (
          <Card variant="layered" padding="lg" className="min-h-[320px] rounded-[var(--radius-xl)] flex flex-col justify-center gap-[var(--space-5)]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[var(--space-4)]">
              <div className="flex items-start gap-[var(--space-3)]">
                <LessonTypeIcon type="file" className="h-8 w-8 text-brand-azure shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-ink-primary">
                    {lesson.fileMeta?.name || lesson.title}
                  </h3>
                  <p className="text-xs text-ink-muted font-mono tabular-nums mt-0.5">
                    {lesson.fileMeta?.format} · {lesson.fileMeta?.sizeLabel}
                  </p>
                </div>
              </div>

              {lesson.fileUrl ? (
                <a
                  href={lesson.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-[var(--radius-md)] bg-brand-navy px-4 text-sm font-semibold text-white hover:bg-brand-azure"
                >
                  <FileArrowDownIcon className="h-4 w-4" />
                  {t.openFile}
                </a>
              ) : (
                <Button
                  variant="primary"
                  size="md"
                  leftIcon={<DownloadSimpleIcon className="h-4 w-4" />}
                  onClick={() => handleDownloadFileLesson(lesson)}
                >
                  {t.downloadSheet}
                </Button>
              )}
            </div>

            {lesson.fileMeta && (
              <div className="pt-[var(--space-4)] border-t border-line-subtle flex flex-col gap-[var(--space-3)]">
                <p className="text-sm text-ink-secondary leading-relaxed">
                  {lesson.fileMeta.previewSummary}
                </p>
                <ul className="flex flex-col gap-2">
                  {lesson.fileMeta.highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-2 text-xs sm:text-sm text-ink-primary"
                    >
                      <CheckCircleIcon className="h-4 w-4 text-brand-azure shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        );

      case 'youtube':
        return (
          <div className="aspect-video w-full overflow-hidden rounded-[var(--radius-xl)] border border-line-subtle bg-surface-deep">
            {lesson.youtubeVideoId ? (
              <iframe
                title={lesson.title}
                src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(lesson.youtubeVideoId)}`}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            ) : lesson.externalUrl ? (
              <a
                href={lesson.externalUrl}
                target="_blank"
                rel="noreferrer"
                className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-ink-inverse"
              >
                <PlayIcon className="h-10 w-10" />
                <span className="text-sm font-semibold">{t.youtubeOpen}</span>
              </a>
            ) : (
              <div className="flex h-full items-center justify-center p-6 text-sm text-ink-inverse-muted">
                {t.videoUnavailable}
              </div>
            )}
          </div>
        );

      case 'link':
        return (
          <LinkLesson
            externalUrl={lesson.externalUrl ?? null}
            completed={isCompleted}
            onMarkComplete={async () => {
              const saved = await handleOptimisticCompletion(lesson.id, true, false);
              if (!saved) throw new Error('progress not saved');
            }}
          />
        );

      case 'qcm':
        return (
          <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 rounded-[var(--radius-xl)] border border-line-subtle bg-surface-deep p-6 text-center text-ink-inverse">
            <LessonTypeIcon type={lesson.type} className="h-10 w-10" />
            <p className="text-base font-semibold">{lesson.title}</p>
            <Link
              to={`/qcm/lesson/${lesson.id}`}
              className="mt-2 inline-flex min-h-10 items-center justify-center rounded-[var(--radius-md)] bg-brand-white px-4 text-sm font-semibold text-brand-navy hover:bg-brand-sky"
            >
              {t.openQuiz}
            </Link>
          </div>
        );
    }
  };

  const progressStats = playerData
    ? computeCourseProgress(
        playerData.enrollment.completedLessonIds,
        playerData.course.lessonsCount
      )
    : { completedCount: 0, totalCount: 0, percentage: 0 };

  const percentLabel = `${progressStats.percentage}%`;
  const progressSummary = `${t.lessonsDone(progressStats.completedCount, progressStats.totalCount)} · ${percentLabel}`;

  const renderChecklistSidebar = () => {
    if (!playerData) return null;
    const { course, enrollment, activeLesson } = playerData;

    return (
      <Card variant="default" padding="none" className="overflow-hidden">
        {/* Progress Header above checklist */}
        <div className="p-[var(--space-4)] border-b border-line-subtle bg-surface-primary">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-bold text-ink-primary">
              {t.courseProgress}
            </span>
            <span className="text-xs font-semibold font-[var(--font-mono)] tabular-nums text-brand-navy">
              {progressSummary}
            </span>
          </div>
          <Progress value={progressStats.percentage} className="h-1.5" />
        </div>

        {/* Checklist grouped by Module */}
        <div className="divide-y divide-line-subtle max-h-[calc(100vh-190px)] overflow-y-auto">
          {course.modules.map((mod) => (
            <div key={mod.id}>
              <div className="px-[var(--space-4)] py-[var(--space-3)] bg-surface-secondary/60 border-b border-line-subtle">
                <p className="text-xs font-bold text-ink-primary leading-snug">
                  {mod.title}
                </p>
              </div>

              <ul className="divide-y divide-line-subtle">
                {mod.lessons.map((les) => {
                  const isActive = les.id === activeLesson.id;
                  const isDone = enrollment.completedLessonIds.includes(les.id);
                  const lessonLinkContent = (
                    <>
                      <LessonTypeIcon
                        type={les.type}
                        className={[
                          'h-4 w-4 shrink-0 mt-0.5',
                          isActive ? 'text-brand-azure' : 'text-ink-muted',
                        ].join(' ')}
                      />
                      <span
                        className={[
                          'text-xs sm:text-sm leading-snug',
                          isActive
                            ? 'font-bold text-brand-navy'
                            : isDone
                              ? 'text-ink-secondary'
                              : 'font-medium text-ink-primary',
                        ].join(' ')}
                      >
                        {les.title}
                      </span>
                    </>
                  );

                  return (
                    <li
                      key={les.id}
                      className={[
                        'flex items-start gap-[var(--space-3)] px-[var(--space-4)] py-[var(--space-3)] origami-transition',
                        isActive ? 'bg-brand-sky/18' : 'hover:bg-surface-secondary/50',
                      ].join(' ')}
                    >
                      <Checkbox
                        checked={isDone}
                        aria-label={t.markLesson(les.title)}
                        disabled={isDone}
                        onCheckedChange={(checked) => {
                          if (checked) void handleOptimisticCompletion(les.id, true, false);
                        }}
                        className="mt-0.5"
                      />

                      {isUploadedDocumentLesson(les) ? (
                        <a
                          href={les.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          onClick={() => setMobileCurriculumOpen(false)}
                          className="flex-1 min-w-0 flex items-start gap-2 text-start"
                        >
                          {lessonLinkContent}
                        </a>
                      ) : (
                        <Link
                          to={lessonPath(course.slug, les.id)}
                          onClick={() => setMobileCurriculumOpen(false)}
                          className="flex-1 min-w-0 flex items-start gap-2 text-start"
                        >
                          {lessonLinkContent}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </Card>
    );
  };

  return (
    <StudentShell
      fullHeightContent
      breadcrumb={
        <div className="flex items-center gap-[var(--space-3)] min-w-0">
          <Link
            to={courseSlug ? `/courses/${encodeURIComponent(courseSlug)}` : '/courses'}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-brand-navy hover:text-brand-azure origami-transition shrink-0"
          >
            <ArrowLeftIcon className="h-4 w-4 rtl:-scale-x-100" />
            <span>{t.backToCourse}</span>
          </Link>
          {playerData && (
            <>
              <span className="hidden sm:inline text-line-default" aria-hidden="true">
                |
              </span>
              <span className="hidden sm:block text-sm font-bold text-ink-primary truncate">
                {playerData.course.title}
              </span>
            </>
          )}
        </div>
      }
      headerAction={
        playerData ? (
          <div className="flex items-center gap-[var(--space-4)] shrink-0">
            <div className="hidden md:flex items-center gap-3 w-[200px]">
              <Progress value={progressStats.percentage} className="h-1.5" />
              <span className="text-xs font-bold font-[var(--font-mono)] tabular-nums text-brand-navy shrink-0">
                {percentLabel}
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
        {isLoading ? (
          <div className="h-[460px] rounded-[var(--radius-md)] bg-surface-primary animate-pulse border border-line-subtle" />
        ) : error || !playerData ? (
          <Alert
            variant="danger"
            title={t.loadErrorTitle}
            action={
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<ArrowsClockwiseIcon className="h-4 w-4" />}
                  onClick={() => void loadLesson()}
                >
                  {t.retry}
                </Button>
                {courseSlug && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => navigate(`/courses/${encodeURIComponent(courseSlug)}`)}
                  >
                    {t.backToCourse}
                  </Button>
                )}
              </div>
            }
          >
            {error || t.notFound}
          </Alert>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-[var(--space-6)] items-start">
            {/* LEFT / MAIN LESSON VIEWPORT */}
            <div className="lg:col-span-8 flex flex-col gap-[var(--space-6)]">
              <Card variant="default" padding="lg">
                {/* Media / Lesson Content */}
                {renderLessonContent(playerData.activeLesson)}

                {/* Lesson Title & Description */}
                <div className="mt-[var(--space-6)] pt-[var(--space-5)] border-t border-line-subtle">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-[var(--space-2)]">
                    <div className="inline-flex items-center gap-2 text-xs font-semibold text-brand-azure">
                      <LessonTypeIcon type={playerData.activeLesson.type} className="h-4 w-4" />
                      <span>{LESSON_TYPE_LABELS[playerData.activeLesson.type]}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-ink-muted font-normal">
                        {playerData.activeModule.title}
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
                    className="text-xl sm:text-2xl font-bold text-ink-primary leading-snug"
                  >
                    {playerData.activeLesson.title}
                  </h1>
                  {playerData.activeLesson.summary && (
                    <p
                      dir="auto"
                      className="mt-[var(--space-2)] whitespace-pre-line text-sm sm:text-base text-ink-secondary leading-relaxed"
                    >
                      {playerData.activeLesson.summary}
                    </p>
                  )}
                </div>

                {/* Previous / Mark as complete / Next controls */}
                <div className="mt-[var(--space-6)] pt-[var(--space-5)] border-t border-line-subtle flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-[var(--space-3)]">
                  <Button
                    variant="outline"
                    size="md"
                    leftIcon={<ArrowLeftIcon className="h-4 w-4 rtl:-scale-x-100" />}
                    disabled={!playerData.previousLessonId}
                    onClick={() => {
                      if (playerData.previousLessonId) {
                        navigate(lessonPath(playerData.course.slug, playerData.previousLessonId));
                      }
                    }}
                  >
                    {t.previous}
                  </Button>

                  <Button
                    variant={isCompleted ? 'secondary' : 'primary'}
                    size="md"
                    leftIcon={<CheckCircleIcon className="h-4 w-4" />}
                    disabled={isCompleted}
                    onClick={() => {
                      setCompleteError(false);
                      void handleOptimisticCompletion(
                        playerData.activeLesson.id,
                        true,
                        true
                      ).then((saved) => setCompleteError(!saved));
                    }}
                  >
                    {isCompleted ? t.lessonCompleted : t.markComplete}
                  </Button>

                  <Button
                    variant="outline"
                    size="md"
                    rightIcon={<ArrowRightIcon className="h-4 w-4 rtl:-scale-x-100" />}
                    disabled={!playerData.nextLessonId}
                    onClick={() => {
                      if (playerData.nextLessonId) {
                        navigate(lessonPath(playerData.course.slug, playerData.nextLessonId));
                      }
                    }}
                  >
                    {t.next}
                  </Button>
                </div>
                {completeError && (
                  <Alert variant="danger" className="mt-[var(--space-3)]">
                    {t.completeError}
                  </Alert>
                )}
              </Card>

              {/* Downloadable Supports */}
              {playerData.course.supports.length > 0 && (
                <Card variant="default" padding="md">
                  <h2 className="text-base font-bold text-ink-primary mb-[var(--space-3)]">
                    {t.supports}
                  </h2>

                  {downloadedMessage && (
                    <Alert variant="success" className="mb-[var(--space-3)] !p-[var(--space-3)] text-xs">
                      {downloadedMessage}
                    </Alert>
                  )}

                  <ul className="divide-y divide-line-subtle">
                    {playerData.course.supports.map((sup) => (
                      <li
                        key={sup.id}
                        className="py-[var(--space-3)] first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <FileArrowDownIcon className="h-4 w-4 text-brand-azure shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-ink-primary truncate">
                              {sup.title}
                            </p>
                            <p className="text-xs text-ink-muted">
                              {sup.format} · {sup.sizeLabel}
                            </p>
                          </div>
                        </div>

                        <Button
                          variant="outline"
                          size="sm"
                          leftIcon={<DownloadSimpleIcon className="h-3.5 w-3.5" />}
                          onClick={() => handleDownloadCourseSupport(sup)}
                        >
                          {t.download}
                        </Button>
                      </li>
                    ))}
                  </ul>
                </Card>
              )}

              {/* Questions & Answers */}
              <Card variant="default" padding="md">
                <div className="flex items-center gap-2 mb-[var(--space-4)]">
                  <ChatCircleTextIcon className="h-5 w-5 text-brand-azure" />
                  <h2 className="text-base font-bold text-ink-primary">
                    {t.qna}
                  </h2>
                </div>

                <form
                  onSubmit={(e) => void handleSubmitQuestion(e)}
                  className="mb-[var(--space-5)] flex flex-col gap-[var(--space-3)]"
                >
                  <Textarea
                    label={t.askLabel}
                    placeholder={t.askPlaceholder}
                    value={questionDraft}
                    onChange={(e) => setQuestionDraft(e.target.value)}
                    error={qnaError || undefined}
                  />
                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      isLoading={qnaSubmitting}
                      leftIcon={<PaperPlaneTiltIcon className="h-3.5 w-3.5" />}
                    >
                      {t.askSubmit}
                    </Button>
                  </div>
                </form>

                {playerData.course.qna.length === 0 ? (
                  <p className="text-sm text-ink-muted">
                    {t.noQuestions}
                  </p>
                ) : (
                  <div className="flex flex-col gap-[var(--space-3)]">
                    {playerData.course.qna.map((item) => (
                      <div
                        key={item.id}
                        className="p-[var(--space-4)] rounded-[var(--radius-sm)] bg-surface-secondary/50 border border-line-subtle flex flex-col gap-[var(--space-2)]"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                          <span className="font-semibold text-ink-primary">
                            {item.authorName} · {item.authorYear}
                          </span>
                          <span>{item.askedAt}</span>
                        </div>
                        <p className="text-sm text-ink-primary">{item.question}</p>

                        {item.answer && (
                          <div className="mt-1 ps-[var(--space-3)] border-s-2 border-brand-azure">
                            <p className="text-xs font-bold text-brand-navy">
                              {item.answer.responderName} · {item.answer.responderRole}
                            </p>
                            <p className="mt-0.5 text-sm text-ink-secondary">
                              {item.answer.content}
                            </p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>

            {/* RIGHT SIDE PANEL: Checklist grouped by module (Desktop) */}
            <aside className="hidden lg:block lg:col-span-4 lg:sticky lg:top-[76px]">
              {renderChecklistSidebar()}
            </aside>
          </div>
        )}

      {/* Mobile Checklist Dialog */}
      <Dialog open={mobileCurriculumOpen} onOpenChange={setMobileCurriculumOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t.curriculumTitle}</DialogTitle>
            <DialogDescription>{playerData?.course.title}</DialogDescription>
          </DialogHeader>
          {renderChecklistSidebar()}
        </DialogContent>
      </Dialog>
    </StudentShell>
  );
};

export default LessonPlayerPage;
