'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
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
  PauseIcon,
  PlayIcon,
} from '@phosphor-icons/react';
import { resolveAssetUrl } from '@/assets/media';
import { StudentShell } from '@/components/layout';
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

const OPEN_SLIDES_LABEL = 'Ouvrir le diaporama dans un nouvel onglet';
const LESSON_PLAYER_LABELS = {
  slidesOpenNotice: 'Le diaporama s’ouvrira dans un nouvel onglet.',
  openPdf: 'Ouvrir le PDF',
  youtubeOpen: 'Ouvrir la vidéo YouTube',
  videoUnavailable: 'Vidéo non disponible.',
  openQuiz: 'Ouvrir le QCM',
  openLink: 'Ouvrir le lien',
};

const isUploadedDocumentLesson = (lesson: Lesson): boolean =>
  Boolean(lesson.fileUrl && (lesson.type === 'file' || lesson.type === 'slides'));

export const LessonPlayerPage: React.FC = () => {
  const { courseId, lessonId } = useParams<{
    courseId: string;
    lessonId?: string;
  }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const isTeacher = user?.role === 'teacher';
  const studentFullName = user
    ? `${user.firstName} ${user.lastName}`
    : isTeacher
      ? 'Enseignant MedHQ'
      : 'Étudiant MedHQ';
  const studentAcademicYear = isTeacher
    ? 'Enseignant'
    : user?.academicLevel || 'DFASM2 (5e année)';

  const [playerData, setPlayerData] = useState<LessonPlayerResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Interactive viewer states per lesson type
  const [isPlayingVideo, setIsPlayingVideo] = useState(false);
  const [videoPercent, setVideoPercent] = useState(18);
  const videoCompletedRef = useRef(false);

  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [downloadedMessage, setDownloadedMessage] = useState<string | null>(null);
  const [mobileCurriculumOpen, setMobileCurriculumOpen] = useState(false);

  // Q&A inside player
  const [questionDraft, setQuestionDraft] = useState('');
  const [qnaSubmitting, setQnaSubmitting] = useState(false);
  const [qnaError, setQnaError] = useState<string | null>(null);

  const loadLesson = useCallback(async () => {
    if (!courseId) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await getLessonPlayerData(courseId, lessonId, isTeacher);
      setPlayerData(res);
      setActiveSlideIndex(0);
      setIsPlayingVideo(false);
      setVideoPercent(18);
      videoCompletedRef.current = false;
      setDownloadedMessage(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Impossible de charger cette leçon.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [courseId, lessonId, isTeacher]);

  useEffect(() => {
    void loadLesson();
  }, [loadLesson]);

  /**
   * Optimistic update for completing/uncompleting a lesson (manual checkbox or auto-advance).
   */
  const handleOptimisticCompletion = useCallback(
    async (targetLessonId: string, nextCompleted: boolean, advanceIfNext = false) => {
      if (!playerData) return;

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
        navigate(`/courses/${course.slug}/learn/${nextLessonId}`);
      }

      try {
        const synced = await markLessonComplete(course.id, targetLessonId, nextCompleted);
        setPlayerData((prev) =>
          prev ? { ...prev, enrollment: synced } : prev
        );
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
      }
    },
    [playerData, navigate]
  );

  // Simulate video playback and auto-complete when reaching 100%
  useEffect(() => {
    if (!isPlayingVideo) return;
    const timer = window.setInterval(() => {
      setVideoPercent((prev) => (prev >= 100 ? 100 : prev + 5));
    }, 600);
    return () => window.clearInterval(timer);
  }, [isPlayingVideo]);

  useEffect(() => {
    if (
      videoPercent >= 100 &&
      isPlayingVideo &&
      playerData?.activeLesson.type === 'video' &&
      !videoCompletedRef.current
    ) {
      videoCompletedRef.current = true;
      setIsPlayingVideo(false);
      void handleOptimisticCompletion(playerData.activeLesson.id, true, true);
    }
  }, [videoPercent, isPlayingVideo, playerData, handleOptimisticCompletion]);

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
    setDownloadedMessage(`Support « ${title} » téléchargé.`);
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
        err instanceof Error ? err.message : 'Impossible d’envoyer votre question.'
      );
    } finally {
      setQnaSubmitting(false);
    }
  };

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
          <div className="flex flex-col gap-[var(--space-5)]">
            <div className="relative aspect-video w-full rounded-[var(--radius-xl)] overflow-hidden bg-surface-deep border border-line-subtle shadow-[var(--shadow-soft)]">
              {lesson.fileUrl ? (
                <video
                  src={lesson.fileUrl}
                  controls
                  preload="metadata"
                  className="h-full w-full object-contain"
                  onLoadedMetadata={(event) => {
                    if (lesson.positionSec) {
                      event.currentTarget.currentTime = lesson.positionSec;
                    }
                  }}
                  onTimeUpdate={(event) => {
                    const { currentTime, duration } = event.currentTarget;
                    if (Number.isFinite(duration) && duration > 0) {
                      setVideoPercent(Math.floor((currentTime / duration) * 100));
                    }
                  }}
                  onEnded={() => {
                    if (!videoCompletedRef.current && playerData) {
                      videoCompletedRef.current = true;
                      void handleOptimisticCompletion(
                        lesson.id,
                        true,
                        true
                      );
                    }
                  }}
                />
              ) : (
                <>
              <img
                src={resolveAssetUrl(playerData?.course.coverUrl)}
                alt={lesson.title}
                loading="eager"
                decoding="async"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover opacity-35"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-surface-deepest/95 via-brand-navy/65 to-brand-navy/35"
              />

              <div className="absolute inset-0 flex flex-col items-center justify-center p-[var(--space-6)] text-center">
                <button
                  type="button"
                  onClick={() => setIsPlayingVideo((prev) => !prev)}
                  aria-label={isPlayingVideo ? 'Mettre en pause' : 'Lire la vidéo'}
                  className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-brand-white text-brand-navy shadow-[var(--shadow-elevated)] hover:scale-105 transition-transform cursor-pointer"
                >
                  {isPlayingVideo ? (
                    <PauseIcon className="h-7 w-7" />
                  ) : (
                    <PlayIcon className="h-7 w-7 translate-x-0.5" />
                  )}
                </button>
                <p className="mt-[var(--space-3)] text-sm font-semibold text-ink-inverse max-w-md">
                  {lesson.title}
                </p>
                <span className="mt-1 text-xs font-mono tabular-nums text-brand-sky">
                  {lesson.videoDurationLabel || `${lesson.durationMinutes} min`}
                </span>
              </div>

              {/* Scrubber Bar */}
              <div className="absolute bottom-0 inset-x-0 px-[var(--space-4)] py-[var(--space-3)] bg-surface-deepest/80 backdrop-blur-sm flex items-center gap-[var(--space-3)]">
                <button
                  type="button"
                  onClick={() => setIsPlayingVideo((prev) => !prev)}
                  className="text-ink-inverse hover:text-brand-sky cursor-pointer"
                  aria-label={isPlayingVideo ? 'Pause' : 'Lecture'}
                >
                  {isPlayingVideo ? (
                    <PauseIcon className="h-4 w-4" />
                  ) : (
                    <PlayIcon className="h-4 w-4" />
                  )}
                </button>
                <div
                  className="flex-1 h-2 rounded-full bg-brand-white/20 overflow-hidden cursor-pointer"
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const pct = Math.round(((e.clientX - rect.left) / rect.width) * 100);
                    const clamped = Math.max(0, Math.min(100, pct));
                    setVideoPercent(clamped);
                    if (clamped >= 100 && playerData && !videoCompletedRef.current) {
                      videoCompletedRef.current = true;
                      setIsPlayingVideo(false);
                      void handleOptimisticCompletion(playerData.activeLesson.id, true, true);
                    }
                  }}
                >
                  <div
                    className="h-full bg-brand-sky transition-all duration-200"
                    style={{ width: `${videoPercent}%` }}
                  />
                </div>
                <span className="text-xs font-mono tabular-nums text-ink-inverse-muted">
                  {videoPercent}%
                </span>
              </div>
                </>
              )}
            </div>

            {lesson.videoChapters && lesson.videoChapters.length > 0 && (
              <Card variant="layered" padding="md">
                <h3 className="text-sm font-bold text-ink-primary mb-[var(--space-3)]">
                  Chapitres de la vidéo
                </h3>
                <ul className="flex flex-col gap-[var(--space-2)]">
                  {lesson.videoChapters.map((chap, idx) => (
                    <li key={chap.time}>
                      <button
                        type="button"
                        onClick={() => {
                          setVideoPercent(Math.min(90, (idx + 1) * 28));
                          setIsPlayingVideo(true);
                        }}
                        className="w-full flex items-center gap-[var(--space-3)] px-[var(--space-3)] py-[var(--space-2)] rounded-[var(--radius-sm)] bg-surface-primary border border-line-subtle hover:border-brand-azure text-left origami-transition cursor-pointer"
                      >
                        <span className="text-xs font-bold font-[var(--font-mono)] tabular-nums text-brand-azure">
                          {chap.time}
                        </span>
                        <span className="text-sm font-medium text-ink-primary">
                          {chap.title}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </div>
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
                  <Alert variant="info" title="Point clé clinique">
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
                    {LESSON_PLAYER_LABELS.slidesOpenNotice}
                  </p>
                </div>
              </div>
              <a
                href={lesson.fileUrl}
                target="_blank"
                rel="noreferrer"
                className="text-sm font-semibold text-brand-azure hover:underline"
              >
                {OPEN_SLIDES_LABEL}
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
                      Diapositive {activeSlideIndex + 1} / {slides.length}
                    </Badge>
                    <span className="text-xs text-ink-muted">Support de cours</span>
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
                    <span className="font-semibold text-brand-navy">Remarque clinique : </span>
                    {activeSlide.note}
                  </div>
                )}
              </Card>
            )}

            <div className="flex items-center justify-between gap-3">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<CaretLeftIcon className="h-4 w-4" />}
                disabled={activeSlideIndex === 0}
                onClick={() => setActiveSlideIndex((prev) => Math.max(0, prev - 1))}
              >
                Précédente
              </Button>
              <span className="text-xs font-mono tabular-nums text-ink-muted">
                {activeSlideIndex + 1} / {slides.length}
              </span>
              <Button
                variant="outline"
                size="sm"
                rightIcon={<CaretRightIcon className="h-4 w-4" />}
                disabled={activeSlideIndex >= slides.length - 1}
                onClick={() =>
                  setActiveSlideIndex((prev) => Math.min(slides.length - 1, prev + 1))
                }
              >
                Suivante
              </Button>
            </div>
          </div>
        );
      }

      case 'file':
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
                  {LESSON_PLAYER_LABELS.openPdf}
                </a>
              ) : (
                <Button
                  variant="primary"
                  size="md"
                  leftIcon={<DownloadSimpleIcon className="h-4 w-4" />}
                  onClick={() => handleDownloadFileLesson(lesson)}
                >
                  Télécharger la fiche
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
                <span className="text-sm font-semibold">{LESSON_PLAYER_LABELS.youtubeOpen}</span>
              </a>
            ) : (
              <div className="flex h-full items-center justify-center p-6 text-sm text-ink-inverse-muted">
                {LESSON_PLAYER_LABELS.videoUnavailable}
              </div>
            )}
          </div>
        );

      case 'link':
      case 'qcm':
        return (
          <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 rounded-[var(--radius-xl)] border border-line-subtle bg-surface-deep p-6 text-center text-ink-inverse">
            <LessonTypeIcon type={lesson.type} className="h-10 w-10" />
            <p className="text-base font-semibold">{lesson.title}</p>
            <p className="max-w-xl text-sm text-ink-inverse-muted">{lesson.summary}</p>
            {lesson.externalUrl && (
              <a
                href={lesson.externalUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex min-h-10 items-center justify-center rounded-[var(--radius-md)] bg-brand-white px-4 text-sm font-semibold text-brand-navy hover:bg-brand-sky"
              >
                {lesson.type === 'qcm'
                  ? LESSON_PLAYER_LABELS.openQuiz
                  : LESSON_PLAYER_LABELS.openLink}
              </a>
            )}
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

  const renderChecklistSidebar = () => {
    if (!playerData) return null;
    const { course, enrollment, activeLesson } = playerData;

    return (
      <Card variant="default" padding="none" className="overflow-hidden">
        {/* Progress Header above checklist */}
        <div className="p-[var(--space-4)] border-b border-line-subtle bg-surface-primary">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-bold text-ink-primary">
              Progression du cours
            </span>
            <span className="text-xs font-semibold font-[var(--font-mono)] tabular-nums text-brand-navy">
              {progressStats.completedCount} sur {progressStats.totalCount} leçons ·{' '}
              {progressStats.percentage}%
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
                        aria-label={`Marquer « ${les.title} » comme terminée`}
                        onCheckedChange={(checked) => {
                          void handleOptimisticCompletion(les.id, Boolean(checked), false);
                        }}
                        className="mt-0.5"
                      />

                      {isUploadedDocumentLesson(les) ? (
                        <a
                          href={les.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          onClick={() => setMobileCurriculumOpen(false)}
                          className="flex-1 min-w-0 flex items-start gap-2 text-left"
                        >
                          {lessonLinkContent}
                        </a>
                      ) : (
                        <Link
                          to={`/courses/${course.slug}/learn/${les.id}`}
                          onClick={() => setMobileCurriculumOpen(false)}
                          className="flex-1 min-w-0 flex items-start gap-2 text-left"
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

  const isCompleted =
    playerData?.enrollment.completedLessonIds.includes(
      playerData.activeLesson.id
    ) ?? false;

  return (
    <StudentShell
      fullHeightContent
      breadcrumb={
        <div className="flex items-center gap-[var(--space-3)] min-w-0">
          <Link
            to={courseId ? `/courses/${courseId}` : '/courses'}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-brand-navy hover:text-brand-azure origami-transition shrink-0"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            <span>Retour au cours</span>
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
                {progressStats.percentage}%
              </span>
            </div>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<ListChecksIcon className="h-4 w-4" />}
              onClick={() => setMobileCurriculumOpen(true)}
              className="lg:hidden"
            >
              Programme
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
            title="Accès à la leçon impossible"
            action={
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<ArrowsClockwiseIcon className="h-4 w-4" />}
                  onClick={() => void loadLesson()}
                >
                  Réessayer
                </Button>
                {courseId && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => navigate(`/courses/${courseId}`)}
                  >
                    Retour au cours
                  </Button>
                )}
              </div>
            }
          >
            {error || 'Leçon introuvable.'}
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
                        Terminée
                      </Badge>
                    )}
                  </div>

                  <h1 className="text-xl sm:text-2xl font-bold text-ink-primary leading-snug">
                    {playerData.activeLesson.title}
                  </h1>
                  <p className="mt-[var(--space-2)] text-sm sm:text-base text-ink-secondary leading-relaxed">
                    {playerData.activeLesson.summary}
                  </p>
                </div>

                {/* Previous / Mark as complete / Next controls */}
                <div className="mt-[var(--space-6)] pt-[var(--space-5)] border-t border-line-subtle flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-[var(--space-3)]">
                  <Button
                    variant="outline"
                    size="md"
                    leftIcon={<ArrowLeftIcon className="h-4 w-4" />}
                    disabled={!playerData.previousLessonId}
                    onClick={() => {
                      if (playerData.previousLessonId) {
                        navigate(
                          `/courses/${playerData.course.slug}/learn/${playerData.previousLessonId}`
                        );
                      }
                    }}
                  >
                    Précédent
                  </Button>

                  <Button
                    variant={isCompleted ? 'secondary' : 'primary'}
                    size="md"
                    leftIcon={<CheckCircleIcon className="h-4 w-4" />}
                    onClick={() => {
                      if (!isCompleted) {
                        void handleOptimisticCompletion(
                          playerData.activeLesson.id,
                          true,
                          true
                        );
                      } else {
                        void handleOptimisticCompletion(
                          playerData.activeLesson.id,
                          false,
                          false
                        );
                      }
                    }}
                  >
                    {isCompleted ? 'Leçon terminée' : 'Marquer comme terminé'}
                  </Button>

                  <Button
                    variant="outline"
                    size="md"
                    rightIcon={<ArrowRightIcon className="h-4 w-4" />}
                    disabled={!playerData.nextLessonId}
                    onClick={() => {
                      if (playerData.nextLessonId) {
                        navigate(
                          `/courses/${playerData.course.slug}/learn/${playerData.nextLessonId}`
                        );
                      }
                    }}
                  >
                    Suivant
                  </Button>
                </div>
              </Card>

              {/* Downloadable Supports */}
              {playerData.course.supports.length > 0 && (
                <Card variant="default" padding="md">
                  <h2 className="text-base font-bold text-ink-primary mb-[var(--space-3)]">
                    Supports téléchargeables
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
                          Télécharger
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
                    Questions et réponses
                  </h2>
                </div>

                <form
                  onSubmit={(e) => void handleSubmitQuestion(e)}
                  className="mb-[var(--space-5)] flex flex-col gap-[var(--space-3)]"
                >
                  <Textarea
                    label="Poser une question sur cette leçon"
                    placeholder="Saisissez votre question pour l’enseignant..."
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
                      Publier la question
                    </Button>
                  </div>
                </form>

                {playerData.course.qna.length === 0 ? (
                  <p className="text-sm text-ink-muted">
                    Aucune question posée pour le moment.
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
                          <div className="mt-1 pl-[var(--space-3)] border-l-2 border-brand-azure">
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
            <DialogTitle>Programme du cours</DialogTitle>
            <DialogDescription>{playerData?.course.title}</DialogDescription>
          </DialogHeader>
          {renderChecklistSidebar()}
        </DialogContent>
      </Dialog>
    </StudentShell>
  );
};

export default LessonPlayerPage;
