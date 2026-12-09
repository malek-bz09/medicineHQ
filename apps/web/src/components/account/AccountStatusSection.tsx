'use client';

import type { AccountStatus, Me, MeDocumentBody } from '@mhq/contracts';
import { ShieldCheckIcon } from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import { useState } from 'react';
import { DocumentUploadField, type UploadedDocument } from '@/components/onboarding/DocumentUploadField';
import {
  EMPTY_TEACHER_CREDENTIAL,
  TeacherCredentialFields,
  type TeacherCredentialValue,
} from '@/components/onboarding/TeacherCredentialFields';
import { Alert, Badge, Button, Card, type BadgeVariant } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { Link, useRouter } from '@/i18n/navigation';
import { ApiClientError } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { onboardingService } from '@/services/onboardingService';

const STRINGS = {
  fr: {
    title: 'Statut du compte',
    status: {
      incomplete: 'Profil incomplet',
      pending: 'En cours de validation',
      validated: 'Validé',
      refused: 'Refusé',
      suspended: 'Suspendu',
    } satisfies Record<AccountStatus, string>,
    explain: {
      incomplete: 'Complétez votre profil pour accéder à la plateforme.',
      pending:
        'Un administrateur examine votre dossier. Vous pouvez parcourir la plateforme ; l’apprentissage commencera après la validation.',
      validated: 'Votre compte est validé : vous avez accès à toute la plateforme.',
      refused:
        'Votre dossier a été refusé. Envoyez un nouveau justificatif pour qu’il soit réexaminé.',
      suspended: 'Votre compte est suspendu.',
    } satisfies Record<AccountStatus, string>,
    completeProfile: 'Compléter mon profil',
    comment: 'Commentaire de l’administrateur',
    resubmitTitle: 'Envoyer un nouveau justificatif',
    studentDocument: 'Carte d’étudiant ou certificat de scolarité',
    resubmit: 'Renvoyer pour validation',
    required: 'Ce champ est obligatoire.',
    documentRequired: 'Envoyez votre justificatif.',
    uploadRunning: 'Attendez la fin de l’envoi du fichier.',
    success: 'Justificatif envoyé : votre dossier est de nouveau en cours de validation.',
    error: 'Impossible d’envoyer votre justificatif pour le moment. Réessayez.',
    invalidUpload: 'Le justificatif est introuvable ou invalide. Envoyez-le à nouveau.',
    invalidState: 'Votre dossier n’est plus refusé : rechargez la page.',
  },
  ar: {
    title: 'حالة الحساب',
    status: {
      incomplete: 'ملف غير مكتمل',
      pending: 'قيد المراجعة',
      validated: 'مقبول',
      refused: 'مرفوض',
      suspended: 'موقوف',
    } satisfies Record<AccountStatus, string>,
    explain: {
      incomplete: 'أكمل ملفك الشخصي للوصول إلى المنصة.',
      pending: 'يراجع المشرف ملفك. يمكنك تصفح المنصة؛ يبدأ التعلم بعد قبول حسابك.',
      validated: 'تم قبول حسابك: يمكنك الوصول إلى المنصة بالكامل.',
      refused: 'تم رفض ملفك. أرسل وثيقة جديدة لإعادة مراجعته.',
      suspended: 'حسابك موقوف.',
    } satisfies Record<AccountStatus, string>,
    completeProfile: 'إكمال ملفي',
    comment: 'تعليق المشرف',
    resubmitTitle: 'إرسال وثيقة جديدة',
    studentDocument: 'بطاقة الطالب أو شهادة التسجيل',
    resubmit: 'إعادة الإرسال للمراجعة',
    required: 'هذا الحقل مطلوب.',
    documentRequired: 'أرسل الوثيقة المطلوبة.',
    uploadRunning: 'انتظر انتهاء إرسال الملف.',
    success: 'تم إرسال الوثيقة: ملفك قيد المراجعة من جديد.',
    error: 'تعذر إرسال الوثيقة حاليًا. أعد المحاولة.',
    invalidUpload: 'الوثيقة غير موجودة أو غير صالحة. أرسلها مرة أخرى.',
    invalidState: 'لم يعد ملفك مرفوضًا: أعد تحميل الصفحة.',
  },
} as const;

type Strings = (typeof STRINGS)[keyof typeof STRINGS];

const STATUS_BADGE: Record<AccountStatus, BadgeVariant> = {
  incomplete: 'neutral',
  pending: 'warning',
  validated: 'success',
  refused: 'danger',
  suspended: 'danger',
};

/** Status, the admin's latest comment, and re-upload for refused users (spec §9 `/account`). */
export function AccountStatusSection({ me }: { me: Me }) {
  const t = useLocale() === 'ar' ? STRINGS.ar : STRINGS.fr;
  const comment = me.latestReview?.comment?.trim();
  const [justResubmitted, setJustResubmitted] = useState(false);

  return (
    <Card variant="default" padding="lg">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <ShieldCheckIcon className="h-5 w-5 text-brand-azure" aria-hidden="true" />
          <h2 className="text-lg font-bold text-ink-primary">{t.title}</h2>
        </div>
        <Badge variant={STATUS_BADGE[me.status]}>{t.status[me.status]}</Badge>
      </div>
      <p className="mt-[var(--space-3)] text-sm text-ink-secondary">{t.explain[me.status]}</p>

      {justResubmitted && (
        <Alert variant="success" className="mt-[var(--space-4)]">
          {t.success}
        </Alert>
      )}

      {comment && me.status !== 'validated' && (
        <div className="mt-[var(--space-4)] rounded-[var(--radius-sm)] border border-line-subtle bg-surface-secondary p-[var(--space-3)] text-sm">
          <p className="text-xs font-semibold text-ink-muted">{t.comment}</p>
          <p dir="auto" className="mt-1 whitespace-pre-line text-ink-primary">
            {comment}
          </p>
        </div>
      )}

      {me.status === 'incomplete' && (
        <div className="mt-[var(--space-4)]">
          <Link
            href="/onboarding"
            className="inline-flex min-h-[44px] items-center rounded-[var(--radius-sm)] origami-grad-deep px-[var(--space-5)] text-sm font-semibold text-ink-inverse"
          >
            {t.completeProfile}
          </Link>
        </div>
      )}

      {me.status === 'refused' && (
        <ResubmitForm me={me} t={t} onDone={() => setJustResubmitted(true)} />
      )}
    </Card>
  );
}

function ResubmitForm({ me, t, onDone }: { me: Me; t: Strings; onDone: () => void }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { refreshUser } = useAuth();
  const isTeacher = me.role === 'teacher';
  const [document, setDocument] = useState<UploadedDocument | null>(null);
  const [credential, setCredential] = useState<TeacherCredentialValue>(EMPTY_TEACHER_CREDENTIAL);
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const buildBody = (): MeDocumentBody | null => {
    if (!isTeacher) {
      if (!document) return null;
      return { documentKey: document.key };
    }
    if (credential.type === 'diploma') {
      return credential.diploma ? { diplomaKey: credential.diploma.key } : null;
    }
    const number = credential.professionalNumber.trim();
    return number ? { professionalNumber: number } : null;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setServerError(null);
    if (isUploading) {
      setFieldError(t.uploadRunning);
      return;
    }
    const body = buildBody();
    if (!body) {
      setFieldError(
        isTeacher && credential.type === 'professional_number' ? t.required : t.documentRequired,
      );
      return;
    }
    setFieldError(undefined);
    setIsSubmitting(true);
    try {
      await onboardingService.resubmitDocument(body);
      await queryClient.invalidateQueries({ queryKey: queryKeys.me });
      await refreshUser();
      onDone();
      router.refresh();
    } catch (error) {
      if (error instanceof ApiClientError && error.code === 'INVALID_UPLOAD') {
        setServerError(t.invalidUpload);
      } else if (error instanceof ApiClientError && error.code === 'INVALID_STATE') {
        setServerError(t.invalidState);
      } else {
        setServerError(t.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      noValidate
      className="mt-[var(--space-5)] flex flex-col gap-[var(--space-4)] border-t border-line-subtle pt-[var(--space-4)]"
    >
      <h3 className="text-base font-semibold text-ink-primary">{t.resubmitTitle}</h3>
      {serverError && <Alert variant="danger">{serverError}</Alert>}
      {isTeacher ? (
        <TeacherCredentialFields
          value={credential}
          onChange={setCredential}
          onBusyChange={setIsUploading}
          error={fieldError}
          disabled={isSubmitting}
        />
      ) : (
        <DocumentUploadField
          label={t.studentDocument}
          value={document}
          onChange={setDocument}
          onBusyChange={setIsUploading}
          error={fieldError}
          disabled={isSubmitting}
        />
      )}
      <div className="flex justify-end">
        <Button type="submit" variant="primary" isLoading={isSubmitting}>
          {t.resubmit}
        </Button>
      </div>
    </form>
  );
}
