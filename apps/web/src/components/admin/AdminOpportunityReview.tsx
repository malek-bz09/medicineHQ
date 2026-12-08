'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeftIcon, CheckIcon, TrashIcon, XIcon } from '@phosphor-icons/react';
import type { AdminOpportunity, Role } from '@mhq/contracts';
import { Alert, Badge, Button, Card } from '@/components/ui';
import { Link } from '@/i18n/navigation';
import { queryKeys } from '@/lib/query-keys';
import { apiRequest } from '@/services/apiClient';
import { formatAdminDate } from './adminAccountStrings';
import {
  CommentDialog,
  errorStatus,
  OPPORTUNITY_STATUS_LABELS,
  opportunityStatusVariant,
  QueueError,
  refreshAdminStats,
  type AdminLocale,
} from './adminReviewShared';

const STRINGS = {
  fr: {
    back: 'Retour aux annonces',
    loading: 'Chargement de l’annonce…',
    loadError: 'Impossible de charger cette annonce.',
    notFound: 'Cette annonce est introuvable.',
    author: 'Auteur',
    label: 'Type',
    postedAt: 'Déposée le',
    publishedAt: 'Publiée le',
    description: 'Description',
    reviewComment: 'Commentaire de modération',
    publish: 'Publier',
    refuse: 'Refuser',
    remove: 'Retirer',
    refuseTitle: 'Refuser cette annonce',
    refuseText: 'Le commentaire est envoyé à l’auteur pour qu’il corrige son annonce.',
    removeTitle: 'Retirer cette annonce ?',
    removeText:
      'L’annonce disparaît du tableau des opportunités. Le motif est visible par l’auteur dans son espace.',
    reasonLabel: 'Motif (obligatoire)',
    published: 'Annonce publiée, l’auteur est prévenu.',
    refused: 'Annonce refusée, l’auteur est prévenu.',
    removed: 'Annonce retirée.',
    stateChanged: 'Le statut de cette annonce a changé entre-temps. La page a été rechargée.',
    actionError: 'L’action a échoué.',
    noActions: 'Aucune action possible pour ce statut.',
  },
  ar: {
    back: 'العودة إلى الإعلانات',
    loading: 'جارٍ تحميل الإعلان…',
    loadError: 'تعذّر تحميل هذا الإعلان.',
    notFound: 'هذا الإعلان غير موجود.',
    author: 'الناشر',
    label: 'النوع',
    postedAt: 'أُودع في',
    publishedAt: 'نُشر في',
    description: 'الوصف',
    reviewComment: 'تعليق المراجعة',
    publish: 'نشر',
    refuse: 'رفض',
    remove: 'حذف',
    refuseTitle: 'رفض هذا الإعلان',
    refuseText: 'يُرسل التعليق إلى الناشر ليصحّح إعلانه.',
    removeTitle: 'حذف هذا الإعلان؟',
    removeText: 'يختفي الإعلان من لوحة الفرص. يرى الناشر السبب في فضائه.',
    reasonLabel: 'السبب (إلزامي)',
    published: 'تم نشر الإعلان وإعلام الناشر.',
    refused: 'تم رفض الإعلان وإعلام الناشر.',
    removed: 'تم حذف الإعلان.',
    stateChanged: 'تغيّرت حالة هذا الإعلان في الأثناء. تمت إعادة تحميل الصفحة.',
    actionError: 'فشل الإجراء.',
    noActions: 'لا يوجد إجراء ممكن لهذه الحالة.',
  },
} as const satisfies Record<AdminLocale, Record<string, string>>;

const ROLE_LABELS: Record<AdminLocale, Record<Role, string>> = {
  fr: { student: 'Étudiant', teacher: 'Enseignant', admin: 'Admin', super_admin: 'Super admin' },
  ar: { student: 'طالب', teacher: 'أستاذ', admin: 'مشرف', super_admin: 'المشرف العام' },
};

type Action = 'publish' | 'refuse' | 'remove';

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 min-w-0">
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className="text-sm font-medium text-ink-primary break-words">{children}</dd>
    </div>
  );
}

/**
 * /admin/opportunities/[id]: GET /admin/opportunities/:id and publish /
 * refuse (comment) / remove (reason), permission review_opportunities.
 */
export function AdminOpportunityReview({
  opportunityId,
  locale,
}: {
  opportunityId: string;
  locale: AdminLocale;
}) {
  const t = STRINGS[locale];
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<'refuse' | 'remove' | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'danger'; text: string } | null>(
    null,
  );

  const detailKey = queryKeys.admin.opportunity(opportunityId);
  const opportunityQuery = useQuery({
    queryKey: detailKey,
    queryFn: () =>
      apiRequest<AdminOpportunity>(`/admin/opportunities/${encodeURIComponent(opportunityId)}`),
  });

  const decision = useMutation({
    mutationFn: ({ action, text }: { action: Action; text?: string }) =>
      apiRequest<AdminOpportunity>(
        `/admin/opportunities/${encodeURIComponent(opportunityId)}/${action}`,
        {
          method: 'POST',
          body:
            action === 'refuse' ? { comment: text } : action === 'remove' ? { reason: text } : undefined,
        },
      ),
    onSuccess: async (opportunity, { action }) => {
      queryClient.setQueryData(detailKey, opportunity);
      setDialog(null);
      setFeedback({
        kind: 'success',
        text: action === 'publish' ? t.published : action === 'refuse' ? t.refused : t.removed,
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'opportunities'] }),
        // The public board and the author's list change too.
        queryClient.invalidateQueries({ queryKey: ['opportunities'] }),
        refreshAdminStats(queryClient),
      ]);
    },
    onError: async (error) => {
      if (errorStatus(error) === 409) {
        setDialog(null);
        setFeedback({ kind: 'danger', text: t.stateChanged });
        await opportunityQuery.refetch();
        return;
      }
      if (!dialog) setFeedback({ kind: 'danger', text: error.message || t.actionError });
    },
  });

  const run = (action: Action, text?: string) => {
    setFeedback(null);
    decision.mutate({ action, text });
  };

  const opportunity = opportunityQuery.data;
  const isPending = opportunity?.status === 'pending';
  const isPublished = opportunity?.status === 'published';
  const dialogError =
    dialog && decision.isError && errorStatus(decision.error) !== 409
      ? decision.error.message || t.actionError
      : null;

  return (
    <div className="flex flex-col gap-4 min-w-0">
      <Link
        to="/admin/opportunities"
        className="inline-flex items-center gap-1.5 self-start text-sm font-semibold text-brand-azure hover:underline"
      >
        <ArrowLeftIcon className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
        {t.back}
      </Link>

      {opportunityQuery.isLoading ? (
        <Card variant="default" padding="lg">
          <div className="flex flex-col gap-3" aria-busy="true">
            <span className="sr-only">{t.loading}</span>
            <div className="h-6 w-1/2 rounded bg-surface-secondary animate-pulse" />
            <div className="h-24 rounded bg-surface-secondary animate-pulse" />
          </div>
        </Card>
      ) : opportunityQuery.isError || !opportunity ? (
        <QueueError
          locale={locale}
          title={errorStatus(opportunityQuery.error) === 404 ? t.notFound : t.loadError}
          error={opportunityQuery.error}
          onRetry={() => void opportunityQuery.refetch()}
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
              <h2 className="min-w-0 flex-1 text-xl font-bold text-ink-primary break-words">
                {opportunity.title}
              </h2>
              <Badge variant={opportunityStatusVariant(opportunity.status)}>
                {OPPORTUNITY_STATUS_LABELS[locale][opportunity.status]}
              </Badge>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {isPending && (
                <>
                  <Button
                    size="sm"
                    leftIcon={<CheckIcon className="h-4 w-4" weight="bold" />}
                    isLoading={decision.isPending && decision.variables?.action === 'publish'}
                    disabled={decision.isPending}
                    onClick={() => run('publish')}
                  >
                    {t.publish}
                  </Button>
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
                </>
              )}
              {isPublished && (
                <Button
                  size="sm"
                  variant="danger"
                  leftIcon={<TrashIcon className="h-4 w-4" />}
                  disabled={decision.isPending}
                  onClick={() => {
                    decision.reset();
                    setDialog('remove');
                  }}
                >
                  {t.remove}
                </Button>
              )}
              {!isPending && !isPublished && (
                <p className="text-sm text-ink-muted">{t.noActions}</p>
              )}
            </div>

            <dl className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
              <InfoRow label={t.author}>
                {opportunity.author.name} · {ROLE_LABELS[locale][opportunity.author.role]}
                <span className="block text-xs font-normal text-brand-azure break-all" dir="ltr">
                  {opportunity.author.email}
                </span>
              </InfoRow>
              <InfoRow label={t.label}>
                {locale === 'ar' ? opportunity.label.nameAr : opportunity.label.nameFr}
              </InfoRow>
              <InfoRow label={t.postedAt}>{formatAdminDate(opportunity.createdAt, locale)}</InfoRow>
              {opportunity.publishedAt && (
                <InfoRow label={t.publishedAt}>
                  {formatAdminDate(opportunity.publishedAt, locale)}
                </InfoRow>
              )}
            </dl>

            <h3 className="mt-5 mb-1 text-sm font-bold text-ink-primary">{t.description}</h3>
            <p className="text-sm text-ink-secondary whitespace-pre-wrap break-words">
              {opportunity.description}
            </p>

            {opportunity.reviewComment && (
              <>
                <h3 className="mt-5 mb-1 text-sm font-bold text-ink-primary">{t.reviewComment}</h3>
                <p className="text-sm text-ink-secondary whitespace-pre-wrap break-words">
                  {opportunity.reviewComment}
                </p>
              </>
            )}
          </Card>
        </>
      )}

      <CommentDialog
        key={dialog ?? 'closed'}
        locale={locale}
        open={dialog !== null}
        title={dialog === 'remove' ? t.removeTitle : t.refuseTitle}
        description={dialog === 'remove' ? t.removeText : t.refuseText}
        label={dialog === 'remove' ? t.reasonLabel : undefined}
        confirmLabel={dialog === 'remove' ? t.remove : t.refuse}
        pending={decision.isPending}
        error={dialogError}
        onConfirm={(text) => run(dialog ?? 'refuse', text)}
        onClose={() => setDialog(null)}
      />
    </div>
  );
}
