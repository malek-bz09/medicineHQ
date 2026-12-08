'use client';

import type { AccountStatus, CreateOpportunityInput, Role } from '@mhq/contracts';
import { OPPORTUNITY_DAILY_LIMIT } from '@mhq/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import type { ReactNode } from 'react';
import { StudentShell } from '@/components/layout';
import { Alert, Button, Card, Spinner } from '@/components/ui';
import { Link, useRouter } from '@/i18n/navigation';
import { createOpportunity } from '@/lib/api/opportunities';
import { queryKeys } from '@/lib/query-keys';
import { OpportunityForm } from './OpportunityForm';
import { toUiLocale, useOpportunityLabels } from './shared';

const STRINGS = {
  fr: {
    title: 'Publier une annonce',
    subtitle: `Votre annonce est relue par un administrateur avant d’être publiée. Limite : ${OPPORTUNITY_DAILY_LIMIT} annonces par 24 heures.`,
    submit: 'Envoyer pour validation',
    back: 'Retour aux opportunités',
    loading: 'Chargement…',
    labelsError: 'Impossible de charger les types d’annonce.',
    retry: 'Réessayer',
    pendingTitle: 'Compte en attente de validation',
    pending:
      'Vous pourrez publier une annonce dès qu’un administrateur aura validé votre compte. En attendant, vous pouvez consulter les opportunités.',
    refusedTitle: 'Compte refusé',
    refused:
      'Votre compte doit être validé pour publier une annonce. Consultez le commentaire de l’administrateur dans votre profil.',
    toAccount: 'Voir mon profil',
    roleTitle: 'Publication réservée',
    role: 'Seuls les étudiants et les enseignants peuvent publier une annonce.',
  },
  ar: {
    title: 'نشر إعلان',
    subtitle: `يراجع المشرف إعلانك قبل نشره. الحد الأقصى: ${OPPORTUNITY_DAILY_LIMIT} إعلانات خلال 24 ساعة.`,
    submit: 'إرسال للمراجعة',
    back: 'العودة إلى الفرص',
    loading: 'جارٍ التحميل…',
    labelsError: 'تعذر تحميل أنواع الإعلانات.',
    retry: 'إعادة المحاولة',
    pendingTitle: 'الحساب في انتظار التحقق',
    pending: 'يمكنك نشر إعلان بمجرد أن يتحقق المشرف من حسابك. في الأثناء يمكنك تصفح الفرص.',
    refusedTitle: 'تم رفض الحساب',
    refused: 'يجب التحقق من حسابك لنشر إعلان. اطلع على تعليق المشرف في ملفك الشخصي.',
    toAccount: 'عرض ملفي',
    roleTitle: 'النشر غير متاح',
    role: 'يمكن للطلبة والأساتذة فقط نشر إعلان.',
  },
} as const;

const linkClass =
  'inline-flex min-h-[40px] items-center justify-center rounded-[var(--radius-sm)] border border-line-default bg-surface-primary px-[var(--space-4)] text-sm font-semibold text-ink-primary origami-transition hover:border-brand-azure focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-azure';

export interface NewOpportunityPageProps {
  /** The viewer, from the server guard: only validated students and teachers may post. */
  role: Role;
  status: AccountStatus;
}

/** `/opportunities/new`: the post form, or why the viewer cannot post yet. */
export function NewOpportunityPage({ role, status }: NewOpportunityPageProps) {
  const t = STRINGS[toUiLocale(useLocale())];
  const router = useRouter();
  const queryClient = useQueryClient();
  const labels = useOpportunityLabels();

  const create = useMutation({
    mutationFn: (input: CreateOpportunityInput) => createOpportunity(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.myOpportunities });
      router.push('/me/opportunities');
    },
  });

  const back = (
    <Link href="/opportunities" className={linkClass}>
      {t.back}
    </Link>
  );

  let body: ReactNode;
  if (role !== 'student' && role !== 'teacher') {
    body = (
      <Alert variant="info" title={t.roleTitle} action={back}>
        {t.role}
      </Alert>
    );
  } else if (status === 'pending') {
    body = (
      <Alert variant="warning" title={t.pendingTitle} action={back}>
        {t.pending}
      </Alert>
    );
  } else if (status !== 'validated') {
    body = (
      <Alert
        variant="danger"
        title={t.refusedTitle}
        action={
          <Link href="/account" className={linkClass}>
            {t.toAccount}
          </Link>
        }
      >
        {t.refused}
      </Alert>
    );
  } else if (labels.isPending) {
    body = (
      <div className="flex items-center gap-2 text-sm text-ink-muted">
        <Spinner size="sm" label={t.loading} />
        <span>{t.loading}</span>
      </div>
    );
  } else if (labels.isError) {
    body = (
      <Alert
        variant="danger"
        action={
          <Button variant="outline" size="sm" onClick={() => void labels.refetch()}>
            {t.retry}
          </Button>
        }
      >
        {t.labelsError}
      </Alert>
    );
  } else {
    body = (
      <Card variant="layered" padding="lg" className="max-w-2xl">
        <OpportunityForm
          labels={labels.data}
          submitLabel={t.submit}
          isSubmitting={create.isPending}
          submitError={create.error}
          onSubmit={(values) => create.mutate(values)}
          onCancel={() => router.push('/opportunities')}
        />
      </Card>
    );
  }

  return (
    <StudentShell title={t.title} subtitle={t.subtitle}>
      {body}
    </StudentShell>
  );
}
