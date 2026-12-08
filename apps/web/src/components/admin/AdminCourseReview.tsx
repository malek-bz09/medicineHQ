'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeftIcon,
  ArrowSquareOutIcon,
  CaretDownIcon,
  CheckCircleIcon,
  CheckIcon,
  CircleIcon,
  EyeSlashIcon,
  FileTextIcon,
  XIcon,
} from '@phosphor-icons/react';
import type {
  AdminCourseDetail,
  AdminCourseLesson,
  CourseCategory,
  CourseDecision,
  CourseFormat,
  FieldList,
  LessonType,
  QcmForAuthor,
} from '@mhq/contracts';
import { Alert, Badge, Button, Card } from '@/components/ui';
import { isImageFileUrl, linkHostname } from '@/components/player/media';
import { Link } from '@/i18n/navigation';
import { queryKeys } from '@/lib/query-keys';
import { apiRequest } from '@/services/apiClient';
import { formatAdminDate } from './adminAccountStrings';
import {
  COURSE_STATUS_LABELS,
  CommentDialog,
  courseStatusVariant,
  errorStatus,
  QueueError,
  refreshAdminStats,
  type AdminLocale,
} from './adminReviewShared';

const STRINGS = {
  fr: {
    back: 'Retour aux cours',
    loading: 'Chargement du cours…',
    loadError: 'Impossible de charger ce cours.',
    notFound: 'Ce cours est introuvable.',
    author: 'Auteur',
    source: 'Origine',
    sourceTeacher: 'Enseignant',
    sourceImport: 'Import YouTube',
    field: 'Filière',
    category: 'Catégorie',
    format: 'Format',
    year: 'Année d’études',
    allYears: 'Toutes',
    yearLabel: 'année',
    price: 'Prix',
    free: 'Gratuit',
    currency: 'DA',
    submittedAt: 'Soumis le',
    publishedAt: 'Publié le',
    updatedAt: 'Modifié le',
    description: 'Description',
    objectives: 'Objectifs',
    curriculum: 'Programme',
    lessons: 'leçons',
    noLessons: 'Ce module ne contient aucune leçon.',
    history: 'Historique des décisions',
    noHistory: 'Aucune décision pour l’instant.',
    publish: 'Publier',
    republish: 'Republier',
    refuse: 'Refuser',
    unpublish: 'Dépublier',
    refuseTitle: 'Refuser ce cours',
    refuseText: 'Le commentaire est envoyé à l’enseignant pour qu’il corrige le cours.',
    unpublishTitle: 'Dépublier ce cours ?',
    unpublishText:
      'Le cours repasse en brouillon et disparaît du catalogue. Le commentaire est envoyé à l’enseignant.',
    published: 'Cours publié.',
    refused: 'Cours refusé, l’enseignant est prévenu.',
    unpublished: 'Cours dépublié.',
    stateChanged: 'Le statut de ce cours a changé entre-temps. La page a été rechargée.',
    actionError: 'L’action a échoué.',
    noActions: 'Aucune décision possible pour ce statut.',
    noFile: 'Aucun fichier téléversé.',
    openFile: 'Ouvrir le fichier',
    fileExpiry: 'Lien signé valable 5 minutes ; rechargez la page s’il a expiré.',
    noUrl: 'Aucun lien.',
    noArticle: 'Article vide.',
    youtubeNote: 'Vidéo YouTube importée depuis la playlist.',
    duration: 'Durée',
    noQuestions: 'Aucune question.',
    question: 'Question',
    single: 'Une seule réponse',
    multiple: 'Plusieurs réponses',
    correct: 'Bonne réponse',
    wrong: 'Mauvaise réponse',
    explanation: 'Explication',
  },
  ar: {
    back: 'العودة إلى الدورات',
    loading: 'جارٍ تحميل الدورة…',
    loadError: 'تعذّر تحميل هذه الدورة.',
    notFound: 'هذه الدورة غير موجودة.',
    author: 'المؤلف',
    source: 'المصدر',
    sourceTeacher: 'أستاذ',
    sourceImport: 'استيراد YouTube',
    field: 'الشعبة',
    category: 'الفئة',
    format: 'الصيغة',
    year: 'السنة الدراسية',
    allYears: 'كل السنوات',
    yearLabel: 'السنة',
    price: 'السعر',
    free: 'مجانية',
    currency: 'دج',
    submittedAt: 'أُرسلت في',
    publishedAt: 'نُشرت في',
    updatedAt: 'عُدّلت في',
    description: 'الوصف',
    objectives: 'الأهداف',
    curriculum: 'البرنامج',
    lessons: 'دروس',
    noLessons: 'لا يحتوي هذا المحور على أي درس.',
    history: 'سجل القرارات',
    noHistory: 'لا يوجد أي قرار بعد.',
    publish: 'نشر',
    republish: 'إعادة النشر',
    refuse: 'رفض',
    unpublish: 'إلغاء النشر',
    refuseTitle: 'رفض هذه الدورة',
    refuseText: 'يُرسل التعليق إلى الأستاذ ليصحّح الدورة.',
    unpublishTitle: 'إلغاء نشر هذه الدورة؟',
    unpublishText: 'تعود الدورة مسودة وتختفي من الفهرس. يُرسل التعليق إلى الأستاذ.',
    published: 'تم نشر الدورة.',
    refused: 'تم رفض الدورة وإعلام الأستاذ.',
    unpublished: 'تم إلغاء نشر الدورة.',
    stateChanged: 'تغيّرت حالة هذه الدورة في الأثناء. تمت إعادة تحميل الصفحة.',
    actionError: 'فشل الإجراء.',
    noActions: 'لا يوجد قرار ممكن لهذه الحالة.',
    noFile: 'لم يُرفع أي ملف.',
    openFile: 'فتح الملف',
    fileExpiry: 'الرابط الموقّع صالح 5 دقائق؛ أعد تحميل الصفحة إذا انتهت صلاحيته.',
    noUrl: 'لا يوجد رابط.',
    noArticle: 'مقال فارغ.',
    youtubeNote: 'فيديو YouTube مستورد من قائمة التشغيل.',
    duration: 'المدة',
    noQuestions: 'لا توجد أسئلة.',
    question: 'السؤال',
    single: 'إجابة واحدة',
    multiple: 'عدة إجابات',
    correct: 'إجابة صحيحة',
    wrong: 'إجابة خاطئة',
    explanation: 'الشرح',
  },
} as const satisfies Record<AdminLocale, Record<string, string>>;

type Strings = (typeof STRINGS)[AdminLocale];

const CATEGORY_LABELS: Record<AdminLocale, Record<CourseCategory, string>> = {
  fr: { theoretical: 'Théorique', practical: 'Pratique' },
  ar: { theoretical: 'نظرية', practical: 'تطبيقية' },
};

const FORMAT_LABELS: Record<AdminLocale, Record<CourseFormat, string>> = {
  fr: { video: 'Vidéo', slides: 'Diapositives', article: 'Article', qcm: 'QCM', mixed: 'Mixte' },
  ar: { video: 'فيديو', slides: 'شرائح', article: 'مقال', qcm: 'أسئلة متعددة الخيارات', mixed: 'متنوع' },
};

const LESSON_TYPE_LABELS: Record<AdminLocale, Record<LessonType, string>> = {
  fr: {
    youtube: 'YouTube',
    video: 'Vidéo',
    slides: 'Diapositives',
    article: 'Article',
    file: 'Fichier',
    link: 'Lien',
    qcm: 'QCM',
  },
  ar: {
    youtube: 'YouTube',
    video: 'فيديو',
    slides: 'شرائح',
    article: 'مقال',
    file: 'ملف',
    link: 'رابط',
    qcm: 'أسئلة متعددة الخيارات',
  },
};

const DECISION_LABELS: Record<AdminLocale, Record<CourseDecision, string>> = {
  fr: { published: 'Publié', refused: 'Refusé', unpublished: 'Dépublié' },
  ar: { published: 'نُشرت', refused: 'رُفضت', unpublished: 'أُلغي نشرها' },
};

type Action = 'publish' | 'refuse' | 'unpublish';

function formatDuration(seconds: number | null): string | null {
  if (seconds === null || seconds <= 0) return null;
  const minutes = Math.floor(seconds / 60);
  const rest = String(seconds % 60).padStart(2, '0');
  return minutes >= 60
    ? `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}:${rest}`
    : `${minutes}:${rest}`;
}

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 min-w-0">
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className="text-sm font-medium text-ink-primary break-words">{children}</dd>
    </div>
  );
}

function QcmPreview({ qcm, t }: { qcm: QcmForAuthor | null; t: Strings }) {
  if (!qcm || qcm.questions.length === 0) {
    return <p className="text-sm text-ink-muted">{t.noQuestions}</p>;
  }
  return (
    <ol className="flex flex-col gap-4">
      {qcm.questions.map((question, index) => (
        <li
          key={question.id}
          className="rounded-[var(--radius-sm)] border border-line-subtle bg-surface-primary p-3"
        >
          <p className="text-xs text-ink-muted">
            {t.question} {index + 1} · {question.kind === 'single' ? t.single : t.multiple}
          </p>
          <p className="mt-1 text-sm font-semibold text-ink-primary whitespace-pre-wrap break-words">
            {question.text}
          </p>
          <ul className="mt-2 flex flex-col gap-1.5">
            {question.options.map((option) => (
              <li
                key={option.id}
                className={[
                  'flex items-start gap-2 rounded-[var(--radius-xs)] px-2 py-1.5 text-sm',
                  option.isCorrect
                    ? 'bg-[var(--color-semantic-success-bg)] text-[var(--color-semantic-success-text)] font-semibold'
                    : 'text-ink-secondary',
                ].join(' ')}
              >
                {option.isCorrect ? (
                  <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0" weight="fill" aria-label={t.correct} />
                ) : (
                  <CircleIcon className="mt-0.5 h-4 w-4 shrink-0" aria-label={t.wrong} />
                )}
                <span className="break-words">{option.text}</span>
              </li>
            ))}
          </ul>
          {question.explanation && (
            <div className="mt-2 text-sm">
              <p className="font-semibold text-ink-primary">{t.explanation}</p>
              <p className="text-ink-secondary whitespace-pre-wrap break-words">
                {question.explanation}
              </p>
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}

/** Read-only lesson content: what a student would see, plus QCM answers. */
function LessonPreview({ lesson, t }: { lesson: AdminCourseLesson; t: Strings }) {
  switch (lesson.type) {
    case 'video':
      return lesson.fileUrl ? (
        <div className="flex flex-col gap-1">
          <video
            src={lesson.fileUrl}
            controls
            preload="metadata"
            className="w-full max-h-[420px] rounded-[var(--radius-sm)] bg-black"
          />
          <p className="text-xs text-ink-muted">{t.fileExpiry}</p>
        </div>
      ) : (
        <p className="text-sm text-ink-muted">{t.noFile}</p>
      );
    case 'slides':
    case 'file':
      if (!lesson.fileUrl) return <p className="text-sm text-ink-muted">{t.noFile}</p>;
      return (
        <div className="flex flex-col gap-2">
          {isImageFileUrl(lesson.fileUrl) && (
            <div className="relative h-[320px] w-full overflow-hidden rounded-[var(--radius-sm)] border border-line-subtle bg-surface-secondary">
              {/* Signed, short-lived R2 URL: served as is, never through the image optimizer. */}
              <Image
                src={lesson.fileUrl}
                alt={lesson.title}
                fill
                unoptimized
                sizes="(max-width: 768px) 100vw, 768px"
                className="object-contain"
              />
            </div>
          )}
          <a
            href={lesson.fileUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 self-start text-sm font-semibold text-brand-azure hover:underline"
          >
            <FileTextIcon className="h-4 w-4" aria-hidden="true" />
            {t.openFile}
          </a>
          <p className="text-xs text-ink-muted">{t.fileExpiry}</p>
        </div>
      );
    case 'article':
      return lesson.articleBody ? (
        <div className="text-sm text-ink-primary whitespace-pre-wrap break-words leading-relaxed">
          {lesson.articleBody}
        </div>
      ) : (
        <p className="text-sm text-ink-muted">{t.noArticle}</p>
      );
    case 'link':
      return lesson.externalUrl ? (
        <a
          href={lesson.externalUrl}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-azure hover:underline break-all"
          dir="ltr"
        >
          <ArrowSquareOutIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
          {linkHostname(lesson.externalUrl)}
        </a>
      ) : (
        <p className="text-sm text-ink-muted">{t.noUrl}</p>
      );
    case 'youtube':
      return <p className="text-sm text-ink-secondary">{t.youtubeNote}</p>;
    case 'qcm':
      return <QcmPreview qcm={lesson.qcm} t={t} />;
  }
}

/** /admin/courses/[id]: GET /admin/courses/:id and publish / refuse / unpublish (review_courses). */
export function AdminCourseReview({ courseId, locale }: { courseId: string; locale: AdminLocale }) {
  const t = STRINGS[locale];
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<'refuse' | 'unpublish' | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'danger'; text: string } | null>(
    null,
  );

  const detailKey = queryKeys.admin.course(courseId);
  const courseQuery = useQuery({
    queryKey: detailKey,
    queryFn: () => apiRequest<AdminCourseDetail>(`/admin/courses/${encodeURIComponent(courseId)}`),
  });
  const fieldsQuery = useQuery({
    queryKey: queryKeys.fields,
    queryFn: () => apiRequest<FieldList>('/fields'),
    staleTime: 5 * 60_000,
  });

  const decision = useMutation({
    mutationFn: ({ action, comment }: { action: Action; comment?: string }) =>
      apiRequest<AdminCourseDetail>(`/admin/courses/${encodeURIComponent(courseId)}/${action}`, {
        method: 'POST',
        body: comment === undefined ? undefined : { comment },
      }),
    onSuccess: async (course, { action }) => {
      queryClient.setQueryData(detailKey, course);
      setDialog(null);
      setFeedback({
        kind: 'success',
        text: action === 'publish' ? t.published : action === 'refuse' ? t.refused : t.unpublished,
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] }),
        refreshAdminStats(queryClient),
      ]);
    },
    onError: async (error) => {
      if (errorStatus(error) === 409) {
        setDialog(null);
        setFeedback({ kind: 'danger', text: t.stateChanged });
        await courseQuery.refetch();
        return;
      }
      if (!dialog) setFeedback({ kind: 'danger', text: error.message || t.actionError });
    },
  });

  const run = (action: Action, comment?: string) => {
    setFeedback(null);
    decision.mutate({ action, comment });
  };

  const course = courseQuery.data;
  const field = course ? fieldsQuery.data?.find((item) => item.id === course.fieldId) : undefined;
  const canPublish =
    course?.status === 'pending_review' ||
    (course?.source === 'youtube_playlist' && course.status === 'draft');
  const canRefuse = course?.status === 'pending_review';
  const canUnpublish = course?.status === 'published';
  const dialogError =
    dialog && decision.isError && errorStatus(decision.error) !== 409
      ? decision.error.message || t.actionError
      : null;

  return (
    <div className="flex flex-col gap-4 min-w-0">
      <Link
        to="/admin/courses"
        className="inline-flex items-center gap-1.5 self-start text-sm font-semibold text-brand-azure hover:underline"
      >
        <ArrowLeftIcon className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
        {t.back}
      </Link>

      {courseQuery.isLoading ? (
        <Card variant="default" padding="lg">
          <div className="flex flex-col gap-3" aria-busy="true">
            <span className="sr-only">{t.loading}</span>
            <div className="h-6 w-1/2 rounded bg-surface-secondary animate-pulse" />
            <div className="h-4 w-2/3 rounded bg-surface-secondary animate-pulse" />
            <div className="h-24 rounded bg-surface-secondary animate-pulse" />
          </div>
        </Card>
      ) : courseQuery.isError || !course ? (
        <QueueError
          locale={locale}
          title={errorStatus(courseQuery.error) === 404 ? t.notFound : t.loadError}
          error={courseQuery.error}
          onRetry={() => void courseQuery.refetch()}
        />
      ) : (
        <>
          {feedback && (
            <Alert variant={feedback.kind} role="status">
              {feedback.text}
            </Alert>
          )}

          <Card variant="default" padding="lg" className="min-w-0">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h2 className="text-xl font-bold text-ink-primary break-words">{course.title}</h2>
                <p className="mt-1 text-sm text-ink-secondary break-words">
                  {course.author.name}
                  <span className="ms-1 text-ink-muted" dir="ltr">
                    · {course.author.email}
                  </span>
                </p>
              </div>
              <Badge variant={courseStatusVariant(course.status)}>
                {COURSE_STATUS_LABELS[locale][course.status]}
              </Badge>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {canPublish && (
                <Button
                  size="sm"
                  leftIcon={<CheckIcon className="h-4 w-4" weight="bold" />}
                  isLoading={decision.isPending && decision.variables?.action === 'publish'}
                  disabled={decision.isPending}
                  onClick={() => run('publish')}
                >
                  {course.status === 'draft' ? t.republish : t.publish}
                </Button>
              )}
              {canRefuse && (
                <Button
                  size="sm"
                  variant="danger"
                  leftIcon={<XIcon className="h-4 w-4" weight="bold" />}
                  disabled={decision.isPending}
                  onClick={() => {
                    decision.reset();
                    setDialog('refuse');
                  }}
                >
                  {t.refuse}
                </Button>
              )}
              {canUnpublish && (
                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={<EyeSlashIcon className="h-4 w-4" />}
                  disabled={decision.isPending}
                  onClick={() => {
                    decision.reset();
                    setDialog('unpublish');
                  }}
                >
                  {t.unpublish}
                </Button>
              )}
              {!canPublish && !canRefuse && !canUnpublish && (
                <p className="text-sm text-ink-muted">{t.noActions}</p>
              )}
            </div>

            <dl className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-3">
              <InfoRow label={t.source}>
                {course.source === 'youtube_playlist' ? t.sourceImport : t.sourceTeacher}
              </InfoRow>
              <InfoRow label={t.field}>
                {field ? (locale === 'ar' ? field.nameAr : field.nameFr) : '—'}
              </InfoRow>
              <InfoRow label={t.category}>{CATEGORY_LABELS[locale][course.category]}</InfoRow>
              <InfoRow label={t.format}>{FORMAT_LABELS[locale][course.format]}</InfoRow>
              <InfoRow label={t.year}>
                {course.academicYear === null
                  ? t.allYears
                  : `${t.yearLabel} ${course.academicYear}`}
              </InfoRow>
              <InfoRow label={t.price}>
                {course.priceDzd > 0 ? `${course.priceDzd} ${t.currency}` : t.free}
              </InfoRow>
              {course.submittedAt && (
                <InfoRow label={t.submittedAt}>{formatAdminDate(course.submittedAt, locale)}</InfoRow>
              )}
              {course.publishedAt && (
                <InfoRow label={t.publishedAt}>{formatAdminDate(course.publishedAt, locale)}</InfoRow>
              )}
              <InfoRow label={t.updatedAt}>{formatAdminDate(course.updatedAt, locale)}</InfoRow>
            </dl>

            {course.description && (
              <>
                <h3 className="mt-5 mb-1 text-sm font-bold text-ink-primary">{t.description}</h3>
                <p className="text-sm text-ink-secondary whitespace-pre-wrap break-words">
                  {course.description}
                </p>
              </>
            )}
            {course.objectives.length > 0 && (
              <>
                <h3 className="mt-5 mb-1 text-sm font-bold text-ink-primary">{t.objectives}</h3>
                <ul className="list-disc ps-5 text-sm text-ink-secondary">
                  {course.objectives.map((objective, index) => (
                    <li key={index} className="break-words">
                      {objective}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Card>

          <Card variant="default" padding="none" className="overflow-hidden min-w-0">
            <div className="border-b border-line-subtle px-4 sm:px-5 py-4">
              <h3 className="text-lg font-bold text-ink-primary">{t.curriculum}</h3>
              <p className="text-xs text-ink-muted tabular-nums">
                {course.lessonCount} {t.lessons}
              </p>
            </div>
            <div className="divide-y divide-line-subtle">
              {course.modules.map((module) => (
                <section key={module.id} className="px-4 sm:px-5 py-4 min-w-0">
                  <h4 className="font-bold text-ink-primary break-words">{module.title}</h4>
                  {module.description && (
                    <p className="mt-1 text-sm text-ink-secondary whitespace-pre-wrap break-words">
                      {module.description}
                    </p>
                  )}
                  {module.lessons.length === 0 ? (
                    <p className="mt-2 text-sm text-ink-muted">{t.noLessons}</p>
                  ) : (
                    <ul className="mt-3 flex flex-col gap-2">
                      {module.lessons.map((lesson) => {
                        const duration = formatDuration(lesson.durationSec);
                        return (
                          <li key={lesson.id}>
                            <details className="group rounded-[var(--radius-sm)] border border-line-subtle bg-surface-secondary/40">
                              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3 py-2.5 min-h-11">
                                <span className="min-w-0 flex-1 text-sm font-semibold text-ink-primary break-words">
                                  {lesson.title}
                                </span>
                                <span className="flex shrink-0 items-center gap-2">
                                  {duration && (
                                    <span
                                      className="text-xs text-ink-muted tabular-nums"
                                      aria-label={t.duration}
                                    >
                                      {duration}
                                    </span>
                                  )}
                                  <Badge variant="neutral">
                                    {LESSON_TYPE_LABELS[locale][lesson.type]}
                                  </Badge>
                                  <CaretDownIcon
                                    className="h-4 w-4 text-ink-muted transition-transform group-open:rotate-180"
                                    aria-hidden="true"
                                  />
                                </span>
                              </summary>
                              <div className="border-t border-line-subtle px-3 py-3 flex flex-col gap-2">
                                {lesson.description && (
                                  <p className="text-sm text-ink-secondary whitespace-pre-wrap break-words">
                                    {lesson.description}
                                  </p>
                                )}
                                <LessonPreview lesson={lesson} t={t} />
                              </div>
                            </details>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              ))}
            </div>
          </Card>

          <Card variant="default" padding="lg" className="min-w-0">
            <h3 className="mb-3 text-lg font-bold text-ink-primary">{t.history}</h3>
            {course.reviews.length === 0 ? (
              <p className="text-sm text-ink-muted">{t.noHistory}</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {course.reviews.map((review, index) => (
                  <li key={`${review.createdAt}-${index}`} className="text-sm min-w-0">
                    <p className="font-semibold text-ink-primary">
                      {DECISION_LABELS[locale][review.decision]} · {review.reviewedBy.name} ·{' '}
                      <span className="font-normal text-ink-muted">
                        {formatAdminDate(review.createdAt, locale)}
                      </span>
                    </p>
                    {review.comment && (
                      <p className="mt-0.5 text-ink-secondary whitespace-pre-wrap break-words">
                        {review.comment}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}

      <CommentDialog
        key={dialog ?? 'closed'}
        locale={locale}
        open={dialog !== null}
        title={dialog === 'unpublish' ? t.unpublishTitle : t.refuseTitle}
        description={dialog === 'unpublish' ? t.unpublishText : t.refuseText}
        confirmLabel={dialog === 'unpublish' ? t.unpublish : t.refuse}
        pending={decision.isPending}
        error={dialogError}
        onConfirm={(comment) => run(dialog ?? 'refuse', comment)}
        onClose={() => setDialog(null)}
      />
    </div>
  );
}
