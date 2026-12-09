'use client';

import React, { useState } from 'react';
import {
  QCM_MAX_QUESTIONS,
  qcmBuilderSchema,
  type CourseStatus,
  type QcmBuilder,
  type TeacherCourseDetail,
  type TeacherLessonDetail,
} from '@mhq/contracts';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeftIcon,
  CheckCircleIcon,
  EyeIcon,
  FloppyDiskIcon,
  ListChecksIcon,
  PencilSimpleIcon,
  PlusIcon,
} from '@phosphor-icons/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import { useFieldArray, useForm, type FieldErrors } from 'react-hook-form';
import { Alert, Badge, Button, Card, Spinner } from '@/components/ui';
import { Link } from '@/i18n/navigation';
import { ApiClientError } from '@/lib/api';
import {
  getTeacherCourseDetail,
  getTeacherLessonDetail,
  saveTeacherLessonQcm,
} from '@/lib/api/teacherQcm';
import { queryKeys } from '@/lib/query-keys';
import {
  copyQuestion,
  emptyQuestion,
  savedToFormValues,
  toFormValues,
  type BuilderFormValues,
} from './formModel';
import { QcmBuilderPreview } from './QcmBuilderPreview';
import { QuestionEditor } from './QuestionEditor';
import { useUnsavedChangesGuard } from './useUnsavedChangesGuard';

const STRINGS = {
  fr: {
    back: 'Retour au cours',
    builder: 'Éditeur de QCM',
    loading: 'Chargement du QCM…',
    retry: 'Réessayer',
    loadError: 'Impossible de charger ce QCM.',
    notFound: 'Cette leçon est introuvable.',
    forbidden: 'Seul l’auteur du cours peut modifier ce QCM.',
    notQcm: 'Cette leçon n’est pas un QCM.',
    edit: 'Modifier',
    preview: 'Aperçu',
    save: 'Enregistrer',
    saving: 'Enregistrement…',
    dirty: 'Modifications non enregistrées',
    clean: 'Tout est enregistré',
    saved: (count: number) =>
      count > 1 ? `${count} questions enregistrées.` : `${count} question enregistrée.`,
    count: (count: number) => `${count} / ${QCM_MAX_QUESTIONS} questions`,
    addQuestion: 'Ajouter une question',
    emptyTitle: 'Aucune question pour l’instant',
    emptyText:
      'Ajoutez votre première question : énoncé, propositions et bonne(s) réponse(s). Un QCM doit contenir au moins une question pour que le cours puisse être soumis.',
    addFirst: 'Ajouter la première question',
    leaveWarning:
      'Vous avez des modifications non enregistrées. Quitter cette page sans enregistrer ?',
    invalidTitle: 'Le QCM contient des erreurs',
    invalidQuestions: (numbers: string) => `Corrigez les questions : ${numbers}.`,
    needQuestion: 'Ajoutez au moins une question avant d’enregistrer.',
    tooManyQuestions: `Un QCM contient au plus ${QCM_MAX_QUESTIONS} questions.`,
    saveErrorTitle: 'Enregistrement impossible',
    saveErrors: {
      INVALID_STATE:
        'Le cours est en cours de revue : il ne peut pas être modifié avant la décision de l’administration.',
      FORBIDDEN: 'Seul l’auteur du cours peut modifier ce QCM.',
      NOT_FOUND: 'Cette leçon n’existe plus.',
      VALIDATION: 'Le serveur a refusé le QCM. Vérifiez les questions puis réessayez.',
      UNAUTHENTICATED: 'Votre session a expiré. Reconnectez-vous dans un autre onglet puis réessayez.',
      generic: 'Une erreur est survenue. Réessayez dans un instant.',
    },
    status: {
      draft: 'Brouillon',
      pending_review: 'En revue',
      published: 'Publié',
      refused: 'Refusé',
    },
    lockedTitle: 'Cours en cours de revue',
    lockedText:
      'Le QCM est en lecture seule tant que l’administration n’a pas rendu sa décision.',
    publishedText: 'Ce cours est publié : les modifications enregistrées sont visibles immédiatement par les étudiants.',
    refusedText: 'Ce cours a été refusé : enregistrer le QCM le repasse en brouillon, à resoumettre ensuite.',
  },
  ar: {
    back: 'العودة إلى الدورة',
    builder: 'محرر الاختبار',
    loading: 'جارٍ تحميل الاختبار…',
    retry: 'إعادة المحاولة',
    loadError: 'تعذر تحميل هذا الاختبار.',
    notFound: 'هذا الدرس غير موجود.',
    forbidden: 'وحده مؤلف الدورة يمكنه تعديل هذا الاختبار.',
    notQcm: 'هذا الدرس ليس اختباراً.',
    edit: 'تعديل',
    preview: 'معاينة',
    save: 'حفظ',
    saving: 'جارٍ الحفظ…',
    dirty: 'تعديلات غير محفوظة',
    clean: 'كل شيء محفوظ',
    saved: (count: number) => `تم حفظ ${count} من الأسئلة.`,
    count: (count: number) => `${count} / ${QCM_MAX_QUESTIONS} سؤال`,
    addQuestion: 'إضافة سؤال',
    emptyTitle: 'لا توجد أسئلة بعد',
    emptyText:
      'أضف سؤالك الأول: النص والاقتراحات والإجابة أو الإجابات الصحيحة. يجب أن يحتوي الاختبار على سؤال واحد على الأقل لإرسال الدورة للمراجعة.',
    addFirst: 'إضافة السؤال الأول',
    leaveWarning: 'لديك تعديلات غير محفوظة. هل تريد مغادرة الصفحة دون حفظ؟',
    invalidTitle: 'يحتوي الاختبار على أخطاء',
    invalidQuestions: (numbers: string) => `صحّح الأسئلة: ${numbers}.`,
    needQuestion: 'أضف سؤالاً واحداً على الأقل قبل الحفظ.',
    tooManyQuestions: `يحتوي الاختبار على ${QCM_MAX_QUESTIONS} سؤال كحد أقصى.`,
    saveErrorTitle: 'تعذر الحفظ',
    saveErrors: {
      INVALID_STATE: 'الدورة قيد المراجعة: لا يمكن تعديلها قبل قرار الإدارة.',
      FORBIDDEN: 'وحده مؤلف الدورة يمكنه تعديل هذا الاختبار.',
      NOT_FOUND: 'هذا الدرس لم يعد موجوداً.',
      VALIDATION: 'رفض الخادم الاختبار. تحقق من الأسئلة ثم حاول مجدداً.',
      UNAUTHENTICATED: 'انتهت جلستك. سجّل الدخول في علامة تبويب أخرى ثم حاول مجدداً.',
      generic: 'حدث خطأ. حاول مجدداً بعد قليل.',
    },
    status: {
      draft: 'مسودة',
      pending_review: 'قيد المراجعة',
      published: 'منشورة',
      refused: 'مرفوضة',
    },
    lockedTitle: 'الدورة قيد المراجعة',
    lockedText: 'الاختبار للقراءة فقط إلى أن تصدر الإدارة قرارها.',
    publishedText: 'هذه الدورة منشورة: تظهر التعديلات المحفوظة للطلاب فوراً.',
    refusedText: 'تم رفض هذه الدورة: حفظ الاختبار يعيدها إلى مسودة، ثم يمكنك إعادة إرسالها.',
  },
} as const;

type Strings = (typeof STRINGS)['fr' | 'ar'];

const STATUS_BADGE: Record<CourseStatus, 'neutral' | 'warning' | 'success' | 'danger'> = {
  draft: 'neutral',
  pending_review: 'warning',
  published: 'success',
  refused: 'danger',
};

function useStrings(): Strings {
  return STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
}

/** Retries network/server failures only; 4xx answers are final. */
function retryUnlessClientError(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiClientError && error.statusCode < 500) return false;
  return failureCount < 2;
}

function saveErrorMessage(error: unknown, t: Strings): string {
  if (error instanceof ApiClientError) {
    switch (error.code) {
      case 'INVALID_STATE':
      case 'FORBIDDEN':
      case 'NOT_FOUND':
      case 'VALIDATION':
      case 'UNAUTHENTICATED':
        return t.saveErrors[error.code];
      default:
        break;
    }
  }
  return t.saveErrors.generic;
}

/** Form-level problems found by the shared schema, as one summary above the questions. */
function errorSummary(errors: FieldErrors<BuilderFormValues>, t: Strings): string[] {
  const lines: string[] = [];
  const questionsError = errors.questions;
  if (!questionsError) return lines;
  const root = questionsError.root ?? (questionsError.type ? questionsError : undefined);
  if (root?.type === 'too_small') lines.push(t.needQuestion);
  if (root?.type === 'too_big') lines.push(t.tooManyQuestions);
  if (Array.isArray(questionsError)) {
    const numbers = questionsError
      .map((questionError, index) => (questionError ? index + 1 : null))
      .filter((n): n is number => n !== null);
    if (numbers.length > 0) lines.push(t.invalidQuestions(numbers.join(', ')));
  }
  return lines;
}

export interface QcmBuilderPageProps {
  /** Route course id, for the back link. */
  courseId: string;
  lessonId: string;
}

/**
 * QCM builder (spec §9 QCM builder, `/teach/courses/[id]/lessons/[lessonId]/qcm`).
 * Loads `GET /teacher/lessons/:id`, edits the question set with
 * react-hook-form validated by the shared `qcmBuilderSchema`, and saves it
 * whole with `PUT /teacher/lessons/:id/qcm`.
 */
export const QcmBuilderPage: React.FC<QcmBuilderPageProps> = ({ courseId, lessonId }) => {
  const t = useStrings();
  const lessonQuery = useQuery({
    queryKey: queryKeys.teacherLesson(lessonId),
    queryFn: () => getTeacherLessonDetail(lessonId),
    // The form keeps its own copy; never swap it under the teacher's edits.
    refetchOnWindowFocus: false,
    retry: retryUnlessClientError,
  });
  const lesson = lessonQuery.data;
  const courseQuery = useQuery({
    queryKey: queryKeys.teacherCourseDetail(lesson?.courseId ?? courseId),
    queryFn: () => getTeacherCourseDetail(lesson?.courseId ?? courseId),
    enabled: Boolean(lesson),
    retry: retryUnlessClientError,
  });

  const backHref = `/teach/courses/${encodeURIComponent(lesson?.courseId ?? courseId)}`;

  if (lessonQuery.isPending) {
    return (
      <PageFrame backHref={backHref} t={t}>
        <div className="flex flex-col items-center gap-3 py-16 text-sm text-ink-muted">
          <Spinner size="lg" label={t.loading} />
          <span>{t.loading}</span>
        </div>
      </PageFrame>
    );
  }

  if (lessonQuery.isError || !lesson) {
    const error = lessonQuery.error;
    const code = error instanceof ApiClientError ? error.code : null;
    const message =
      code === 'NOT_FOUND' || code === 'VALIDATION'
        ? t.notFound
        : code === 'FORBIDDEN'
          ? t.forbidden
          : t.loadError;
    const canRetry = code !== 'NOT_FOUND' && code !== 'VALIDATION' && code !== 'FORBIDDEN';
    return (
      <PageFrame backHref={backHref} t={t}>
        <Alert
          variant="danger"
          title={message}
          action={
            canRetry ? (
              <Button variant="outline" size="sm" onClick={() => void lessonQuery.refetch()}>
                {t.retry}
              </Button>
            ) : undefined
          }
        />
      </PageFrame>
    );
  }

  if (lesson.type !== 'qcm' || !lesson.qcm) {
    return (
      <PageFrame backHref={backHref} t={t}>
        <Alert variant="warning" title={t.notQcm} />
      </PageFrame>
    );
  }

  return (
    <QcmBuilderEditor
      key={lesson.id}
      lesson={lesson}
      course={courseQuery.data ?? null}
      backHref={backHref}
      t={t}
    />
  );
};

const PageFrame: React.FC<{
  backHref: string;
  t: Strings;
  header?: React.ReactNode;
  children: React.ReactNode;
}> = ({ backHref, t, header, children }) => (
  <div className="min-h-screen bg-surface-canvas">
    <header className="sticky top-0 z-30 border-b border-line-subtle bg-surface-primary/95 backdrop-blur">
      <div className="mx-auto flex max-w-3xl flex-col gap-3 px-4 py-3 sm:px-6">
        <Link
          href={backHref}
          className="inline-flex min-h-9 items-center gap-1.5 self-start text-sm font-semibold text-brand-azure hover:underline"
        >
          <ArrowLeftIcon className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          <span>{t.back}</span>
        </Link>
        {header}
      </div>
    </header>
    <main className="mx-auto flex max-w-3xl flex-col gap-[var(--space-4)] px-4 py-6 sm:px-6">
      {children}
    </main>
  </div>
);

interface QcmBuilderEditorProps {
  lesson: TeacherLessonDetail;
  course: TeacherCourseDetail | null;
  backHref: string;
  t: Strings;
}

const QcmBuilderEditor: React.FC<QcmBuilderEditorProps> = ({ lesson, course, backHref, t }) => {
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<'edit' | 'preview'>('edit');
  const [previewValues, setPreviewValues] = useState<BuilderFormValues | null>(null);
  const [savedCount, setSavedCount] = useState<number | null>(null);

  const form = useForm<BuilderFormValues, unknown, QcmBuilder>({
    resolver: zodResolver(qcmBuilderSchema),
    defaultValues: toFormValues(lesson.qcm),
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  });
  const { control, formState, getValues, handleSubmit, reset } = form;
  const { fields, append, insert, remove, move } = useFieldArray({ control, name: 'questions' });

  const save = useMutation({
    mutationFn: (input: QcmBuilder) => saveTeacherLessonQcm(lesson.id, input),
    onSuccess: (result, input) => {
      reset(savedToFormValues(input));
      setSavedCount(result.questions);
      // A refused course goes back to draft on save; the lesson now has new question ids (D-37).
      void queryClient.invalidateQueries({ queryKey: queryKeys.teacherCourses });
      void queryClient.invalidateQueries({ queryKey: queryKeys.teacherLesson(lesson.id) });
    },
    onError: (error) => {
      if (error instanceof ApiClientError && error.code === 'INVALID_STATE') {
        void queryClient.invalidateQueries({ queryKey: queryKeys.teacherCourses });
      }
    },
  });

  const isDirty = formState.isDirty;
  const isLocked = course?.status === 'pending_review';
  const disabled = isLocked || save.isPending;
  useUnsavedChangesGuard(isDirty, t.leaveWarning);

  const summary = formState.isSubmitted ? errorSummary(formState.errors, t) : [];

  const onSave = handleSubmit(
    (values) => {
      setSavedCount(null);
      save.mutate(values);
    },
    () => {
      setSavedCount(null);
      setMode('edit');
    }
  );

  const showPreview = () => {
    setPreviewValues(getValues());
    setMode('preview');
  };

  const addQuestion = () => {
    append(emptyQuestion(), { shouldFocus: true });
    setSavedCount(null);
  };

  const header = (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <ListChecksIcon className="h-5 w-5 shrink-0 text-brand-azure" aria-hidden="true" />
        <h1 dir="auto" className="min-w-0 flex-1 truncate font-heading text-lg font-semibold text-brand-navy">
          {lesson.title}
        </h1>
        {course && (
          <Badge variant={STATUS_BADGE[course.status]}>{t.status[course.status]}</Badge>
        )}
      </div>
      {course && (
        <p dir="auto" className="-mt-2 truncate text-xs text-ink-muted">
          {course.title}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="tablist" aria-label={t.builder} className="inline-flex rounded-[var(--radius-md)] border border-line-default bg-surface-secondary p-1">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'edit'}
            onClick={() => setMode('edit')}
            className={[
              'inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-sm)] px-3 text-sm font-semibold transition-colors',
              mode === 'edit' ? 'bg-surface-primary text-brand-navy shadow-sm' : 'text-ink-muted hover:text-ink-primary',
            ].join(' ')}
          >
            <PencilSimpleIcon className="h-4 w-4" aria-hidden="true" />
            <span>{t.edit}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'preview'}
            onClick={showPreview}
            className={[
              'inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-sm)] px-3 text-sm font-semibold transition-colors',
              mode === 'preview' ? 'bg-surface-primary text-brand-navy shadow-sm' : 'text-ink-muted hover:text-ink-primary',
            ].join(' ')}
          >
            <EyeIcon className="h-4 w-4" aria-hidden="true" />
            <span>{t.preview}</span>
          </button>
        </div>
        <div className="flex items-center gap-3">
          <span
            className={[
              'hidden text-xs font-medium sm:inline',
              isDirty ? 'text-[var(--color-semantic-warning-text)]' : 'text-ink-muted',
            ].join(' ')}
            aria-live="polite"
          >
            {isDirty ? t.dirty : t.clean}
          </span>
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={() => void onSave()}
            disabled={isLocked || save.isPending || !isDirty}
            isLoading={save.isPending}
            leftIcon={save.isPending ? undefined : <FloppyDiskIcon className="h-4 w-4" aria-hidden="true" />}
          >
            {save.isPending ? t.saving : t.save}
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <PageFrame backHref={backHref} t={t} header={header}>
      {isLocked && (
        <Alert variant="warning" title={t.lockedTitle}>
          {t.lockedText}
        </Alert>
      )}
      {course?.status === 'published' && <Alert variant="info">{t.publishedText}</Alert>}
      {course?.status === 'refused' && <Alert variant="info">{t.refusedText}</Alert>}

      {save.isError && (
        <Alert variant="danger" title={t.saveErrorTitle}>
          {saveErrorMessage(save.error, t)}
        </Alert>
      )}
      {savedCount !== null && !isDirty && (
        <Alert variant="success">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircleIcon className="h-4 w-4 sm:hidden" aria-hidden="true" />
            <span>{t.saved(savedCount)}</span>
          </span>
        </Alert>
      )}
      {mode === 'edit' && summary.length > 0 && (
        <Alert variant="danger" title={t.invalidTitle}>
          <span className="flex flex-col gap-1">
            {summary.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </span>
        </Alert>
      )}

      {mode === 'preview' ? (
        <QcmBuilderPreview values={previewValues ?? getValues()} isDirty={isDirty} />
      ) : fields.length === 0 ? (
        <Card variant="layered" padding="lg" className="flex flex-col items-center gap-3 text-center">
          <ListChecksIcon className="h-10 w-10 text-brand-azure" aria-hidden="true" />
          <h2 className="font-heading text-base font-semibold text-ink-primary">{t.emptyTitle}</h2>
          <p className="max-w-md text-sm text-ink-muted">{t.emptyText}</p>
          <Button
            type="button"
            variant="primary"
            size="md"
            leftIcon={<PlusIcon className="h-4 w-4" aria-hidden="true" />}
            disabled={disabled}
            onClick={addQuestion}
          >
            {t.addFirst}
          </Button>
        </Card>
      ) : (
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void onSave();
          }}
          className="flex flex-col gap-[var(--space-4)]"
        >
          {fields.map((field, index) => (
            <QuestionEditor
              // Index in the key: a moved question remounts, so its nested
              // options field array re-reads the values at its new path.
              key={`${field.id}-${index}`}
              form={form}
              index={index}
              total={fields.length}
              disabled={disabled}
              onMoveUp={() => move(index, index - 1)}
              onMoveDown={() => move(index, index + 1)}
              onDuplicate={() => insert(index + 1, copyQuestion(getValues(`questions.${index}`)))}
              onRemove={() => remove(index)}
            />
          ))}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button
              type="button"
              variant="outline"
              size="md"
              leftIcon={<PlusIcon className="h-4 w-4" aria-hidden="true" />}
              disabled={disabled || fields.length >= QCM_MAX_QUESTIONS}
              onClick={addQuestion}
            >
              {t.addQuestion}
            </Button>
            <span className="text-xs text-ink-muted tabular-nums">{t.count(fields.length)}</span>
          </div>
        </form>
      )}
    </PageFrame>
  );
};
