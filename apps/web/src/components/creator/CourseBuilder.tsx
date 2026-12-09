'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowsClockwiseIcon,
  ArrowUpIcon,
  ExamIcon,
  LockSimpleIcon,
  PencilSimpleIcon,
  PlusIcon,
  TrashIcon,
} from '@phosphor-icons/react';
import type {
  CourseOrder,
  TeacherCourseDetail,
  TeacherLesson,
  TeacherModule,
} from '@mhq/contracts';
import { Alert, Badge, Button, Card } from '@/components/ui';
import { LessonTypeIcon } from '@/components/student/LessonTypeIcon';
import { Link } from '@/i18n/navigation';
import { ApiClientError } from '@/lib/api';
import {
  deleteTeacherLesson,
  deleteTeacherModule,
  getTeacherCourse,
  saveTeacherCourseOrder,
} from '@/lib/api/creator';
import { queryKeys } from '@/lib/query-keys';
import { ConfirmDialog, ModuleEditorDialog } from './BuilderDialogs';
import { CourseDetailsForm } from './CourseDetailsForm';
import { LessonEditorDialog } from './LessonEditorDialog';
import { SubmitCoursePanel } from './SubmitCoursePanel';
import {
  builderErrorMessage,
  COURSE_STATUS_LABELS,
  courseStatusVariant,
  formatPrice,
  isCourseEditable,
  LESSON_TYPE_LABELS,
  qcmBuilderHref,
  ReviewCommentCallout,
  useCreatorLocale,
} from './courseBuilderShared';

const STRINGS = {
  fr: {
    back: 'Mes cours',
    loading: 'Chargement du cours…',
    loadError: 'Impossible de charger ce cours.',
    notFound: 'Ce cours n’existe pas ou ne vous appartient pas.',
    retry: 'Réessayer',
    pendingTitle: 'Cours en revue',
    pendingBody:
      'Un administrateur examine ce cours. Les informations, chapitres, leçons et QCM sont en lecture seule jusqu’à sa décision.',
    publishedTitle: 'Cours publié',
    publishedBody:
      'Les modifications que vous enregistrez sont visibles immédiatement par les étudiants.',
    curriculum: 'Chapitres et leçons',
    addChapter: 'Ajouter un chapitre',
    noChapter: 'Aucun chapitre pour le moment. Ajoutez un premier chapitre, puis ses leçons.',
    chapterEmpty: 'Ce chapitre ne contient aucune leçon.',
    addLesson: 'Ajouter une leçon',
    editQuestions: 'Modifier les questions',
    moveUp: 'Monter',
    moveDown: 'Descendre',
    edit: 'Modifier',
    delete: 'Supprimer',
    chapter: (index: number) => `Chapitre ${index}`,
    lessonCount: (count: number) => `${count} leçon${count > 1 ? 's' : ''}`,
    noFile: 'Fichier manquant',
    noUrl: 'Lien manquant',
    deleteChapterTitle: 'Supprimer ce chapitre ?',
    deleteChapterBody: 'Le chapitre et toutes ses leçons seront supprimés définitivement.',
    deleteLessonTitle: 'Supprimer cette leçon ?',
    deleteLessonBody: 'La leçon et son contenu seront supprimés définitivement.',
    cancel: 'Annuler',
    youtube: 'YouTube',
    theoretical: 'Théorique',
    practical: (year: number | null) => (year ? `Pratique · ${year}e année et plus` : 'Pratique'),
    lessons: (count: number) => `${count} leçon${count > 1 ? 's' : ''}`,
  },
  ar: {
    back: 'دروسي',
    loading: 'جارٍ تحميل الدرس…',
    loadError: 'تعذّر تحميل هذا الدرس.',
    notFound: 'هذا الدرس غير موجود أو لا يخصك.',
    retry: 'إعادة المحاولة',
    pendingTitle: 'الدرس قيد المراجعة',
    pendingBody:
      'يراجع المشرف هذا الدرس. المعلومات والفصول والدروس والاختبارات للقراءة فقط حتى صدور قراره.',
    publishedTitle: 'الدرس منشور',
    publishedBody: 'تظهر التعديلات التي تحفظها للطلاب فورًا.',
    curriculum: 'الفصول والدروس',
    addChapter: 'إضافة فصل',
    noChapter: 'لا توجد فصول بعد. أضف فصلًا أول ثم دروسه.',
    chapterEmpty: 'هذا الفصل لا يحتوي على أي درس.',
    addLesson: 'إضافة درس',
    editQuestions: 'تعديل الأسئلة',
    moveUp: 'إلى الأعلى',
    moveDown: 'إلى الأسفل',
    edit: 'تعديل',
    delete: 'حذف',
    chapter: (index: number) => `الفصل ${index}`,
    lessonCount: (count: number) => `${count} درس`,
    noFile: 'الملف مفقود',
    noUrl: 'الرابط مفقود',
    deleteChapterTitle: 'حذف هذا الفصل؟',
    deleteChapterBody: 'سيُحذف الفصل وجميع دروسه نهائيًا.',
    deleteLessonTitle: 'حذف هذا الدرس؟',
    deleteLessonBody: 'سيُحذف الدرس ومحتواه نهائيًا.',
    cancel: 'إلغاء',
    youtube: 'يوتيوب',
    theoretical: 'نظري',
    practical: (year: number | null) => (year ? `تطبيقي · السنة ${year} فما فوق` : 'تطبيقي'),
    lessons: (count: number) => `${count} درس`,
  },
} as const;

type Move = { kind: 'module'; id: string; by: -1 | 1 } | { kind: 'lesson'; id: string; by: -1 | 1 };

/** The full ordering after moving one chapter or one lesson (within its chapter). */
function reorder(course: TeacherCourseDetail, move: Move): CourseOrder | null {
  const modules = course.modules.map((chapter) => ({
    id: chapter.id,
    lessonIds: chapter.lessons.map((lesson) => lesson.id),
  }));
  const swap = <T,>(list: T[], from: number): boolean => {
    const to = from + move.by;
    if (from < 0 || to < 0 || to >= list.length) return false;
    [list[from], list[to]] = [list[to], list[from]];
    return true;
  };
  if (move.kind === 'module') {
    return swap(
      modules,
      modules.findIndex((chapter) => chapter.id === move.id),
    )
      ? { modules }
      : null;
  }
  const chapter = modules.find((item) => item.lessonIds.includes(move.id));
  if (!chapter) return null;
  return swap(chapter.lessonIds, chapter.lessonIds.indexOf(move.id)) ? { modules } : null;
}

type Dialog =
  | { kind: 'module'; chapter?: TeacherModule }
  | { kind: 'lesson'; moduleId: string; lesson?: TeacherLesson }
  | { kind: 'delete-module'; chapter: TeacherModule }
  | { kind: 'delete-lesson'; lesson: TeacherLesson }
  | null;

/** `/teach/courses/[id]`: details, admin comment, submit and the chapter builder (#28, #32). */
export function CourseBuilder({ courseId }: { courseId: string }) {
  const locale = useCreatorLocale();
  const t = STRINGS[locale];
  const queryClient = useQueryClient();
  const detailKey = queryKeys.teacherCourse(courseId);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const courseQuery = useQuery({ queryKey: detailKey, queryFn: () => getTeacherCourse(courseId) });

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: detailKey, exact: true }),
      queryClient.invalidateQueries({ queryKey: queryKeys.teacherCourses, exact: true }),
    ]);
  };

  const onActionError = (error: unknown) => {
    setActionError(builderErrorMessage(error, locale));
    // A 409 means the status changed under us (e.g. now pending review).
    if (error instanceof ApiClientError && error.code === 'INVALID_STATE') void refresh();
  };

  const order = useMutation({
    mutationFn: (next: CourseOrder) => saveTeacherCourseOrder(courseId, next),
    onSuccess: (detail) => {
      queryClient.setQueryData(detailKey, detail);
      setActionError(null);
    },
    onError: onActionError,
  });

  const remove = useMutation({
    mutationFn: (target: { kind: 'module' | 'lesson'; id: string }) =>
      target.kind === 'module' ? deleteTeacherModule(target.id) : deleteTeacherLesson(target.id),
    onSuccess: async () => {
      setDialog(null);
      setActionError(null);
      await refresh();
    },
    onError: (error) => {
      setDialog(null);
      onActionError(error);
    },
  });

  if (courseQuery.isPending) {
    return (
      <div className="flex flex-col gap-[var(--space-4)]" aria-busy="true">
        <span className="sr-only">{t.loading}</span>
        {[160, 320, 240].map((height) => (
          <div
            key={height}
            style={{ height }}
            className="rounded-[var(--radius-md)] border border-line-subtle bg-surface-primary animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (courseQuery.isError) {
    const notFound =
      courseQuery.error instanceof ApiClientError &&
      (courseQuery.error.code === 'NOT_FOUND' ||
        courseQuery.error.code === 'FORBIDDEN' ||
        courseQuery.error.code === 'VALIDATION');
    return (
      <div className="flex flex-col gap-3">
        <BackLink label={t.back} />
        <Alert
          variant="danger"
          title={notFound ? t.notFound : t.loadError}
          action={
            notFound ? undefined : (
              <Button
                variant="outline"
                size="sm"
                leftIcon={<ArrowsClockwiseIcon className="h-4 w-4" />}
                onClick={() => void courseQuery.refetch()}
              >
                {t.retry}
              </Button>
            )
          }
        >
          {notFound ? null : builderErrorMessage(courseQuery.error, locale)}
        </Alert>
      </div>
    );
  }

  const course = courseQuery.data;
  const editable = isCourseEditable(course);
  const busy = order.isPending || remove.isPending;
  const lessonCount = course.modules.reduce((sum, chapter) => sum + chapter.lessons.length, 0);

  const move = (next: Move) => {
    const nextOrder = reorder(course, next);
    if (nextOrder) order.mutate(nextOrder);
  };

  return (
    <div className="flex flex-col gap-[var(--space-4)]">
      <BackLink label={t.back} />

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 dir="auto" className="min-w-0 break-words text-2xl font-bold text-ink-primary">
            {course.title}
          </h1>
          <Badge variant={courseStatusVariant(course.status)}>
            {COURSE_STATUS_LABELS[locale][course.status]}
          </Badge>
        </div>
        <p className="text-sm text-ink-muted">
          {[
            course.category === 'practical' ? t.practical(course.academicYear) : t.theoretical,
            formatPrice(course.priceDzd, locale),
            t.lessons(lessonCount),
          ].join(' · ')}
        </p>
      </div>

      <ReviewCommentCallout course={course} />

      {course.status === 'pending_review' && (
        <Alert variant="warning" title={t.pendingTitle}>
          <span className="inline-flex items-start gap-2">
            <LockSimpleIcon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {t.pendingBody}
          </span>
        </Alert>
      )}
      {course.status === 'published' && (
        <Alert variant="info" title={t.publishedTitle}>
          {t.publishedBody}
        </Alert>
      )}

      <SubmitCoursePanel course={course} />

      <CourseDetailsForm key={course.id} course={course} readOnly={!editable} />

      <Card variant="default" padding="lg" className="flex flex-col gap-[var(--space-4)]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-bold text-ink-primary">{t.curriculum}</h2>
          {editable && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<PlusIcon className="h-4 w-4" />}
              disabled={busy}
              onClick={() => setDialog({ kind: 'module' })}
            >
              {t.addChapter}
            </Button>
          )}
        </div>

        {actionError && <Alert variant="danger">{actionError}</Alert>}

        {course.modules.length === 0 ? (
          <p className="rounded-[var(--radius-md)] border border-dashed border-line-subtle p-[var(--space-4)] text-sm text-ink-muted">
            {t.noChapter}
          </p>
        ) : (
          <ol className="flex flex-col gap-[var(--space-3)]">
            {course.modules.map((chapter, chapterIndex) => (
              <li
                key={chapter.id}
                className="rounded-[var(--radius-md)] border border-line-subtle bg-surface-primary"
              >
                <div className="flex flex-col gap-2 border-b border-line-subtle p-[var(--space-3)] sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase text-ink-muted">
                      {t.chapter(chapterIndex + 1)} · {t.lessonCount(chapter.lessons.length)}
                    </p>
                    <p dir="auto" className="break-words font-semibold text-ink-primary">
                      {chapter.title}
                    </p>
                    {chapter.description && (
                      <p dir="auto" className="mt-1 whitespace-pre-line text-sm text-ink-secondary">
                        {chapter.description}
                      </p>
                    )}
                  </div>
                  {editable && (
                    <RowActions
                      labels={t}
                      busy={busy}
                      canUp={chapterIndex > 0}
                      canDown={chapterIndex < course.modules.length - 1}
                      onUp={() => move({ kind: 'module', id: chapter.id, by: -1 })}
                      onDown={() => move({ kind: 'module', id: chapter.id, by: 1 })}
                      onEdit={() => setDialog({ kind: 'module', chapter })}
                      onDelete={() => setDialog({ kind: 'delete-module', chapter })}
                    />
                  )}
                </div>

                <div className="flex flex-col gap-2 p-[var(--space-3)]">
                  {chapter.lessons.length === 0 ? (
                    <p className="text-sm text-ink-muted">{t.chapterEmpty}</p>
                  ) : (
                    <ol className="flex flex-col divide-y divide-line-subtle">
                      {chapter.lessons.map((lesson, lessonIndex) => {
                        const missingFile =
                          (lesson.type === 'video' ||
                            lesson.type === 'slides' ||
                            lesson.type === 'file') &&
                          !lesson.fileKey;
                        const missingUrl = lesson.type === 'link' && !lesson.externalUrl;
                        return (
                          <li
                            key={lesson.id}
                            className="flex flex-col gap-2 py-2 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="flex min-w-0 items-start gap-2">
                              <LessonTypeIcon
                                type={lesson.type}
                                className="mt-0.5 h-4 w-4 shrink-0 text-brand-azure"
                              />
                              <div className="min-w-0">
                                <p
                                  dir="auto"
                                  className="break-words text-sm font-medium text-ink-primary"
                                >
                                  {lesson.title}
                                </p>
                                <p className="text-xs text-ink-muted">
                                  {lesson.type === 'youtube'
                                    ? t.youtube
                                    : LESSON_TYPE_LABELS[locale][lesson.type]}
                                  {missingFile && (
                                    <span className="ms-2 font-semibold text-[var(--color-semantic-warning-text)]">
                                      {t.noFile}
                                    </span>
                                  )}
                                  {missingUrl && (
                                    <span className="ms-2 font-semibold text-[var(--color-semantic-warning-text)]">
                                      {t.noUrl}
                                    </span>
                                  )}
                                </p>
                                {lesson.description && (
                                  <p
                                    dir="auto"
                                    className="mt-0.5 line-clamp-2 text-xs text-ink-secondary"
                                  >
                                    {lesson.description}
                                  </p>
                                )}
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-1 sm:shrink-0">
                              {lesson.type === 'qcm' && editable && (
                                <Link
                                  href={qcmBuilderHref(course.id, lesson.id)}
                                  className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] px-2 py-1 text-xs font-semibold text-brand-azure hover:bg-surface-secondary"
                                >
                                  <ExamIcon className="h-4 w-4" aria-hidden="true" />
                                  {t.editQuestions}
                                </Link>
                              )}
                              {editable && lesson.type !== 'youtube' && (
                                <RowActions
                                  labels={t}
                                  busy={busy}
                                  canUp={lessonIndex > 0}
                                  canDown={lessonIndex < chapter.lessons.length - 1}
                                  onUp={() => move({ kind: 'lesson', id: lesson.id, by: -1 })}
                                  onDown={() => move({ kind: 'lesson', id: lesson.id, by: 1 })}
                                  onEdit={() =>
                                    setDialog({ kind: 'lesson', moduleId: chapter.id, lesson })
                                  }
                                  onDelete={() => setDialog({ kind: 'delete-lesson', lesson })}
                                />
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                  {editable && (
                    <div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        leftIcon={<PlusIcon className="h-4 w-4" />}
                        disabled={busy}
                        onClick={() => setDialog({ kind: 'lesson', moduleId: chapter.id })}
                      >
                        {t.addLesson}
                      </Button>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ol>
        )}
      </Card>

      <ModuleEditorDialog
        open={dialog?.kind === 'module'}
        courseId={course.id}
        chapter={dialog?.kind === 'module' ? dialog.chapter : undefined}
        onClose={() => setDialog(null)}
        onSaved={() => {
          setDialog(null);
          void refresh();
        }}
      />
      <LessonEditorDialog
        open={dialog?.kind === 'lesson'}
        courseId={course.id}
        moduleId={dialog?.kind === 'lesson' ? dialog.moduleId : ''}
        lesson={dialog?.kind === 'lesson' ? dialog.lesson : undefined}
        onClose={() => setDialog(null)}
        onSaved={() => {
          setDialog(null);
          void refresh();
        }}
      />
      <ConfirmDialog
        open={dialog?.kind === 'delete-module' || dialog?.kind === 'delete-lesson'}
        title={dialog?.kind === 'delete-module' ? t.deleteChapterTitle : t.deleteLessonTitle}
        description={dialog?.kind === 'delete-module' ? t.deleteChapterBody : t.deleteLessonBody}
        confirmLabel={t.delete}
        cancelLabel={t.cancel}
        danger
        busy={remove.isPending}
        onConfirm={() => {
          if (dialog?.kind === 'delete-module')
            remove.mutate({ kind: 'module', id: dialog.chapter.id });
          else if (dialog?.kind === 'delete-lesson')
            remove.mutate({ kind: 'lesson', id: dialog.lesson.id });
        }}
        onClose={() => setDialog(null)}
      />
    </div>
  );
}

function BackLink({ label }: { label: string }) {
  return (
    <Link
      href="/teach"
      className="inline-flex w-fit items-center gap-1 text-sm font-semibold text-brand-azure hover:underline"
    >
      <ArrowLeftIcon className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
      {label}
    </Link>
  );
}

function RowActions({
  labels,
  busy,
  canUp,
  canDown,
  onUp,
  onDown,
  onEdit,
  onDelete,
}: {
  labels: { moveUp: string; moveDown: string; edit: string; delete: string };
  busy: boolean;
  canUp: boolean;
  canDown: boolean;
  onUp: () => void;
  onDown: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const iconButton =
    'inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] text-ink-secondary hover:bg-surface-secondary hover:text-ink-primary disabled:opacity-40 disabled:pointer-events-none';
  return (
    <div className="flex items-center gap-0.5">
      <button
        type="button"
        className={iconButton}
        aria-label={labels.moveUp}
        title={labels.moveUp}
        disabled={busy || !canUp}
        onClick={onUp}
      >
        <ArrowUpIcon className="h-4 w-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        className={iconButton}
        aria-label={labels.moveDown}
        title={labels.moveDown}
        disabled={busy || !canDown}
        onClick={onDown}
      >
        <ArrowDownIcon className="h-4 w-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        className={iconButton}
        aria-label={labels.edit}
        title={labels.edit}
        disabled={busy}
        onClick={onEdit}
      >
        <PencilSimpleIcon className="h-4 w-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        className={iconButton}
        aria-label={labels.delete}
        title={labels.delete}
        disabled={busy}
        onClick={onDelete}
      >
        <TrashIcon className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
