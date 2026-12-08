'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeftIcon, ArrowsClockwiseIcon } from '@phosphor-icons/react';
import type { AdminAccountDetail as AdminAccountDetailData, Me } from '@mhq/contracts';
import { Alert, Badge, Button, Card } from '@/components/ui';
import { Link } from '@/i18n/navigation';
import { api, ApiClientError } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { AccountDecisionPanel } from './AccountDecisionPanel';
import { AccountDocumentViewer } from './AccountDocumentViewer';
import { AccountGrantsSection } from './AccountGrantsSection';
import {
  ACCOUNT_DECISION_LABELS,
  ACCOUNT_ROLE_LABELS,
  ACCOUNT_STATUS_LABELS,
  ADMIN_ACCOUNT_STRINGS,
  CREDENTIAL_TYPE_LABELS,
  accountStatusVariant,
  formatAdminDate,
} from './adminAccountStrings';

export interface AdminAccountDetailProps {
  accountId: string;
  locale: 'fr' | 'ar';
}

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 min-w-0">
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className="text-sm font-medium text-ink-primary break-words">{children}</dd>
    </div>
  );
}

/**
 * /admin/accounts/[id]: account info and document (GET /admin/accounts/:id),
 * review decisions, and paid course grants (all review_accounts).
 */
export function AdminAccountDetail({ accountId, locale }: AdminAccountDetailProps) {
  const t = ADMIN_ACCOUNT_STRINGS[locale];
  const accountQuery = useQuery({
    queryKey: queryKeys.admin.account(accountId),
    queryFn: () => api<AdminAccountDetailData>(`/admin/accounts/${encodeURIComponent(accountId)}`),
  });
  const meQuery = useQuery({
    queryKey: queryKeys.me,
    queryFn: () => api<Me>('/me'),
    staleTime: 60_000,
  });
  const canReview = meQuery.data?.permissions.includes('review_accounts') ?? false;

  const account = accountQuery.data;
  const backPath = account?.role === 'student' ? '/admin/students' : '/admin/accounts';
  const lastReview = account?.reviews[0];

  return (
    <div className="flex flex-col gap-4 min-w-0">
      <Link
        to={backPath}
        className="inline-flex items-center gap-1.5 self-start text-sm font-semibold text-brand-azure hover:underline"
      >
        <ArrowLeftIcon className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
        {t.back}
      </Link>

      {accountQuery.isLoading ? (
        <Card variant="default" padding="lg">
          <div className="flex flex-col gap-3" aria-busy="true">
            <span className="sr-only">{t.loading}</span>
            <div className="h-6 w-1/2 rounded bg-surface-secondary animate-pulse" />
            <div className="h-4 w-2/3 rounded bg-surface-secondary animate-pulse" />
            <div className="h-20 rounded bg-surface-secondary animate-pulse" />
          </div>
        </Card>
      ) : accountQuery.isError || !account ? (
        <Alert
          variant="danger"
          title={
            accountQuery.error instanceof ApiClientError && accountQuery.error.code === 'NOT_FOUND'
              ? t.notFound
              : t.detailError
          }
          action={
            <Button
              variant="outline"
              size="sm"
              leftIcon={<ArrowsClockwiseIcon className="h-4 w-4" />}
              onClick={() => void accountQuery.refetch()}
            >
              {t.retry}
            </Button>
          }
        >
          {accountQuery.error?.message}
        </Alert>
      ) : (
        <>
          <Card variant="default" padding="lg" className="min-w-0">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-xl font-bold text-ink-primary break-words">{account.name}</h2>
                <p className="text-sm text-brand-azure break-all" dir="ltr">
                  {account.email}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="neutral">{ACCOUNT_ROLE_LABELS[locale][account.role]}</Badge>
                <Badge variant={accountStatusVariant(account.status)}>
                  {ACCOUNT_STATUS_LABELS[locale][account.status]}
                </Badge>
              </div>
            </div>

            {canReview && (
              <div className="mt-5">
                <AccountDecisionPanel
                  account={account}
                  locale={locale}
                  onStale={() => accountQuery.refetch()}
                />
              </div>
            )}

            <h3 className="mt-5 mb-3 text-sm font-bold text-ink-primary">{t.info}</h3>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
              <InfoRow label={t.createdAt}>{formatAdminDate(account.createdAt, locale)}</InfoRow>
              <InfoRow label={t.submittedAt}>
                {formatAdminDate(account.submittedAt, locale)}
              </InfoRow>
              <InfoRow label={t.locale}>{account.locale === 'ar' ? 'العربية' : 'Français'}</InfoRow>
              {!account.profile && <InfoRow label={t.profile}>{t.noProfile}</InfoRow>}
              {account.profile?.kind === 'student' && (
                <>
                  <InfoRow label={t.university}>
                    {locale === 'ar'
                      ? account.profile.university.nameAr
                      : account.profile.university.nameFr}
                  </InfoRow>
                  <InfoRow label={t.major}>
                    {locale === 'ar' ? account.profile.major.nameAr : account.profile.major.nameFr}
                  </InfoRow>
                  <InfoRow label={t.academicYear}>
                    {t.yearLabel} {account.profile.academicYear}
                  </InfoRow>
                </>
              )}
              {account.profile?.kind === 'teacher' && (
                <>
                  <InfoRow label={t.specialty}>{account.profile.specialty}</InfoRow>
                  <InfoRow label={t.credentialType}>
                    {CREDENTIAL_TYPE_LABELS[locale][account.profile.credentialType]}
                  </InfoRow>
                  {account.profile.bio && <InfoRow label={t.bio}>{account.profile.bio}</InfoRow>}
                </>
              )}
              {account.professionalNumber && (
                <InfoRow label={t.professionalNumber}>{account.professionalNumber}</InfoRow>
              )}
              {lastReview && (
                <InfoRow label={t.lastReview}>
                  {ACCOUNT_DECISION_LABELS[locale][lastReview.decision]} ·{' '}
                  {lastReview.reviewedBy.name} · {formatAdminDate(lastReview.createdAt, locale)}
                  {lastReview.comment ? ` — ${lastReview.comment}` : ''}
                </InfoRow>
              )}
            </dl>
          </Card>

          <AccountDocumentViewer
            locale={locale}
            url={account.documentUrl}
            refreshing={accountQuery.isFetching}
            onRefresh={() => void accountQuery.refetch()}
          />

          {canReview && <AccountGrantsSection accountId={account.id} locale={locale} />}
        </>
      )}
    </div>
  );
}
