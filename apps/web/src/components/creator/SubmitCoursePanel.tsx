'use client';

import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { PaperPlaneTiltIcon } from '@phosphor-icons/react';
import {
  courseSubmitIssueSchema,
  type CourseSubmitIssue,
  type TeacherCourseDetail,
} from '@mhq/contracts';
import { Alert, Button, Card } from '@/components/ui';
import { useMe } from '@/components/layout/StatusBanner';
import { Link } from '@/i18n/navigation';
import { ApiClientError } from '@/lib/api';
import { submitTeacherCourse } from '@/lib/api/creator';
import { queryKeys } from '@/lib/query-keys';
import { ConfirmDialog } from './BuilderDialogs';
import { builderErrorMessage, qcmBuilderHref, useCreatorLocale } from './courseBuilderShared';

const STRINGS = {
  fr: {
    title: 'Soumettre pour revue',
    draftHint:
      'Un administrateur relit le cours avant sa publication. Vous ne pourrez plus le modifier pendant la revue.',
    pendingHint: 'Le cours est en revue. Vous serez notifié par e-mail de la décision.',
    publishedHint:
      'Le cours est publié. Vos modifications sont visibles immédiatement par les étudiants.',
    submit: 'Soumettre',
    confirmTitle: 'Soumettre ce cours pour revue ?',
    confirmBody:
      'Le cours sera verrouillé jusqu’à la décision de l’administrateur : vous ne pourrez plus le modifier ni modifier ses QCM.',
    confirm: 'Soumettre',
    cancel: 'Annuler',
    submitted: 'Cours soumis. Il est maintenant en revue.',
    disabledReason: 'Soumission impossible :',
    accountPending: 'votre compte enseignant n’est pas encore validé par un administrateur.',
    accountRefused: 'votre dossier enseignant a été refusé ; mettez-le à jour depuis votre compte.',
    accountOther: 'votre compte n’est pas validé.',
    noLessons: 'ajoutez au moins une leçon.',
    missingFile: (title: string) => `la leçon « ${title} » n’a pas de fichier.`,
    missingUrl: (title: string) => `la leçon « ${title} » n’a pas de lien.`,
    issueTitle: 'Le cours ne peut pas encore être soumis',
    issue: {
      no_lessons: 'Ajoutez au moins une leçon au cours.',
      qcm_without_questions: 'Ce QCM n’a aucune question : ajoutez-en au moins une.',
      missing_file: 'Cette leçon n’a pas de fichier : téléversez-le.',
      missing_url: 'Cette leçon n’a pas de lien : ajoutez une adresse http ou https.',
    },
    lesson: 'Leçon :',
    editQuestions: 'Ajouter des questions',
    statusChanged: 'Le statut du cours a changé. La page a été actualisée.',
    account: 'Voir mon compte',
  },
  ar: {
    title: 'الإرسال للمراجعة',
    draftHint: 'يراجع المشرف الدرس قبل نشره. لن تتمكن من تعديله أثناء المراجعة.',
    pendingHint: 'الدرس قيد المراجعة. سيصلك بريد إلكتروني بالقرار.',
    publishedHint: 'الدرس منشور. تظهر تعديلاتك للطلاب فورًا.',
    submit: 'إرسال',
    confirmTitle: 'إرسال هذا الدرس للمراجعة؟',
    confirmBody: 'سيُقفل الدرس حتى قرار المشرف: لن تتمكن من تعديله أو تعديل اختباراته.',
    confirm: 'إرسال',
    cancel: 'إلغاء',
    submitted: 'تم إرسال الدرس. هو الآن قيد المراجعة.',
    disabledReason: 'لا يمكن الإرسال:',
    accountPending: 'لم يوافق المشرف على حساب الأستاذ بعد.',
    accountRefused: 'تم رفض ملف الأستاذ؛ حدّثه من صفحة حسابك.',
    accountOther: 'حسابك غير مُصادق عليه.',
    noLessons: 'أضف درسًا واحدًا على الأقل.',
    missingFile: (title: string) => `الدرس «${title}» بلا ملف.`,
    missingUrl: (title: string) => `الدرس «${title}» بلا رابط.`,
    issueTitle: 'لا يمكن إرسال الدرس بعد',
    issue: {
      no_lessons: 'أضف درسًا واحدًا على الأقل.',
      qcm_without_questions: 'هذا الاختبار بلا أسئلة: أضف سؤالًا واحدًا على الأقل.',
      missing_file: 'هذا الدرس بلا ملف: ارفعه.',
      missing_url: 'هذا الدرس بلا رابط: أضف عنوان http أو https.',
    },
    lesson: 'الدرس:',
    editQuestions: 'إضافة أسئلة',
    statusChanged: 'تغيّرت حالة الدرس. تم تحديث الصفحة.',
    account: 'عرض حسابي',
  },
} as const;

/**
 * Local check mirroring the API's content rules (C-33) so the button can say
 * why it is disabled. QCM questions are only known to the API: an empty QCM
 * comes back as a 409 `INVALID_STATE` with `details`.
 */
function localIssue(course: TeacherCourseDetail): CourseSubmitIssue | null {
  const lessons = course.modules.flatMap((chapter) => chapter.lessons);
  if (lessons.length === 0) return { reason: 'no_lessons' };
  for (const lesson of lessons) {
    if (
      (lesson.type === 'video' || lesson.type === 'slides' || lesson.type === 'file') &&
      !lesson.fileKey
    ) {
      return { reason: 'missing_file', lessonId: lesson.id, lessonTitle: lesson.title };
    }
    if (lesson.type === 'link' && !lesson.externalUrl) {
      return { reason: 'missing_url', lessonId: lesson.id, lessonTitle: lesson.title };
    }
  }
  return null;
}

/** Submit for review with confirmation (spec §7 Course lifecycle, #32). */
export function SubmitCoursePanel({ course }: { course: TeacherCourseDetail }) {
  const locale = useCreatorLocale();
  const t = STRINGS[locale];
  const queryClient = useQueryClient();
  const { data: me } = useMe();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [issue, setIssue] = useState<CourseSubmitIssue | null>(null);
  const [message, setMessage] = useState<{ kind: 'success' | 'danger'; text: string } | null>(null);

  const submit = useMutation({
    mutationFn: () => submitTeacherCourse(course.id),
    onSuccess: (detail) => {
      queryClient.setQueryData(queryKeys.teacherCourse(detail.id), detail);
      void queryClient.invalidateQueries({ queryKey: queryKeys.teacherCourses, exact: true });
      setConfirmOpen(false);
      setIssue(null);
      setMessage({ kind: 'success', text: t.submitted });
    },
    onError: (error) => {
      setConfirmOpen(false);
      if (error instanceof ApiClientError && error.code === 'INVALID_STATE') {
        const parsed = courseSubmitIssueSchema.safeParse(error.details);
        if (parsed.success) {
          setIssue(parsed.data);
          setMessage(null);
          return;
        }
        // Wrong status (someone else changed it): reload the course.
        void queryClient.invalidateQueries({ queryKey: queryKeys.teacherCourse(course.id) });
        setMessage({ kind: 'danger', text: t.statusChanged });
        return;
      }
      if (error instanceof ApiClientError && error.code.startsWith('ACCOUNT_')) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.me });
      }
      setMessage({ kind: 'danger', text: builderErrorMessage(error, locale) });
    },
  });

  if (course.status === 'pending_review' || course.status === 'published') {
    return (
      <Card variant="default" padding="md" className="flex flex-col gap-2">
        <h2 className="text-base font-bold text-ink-primary">{t.title}</h2>
        <p className="text-sm text-ink-secondary">
          {course.status === 'published' ? t.publishedHint : t.pendingHint}
        </p>
        {message && <Alert variant={message.kind}>{message.text}</Alert>}
      </Card>
    );
  }

  const accountReason =
    !me || me.status === 'validated'
      ? null
      : me.status === 'pending'
        ? t.accountPending
        : me.status === 'refused'
          ? t.accountRefused
          : t.accountOther;
  const local = localIssue(course);
  const contentReason = !local
    ? null
    : local.reason === 'no_lessons'
      ? t.noLessons
      : local.reason === 'missing_url'
        ? t.missingUrl(local.lessonTitle ?? '')
        : t.missingFile(local.lessonTitle ?? '');
  const reason = accountReason ?? contentReason;
  const disabled = !me || Boolean(reason) || submit.isPending;

  return (
    <Card variant="default" padding="md" className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-base font-bold text-ink-primary">{t.title}</h2>
          <p className="mt-1 text-sm text-ink-secondary">{t.draftHint}</p>
        </div>
        <Button
          type="button"
          variant="primary"
          disabled={disabled}
          aria-describedby={reason ? 'submit-disabled-reason' : undefined}
          leftIcon={<PaperPlaneTiltIcon className="h-4 w-4 rtl:-scale-x-100" />}
          onClick={() => {
            setMessage(null);
            setConfirmOpen(true);
          }}
          className="shrink-0"
        >
          {t.submit}
        </Button>
      </div>

      {reason && (
        <p
          id="submit-disabled-reason"
          className="text-sm text-[var(--color-semantic-warning-text)]"
        >
          <span className="font-semibold">{t.disabledReason}</span> <span dir="auto">{reason}</span>
          {accountReason && (
            <>
              {' '}
              <Link href="/account" className="font-semibold underline">
                {t.account}
              </Link>
            </>
          )}
        </p>
      )}

      {issue && (
        <Alert variant="danger" title={t.issueTitle}>
          <p>{t.issue[issue.reason]}</p>
          {issue.lessonTitle && (
            <p className="mt-1">
              {t.lesson}{' '}
              <span dir="auto" className="font-semibold">
                {issue.lessonTitle}
              </span>
            </p>
          )}
          {issue.reason === 'qcm_without_questions' && issue.lessonId && (
            <Link
              href={qcmBuilderHref(course.id, issue.lessonId)}
              className="mt-2 inline-block font-semibold underline"
            >
              {t.editQuestions}
            </Link>
          )}
        </Alert>
      )}
      {message && <Alert variant={message.kind}>{message.text}</Alert>}

      <ConfirmDialog
        open={confirmOpen}
        title={t.confirmTitle}
        description={t.confirmBody}
        confirmLabel={t.confirm}
        cancelLabel={t.cancel}
        busy={submit.isPending}
        onConfirm={() => submit.mutate()}
        onClose={() => setConfirmOpen(false)}
      />
    </Card>
  );
}
