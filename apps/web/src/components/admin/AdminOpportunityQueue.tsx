'use client';

import React, { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  opportunityStatusSchema,
  type AdminOpportunityList,
  type OpportunityStatus,
} from '@mhq/contracts';
import { Badge, Card, Select } from '@/components/ui';
import { Link } from '@/i18n/navigation';
import { queryKeys } from '@/lib/query-keys';
import { apiRequest } from '@/services/apiClient';
import { formatAdminDate } from './adminAccountStrings';
import {
  AdminPager,
  OPPORTUNITY_STATUS_LABELS,
  opportunityStatusVariant,
  PAGE_SIZE,
  QueueError,
  QueueLoading,
  type AdminLocale,
} from './adminReviewShared';

const STRINGS = {
  fr: {
    title: 'Annonces',
    subtitle: 'Les plus anciennes d’abord. Ouvrez une annonce pour la publier, la refuser ou la retirer.',
    status: 'Statut',
    total: 'annonces',
    postedAt: 'Déposée le',
    open: 'Ouvrir',
    loadError: 'Impossible de charger les annonces.',
    empty: 'Aucune annonce pour ce statut.',
  },
  ar: {
    title: 'الإعلانات',
    subtitle: 'الأقدم أولاً. افتح إعلاناً لنشره أو رفضه أو حذفه.',
    status: 'الحالة',
    total: 'إعلان',
    postedAt: 'أُودع في',
    open: 'فتح',
    loadError: 'تعذّر تحميل الإعلانات.',
    empty: 'لا توجد إعلانات بهذه الحالة.',
  },
} as const satisfies Record<AdminLocale, Record<string, string>>;

/** /admin/opportunities: GET /admin/opportunities (review_opportunities), oldest first. */
export function AdminOpportunityQueue({ locale }: { locale: AdminLocale }) {
  const t = STRINGS[locale];
  const statusLabels = OPPORTUNITY_STATUS_LABELS[locale];
  const [status, setStatus] = useState<OpportunityStatus>('pending');
  const [page, setPage] = useState(1);

  const filters = { status, page, pageSize: PAGE_SIZE };
  const query = useQuery({
    queryKey: queryKeys.admin.opportunities(filters),
    queryFn: () => {
      const params = new URLSearchParams({
        status,
        page: String(page),
        pageSize: String(PAGE_SIZE),
      });
      return apiRequest<AdminOpportunityList>(`/admin/opportunities?${params.toString()}`);
    },
    placeholderData: keepPreviousData,
  });
  const data = query.data;

  return (
    <Card variant="default" padding="none" className="overflow-hidden min-w-0">
      <div className="border-b border-line-subtle px-4 sm:px-5 py-4 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-ink-primary truncate">{t.title}</h2>
          <p className="text-xs text-ink-muted">
            {t.subtitle}
            {data ? ` · ${data.total} ${t.total}` : ''}
          </p>
        </div>
        <div className="w-full sm:w-56">
          <Select
            label={t.status}
            value={status}
            onChange={(event) => {
              setStatus(opportunityStatusSchema.parse(event.target.value));
              setPage(1);
            }}
            options={opportunityStatusSchema.options.map((value) => ({
              value,
              label: statusLabels[value],
            }))}
          />
        </div>
      </div>

      {query.isLoading ? (
        <QueueLoading locale={locale} />
      ) : query.isError ? (
        <div className="p-4 sm:p-5">
          <QueueError
            locale={locale}
            title={t.loadError}
            error={query.error}
            onRetry={() => void query.refetch()}
          />
        </div>
      ) : !data || data.items.length === 0 ? (
        <p className="px-4 sm:px-5 py-10 text-center text-sm text-ink-muted">{t.empty}</p>
      ) : (
        <ul className="divide-y divide-line-subtle">
          {data.items.map((opportunity) => (
            <li key={opportunity.id}>
              <Link
                to={`/admin/opportunities/${opportunity.id}`}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 sm:px-5 py-3.5 hover:bg-surface-secondary/45 origami-transition"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-ink-primary break-words">{opportunity.title}</p>
                  <p className="text-xs text-ink-secondary truncate">{opportunity.author.name}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:gap-3 shrink-0">
                  <Badge variant="info">
                    {locale === 'ar' ? opportunity.label.nameAr : opportunity.label.nameFr}
                  </Badge>
                  <span className="text-xs text-ink-muted tabular-nums">
                    {t.postedAt} {formatAdminDate(opportunity.createdAt, locale)}
                  </span>
                  <Badge variant={opportunityStatusVariant(opportunity.status)}>
                    {statusLabels[opportunity.status]}
                  </Badge>
                  <span className="text-sm font-semibold text-brand-azure">{t.open}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {data && (
        <AdminPager
          locale={locale}
          page={page}
          total={data.total}
          pageSize={data.pageSize}
          busy={query.isFetching}
          onPage={setPage}
        />
      )}
    </Card>
  );
}
