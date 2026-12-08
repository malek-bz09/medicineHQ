'use client';

import type { Opportunity } from '@mhq/contracts';
import {
  ArrowsClockwiseIcon,
  BriefcaseIcon,
  CaretLeftIcon,
  CaretRightIcon,
  ListBulletsIcon,
  PlusIcon,
} from '@phosphor-icons/react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import React, { useState } from 'react';
import { StudentShell } from '@/components/layout';
import { useMe } from '@/components/layout/StatusBanner';
import {
  formatDate,
  labelName,
  toUiLocale,
  useOpportunityLabels,
  type UiLocale,
} from '@/components/opportunities/shared';
import { Alert, Badge, Button, Card } from '@/components/ui';
import { Link } from '@/i18n/navigation';
import { getOpportunities, OPPORTUNITY_PAGE_SIZE } from '@/lib/api/opportunities';
import { queryKeys } from '@/lib/query-keys';

const STRINGS = {
  fr: {
    title: 'Opportunités',
    subtitle:
      'Stages, emplois, séminaires et missions freelance partagés par les étudiants et enseignants, publiés après modération.',
    filterLabel: 'Filtrer par type',
    all: 'Toutes',
    newPost: 'Publier une annonce',
    myPosts: 'Mes annonces',
    loading: 'Chargement des opportunités…',
    errorTitle: 'Erreur de chargement',
    error: 'Impossible de charger les opportunités.',
    retry: 'Réessayer',
    emptyTitle: 'Aucune opportunité publiée',
    emptyFiltered: 'Aucune annonce de ce type pour le moment.',
    emptyAll: 'Les annonces apparaissent ici une fois validées par un administrateur.',
    showAll: 'Voir tous les types',
    by: (name: string) => `Par ${name}`,
    published: (date: string) => `Publiée le ${date}`,
    more: 'Lire la suite',
    less: 'Réduire',
    previous: 'Précédent',
    next: 'Suivant',
    pageOf: (page: number, pages: number) => `Page ${page} sur ${pages}`,
  },
  ar: {
    title: 'الفرص',
    subtitle: 'تربصات ووظائف وملتقيات ومهام حرة يشاركها الطلبة والأساتذة، تُنشر بعد المراجعة.',
    filterLabel: 'التصفية حسب النوع',
    all: 'الكل',
    newPost: 'نشر إعلان',
    myPosts: 'إعلاناتي',
    loading: 'جارٍ تحميل الفرص…',
    errorTitle: 'خطأ في التحميل',
    error: 'تعذر تحميل الفرص.',
    retry: 'إعادة المحاولة',
    emptyTitle: 'لا توجد فرص منشورة',
    emptyFiltered: 'لا توجد إعلانات من هذا النوع حالياً.',
    emptyAll: 'تظهر الإعلانات هنا بعد مصادقة المشرف عليها.',
    showAll: 'عرض كل الأنواع',
    by: (name: string) => `بواسطة ${name}`,
    published: (date: string) => `نُشرت في ${date}`,
    more: 'قراءة المزيد',
    less: 'إخفاء',
    previous: 'السابق',
    next: 'التالي',
    pageOf: (page: number, pages: number) => `الصفحة ${page} من ${pages}`,
  },
} as const;

type Strings = (typeof STRINGS)[UiLocale];

const chipClass = (active: boolean) =>
  [
    'inline-flex min-h-[36px] items-center rounded-full border px-[var(--space-3)] text-sm font-medium origami-transition',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-azure',
    active
      ? 'border-brand-azure bg-brand-azure text-ink-inverse'
      : 'border-line-default bg-surface-primary text-ink-secondary hover:border-brand-azure',
  ].join(' ');

const linkButtonClass =
  'inline-flex min-h-[44px] items-center justify-center gap-[var(--space-2)] rounded-[var(--radius-sm)] px-[var(--space-4)] text-sm font-semibold origami-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-azure';

function OpportunityCard({
  opportunity,
  locale,
  t,
}: {
  opportunity: Opportunity;
  locale: UiLocale;
  t: Strings;
}) {
  const [expanded, setExpanded] = useState(false);
  const descriptionId = `opportunity-${opportunity.id}-description`;
  return (
    <Card variant="layered" padding="md" className="flex h-full flex-col gap-[var(--space-3)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge variant="info" icon={<BriefcaseIcon className="h-3 w-3" />}>
          {labelName(opportunity.label, locale)}
        </Badge>
        <span className="text-xs text-ink-muted">
          {t.published(formatDate(opportunity.publishedAt, locale))}
        </span>
      </div>
      <h2 dir="auto" className="text-lg font-bold leading-snug text-ink-primary break-words">
        {opportunity.title}
      </h2>
      <p
        id={descriptionId}
        dir="auto"
        className={`whitespace-pre-line break-words text-sm leading-relaxed text-ink-secondary ${
          expanded ? '' : 'line-clamp-4'
        }`}
      >
        {opportunity.description}
      </p>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-line-subtle pt-[var(--space-3)] text-xs">
        <span dir="auto" className="text-ink-muted">
          {t.by(opportunity.author.name)}
        </span>
        <button
          type="button"
          className="font-semibold text-brand-azure hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-azure"
          aria-expanded={expanded}
          aria-controls={descriptionId}
          onClick={() => setExpanded((value) => !value)}
        >
          {expanded ? t.less : t.more}
        </button>
      </div>
    </Card>
  );
}

/** Published opportunity board (spec §9, D-24): label filter, newest first, paginated. */
export const OpportunitiesPage: React.FC = () => {
  const locale = toUiLocale(useLocale());
  const t = STRINGS[locale];
  const { data: me } = useMe();
  const canPost = me?.role === 'student' || me?.role === 'teacher';

  const [labelId, setLabelId] = useState<string | undefined>(undefined);
  const [page, setPage] = useState(1);

  const labels = useOpportunityLabels();
  const board = useQuery({
    queryKey: queryKeys.opportunities({ labelId, page }),
    queryFn: () => getOpportunities({ labelId, page }),
    placeholderData: keepPreviousData,
  });

  const selectLabel = (next: string | undefined) => {
    setLabelId(next);
    setPage(1);
  };

  const totalPages = board.data
    ? Math.max(1, Math.ceil(board.data.total / OPPORTUNITY_PAGE_SIZE))
    : 1;

  const headerAction = canPost ? (
    <div className="flex flex-wrap gap-[var(--space-2)]">
      <Link
        href="/me/opportunities"
        className={`${linkButtonClass} border border-line-default bg-surface-primary text-ink-primary hover:border-brand-azure`}
      >
        <ListBulletsIcon className="h-4 w-4" aria-hidden="true" />
        <span>{t.myPosts}</span>
      </Link>
      <Link
        href="/opportunities/new"
        className={`${linkButtonClass} origami-grad-deep text-ink-inverse`}
      >
        <PlusIcon className="h-4 w-4" aria-hidden="true" />
        <span>{t.newPost}</span>
      </Link>
    </div>
  ) : undefined;

  const filterBar = labels.data?.length ? (
    <div role="group" aria-label={t.filterLabel} className="flex flex-wrap gap-[var(--space-2)]">
      <button
        type="button"
        className={chipClass(labelId === undefined)}
        aria-pressed={labelId === undefined}
        onClick={() => selectLabel(undefined)}
      >
        {t.all}
      </button>
      {labels.data.map((label) => (
        <button
          key={label.id}
          type="button"
          className={chipClass(labelId === label.id)}
          aria-pressed={labelId === label.id}
          onClick={() => selectLabel(label.id)}
        >
          {labelName(label, locale)}
        </button>
      ))}
    </div>
  ) : undefined;

  let body: React.ReactNode;
  if (board.isPending) {
    body = (
      <div className="grid grid-cols-1 gap-[var(--space-5)] lg:grid-cols-2" aria-busy="true">
        <span className="sr-only">{t.loading}</span>
        {[1, 2, 3, 4].map((idx) => (
          <div
            key={idx}
            className="h-[200px] animate-pulse rounded-[var(--radius-md)] border border-line-subtle bg-surface-primary"
          />
        ))}
      </div>
    );
  } else if (board.isError) {
    body = (
      <Alert
        variant="danger"
        title={t.errorTitle}
        action={
          <Button
            variant="outline"
            size="sm"
            leftIcon={<ArrowsClockwiseIcon className="h-4 w-4" />}
            onClick={() => void board.refetch()}
          >
            {t.retry}
          </Button>
        }
      >
        {t.error}
      </Alert>
    );
  } else if (board.data.items.length === 0) {
    body = (
      <Card variant="layered" padding="lg" className="text-center">
        <BriefcaseIcon className="mx-auto mb-[var(--space-3)] h-9 w-9 text-brand-azure" />
        <h2 className="text-lg font-bold text-ink-primary">{t.emptyTitle}</h2>
        <p className="mt-1 text-sm text-ink-muted">{labelId ? t.emptyFiltered : t.emptyAll}</p>
        {labelId ? (
          <div className="mt-[var(--space-4)] flex justify-center">
            <Button variant="outline" size="sm" onClick={() => selectLabel(undefined)}>
              {t.showAll}
            </Button>
          </div>
        ) : null}
      </Card>
    );
  } else {
    body = (
      <div className="flex flex-col gap-[var(--space-5)]">
        <div
          className={`grid grid-cols-1 gap-[var(--space-5)] lg:grid-cols-2 ${board.isPlaceholderData ? 'opacity-60' : ''}`}
        >
          {board.data.items.map((opportunity) => (
            <OpportunityCard key={opportunity.id} opportunity={opportunity} locale={locale} t={t} />
          ))}
        </div>
        {totalPages > 1 ? (
          <nav className="flex flex-wrap items-center justify-center gap-[var(--space-3)]">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<CaretLeftIcon className="h-4 w-4 rtl:rotate-180" />}
              disabled={page <= 1 || board.isPlaceholderData}
              onClick={() => setPage((value) => Math.max(1, value - 1))}
            >
              {t.previous}
            </Button>
            <span className="text-sm text-ink-muted">{t.pageOf(page, totalPages)}</span>
            <Button
              variant="outline"
              size="sm"
              rightIcon={<CaretRightIcon className="h-4 w-4 rtl:rotate-180" />}
              disabled={page >= totalPages || board.isPlaceholderData}
              onClick={() => setPage((value) => value + 1)}
            >
              {t.next}
            </Button>
          </nav>
        ) : null}
      </div>
    );
  }

  return (
    <StudentShell
      title={t.title}
      subtitle={t.subtitle}
      filterBar={filterBar}
      headerAction={headerAction}
    >
      {body}
    </StudentShell>
  );
};

export default OpportunitiesPage;
