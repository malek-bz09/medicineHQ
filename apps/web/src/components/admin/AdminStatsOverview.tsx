'use client';

import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import {
  ArrowClockwiseIcon,
  BookOpenIcon,
  ClipboardTextIcon,
  ShieldIcon,
  UsersIcon,
  type Icon,
} from '@phosphor-icons/react';
import type { AdminStats } from '@mhq/contracts';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { Link } from '@/i18n/navigation';
import { Alert, Button, Card, Spinner } from '@/components/ui';

type Locale = 'fr' | 'ar';

const STRINGS = {
  fr: {
    title: 'Vue d’ensemble',
    subtitle: 'Les files de modération qui vous sont attribuées.',
    loading: 'Chargement des statistiques…',
    error: 'Impossible de charger les statistiques.',
    retry: 'Réessayer',
    emptyTitle: 'Aucune file attribuée',
    emptyText:
      'Votre compte administrateur n’a encore aucune permission de modération. Demandez au super administrateur de vous attribuer une file (comptes, cours ou opportunités).',
    pendingAccounts: 'Comptes en attente',
    pendingCourses: 'Cours en attente',
    pendingOpportunities: 'Opportunités en attente',
    openQueue: 'Ouvrir la file',
  },
  ar: {
    title: 'نظرة عامة',
    subtitle: 'قوائم المراجعة المسندة إليك.',
    loading: 'جارٍ تحميل الإحصائيات…',
    error: 'تعذّر تحميل الإحصائيات.',
    retry: 'إعادة المحاولة',
    emptyTitle: 'لا توجد قائمة مسندة',
    emptyText:
      'لا يملك حساب المشرف الخاص بك أي صلاحية مراجعة بعد. اطلب من المشرف العام أن يسند إليك قائمة (الحسابات أو الدورات أو الفرص).',
    pendingAccounts: 'حسابات بانتظار المراجعة',
    pendingCourses: 'دورات بانتظار المراجعة',
    pendingOpportunities: 'فرص بانتظار المراجعة',
    openQueue: 'فتح القائمة',
  },
} as const satisfies Record<Locale, Record<string, string>>;

type StatKey = keyof AdminStats;

const TILES: { key: StatKey; to: string; icon: Icon }[] = [
  { key: 'pendingAccounts', to: '/admin/accounts', icon: UsersIcon },
  { key: 'pendingCourses', to: '/admin/courses', icon: BookOpenIcon },
  { key: 'pendingOpportunities', to: '/admin/opportunities', icon: ClipboardTextIcon },
];

/** `/admin` landing: one count tile per queue the admin may review (spec §9 Admin). */
export function AdminStatsOverview() {
  const locale: Locale = useLocale() === 'ar' ? 'ar' : 'fr';
  const t = STRINGS[locale];
  const numberFormat = new Intl.NumberFormat(locale === 'ar' ? 'ar-DZ' : 'fr-DZ');

  const { data, isPending, isError, refetch, isFetching } = useQuery({
    queryKey: queryKeys.admin.stats,
    queryFn: () => api<AdminStats>('/admin/stats'),
    staleTime: 30_000,
  });

  let body: ReactNode;
  if (isPending) {
    body = (
      <Card variant="default" padding="lg">
        <div className="flex items-center justify-center gap-3 py-6 text-sm text-ink-secondary">
          <Spinner label={t.loading} />
          <span>{t.loading}</span>
        </div>
      </Card>
    );
  } else if (isError) {
    body = (
      <Alert variant="danger">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span>{t.error}</span>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void refetch()}
            isLoading={isFetching}
            leftIcon={<ArrowClockwiseIcon className="h-4 w-4" aria-hidden />}
          >
            {t.retry}
          </Button>
        </div>
      </Alert>
    );
  } else {
    const tiles = TILES.filter(({ key }) => typeof data[key] === 'number');
    body =
      tiles.length === 0 ? (
        <Card variant="default" padding="lg">
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <ShieldIcon className="h-8 w-8 text-brand-azure" aria-hidden />
            <h2 className="text-lg font-bold text-ink-primary">{t.emptyTitle}</h2>
            <p className="max-w-md text-sm text-ink-secondary">{t.emptyText}</p>
          </div>
        </Card>
      ) : (
        <ul className="grid grid-cols-1 gap-[var(--space-4)] sm:grid-cols-2 lg:grid-cols-3">
          {tiles.map(({ key, to, icon: TileIcon }) => (
            <li key={key} className="min-w-0">
              <Link
                to={to}
                className="group block h-full min-w-0 focus-visible:rounded-[var(--radius-md)]"
                aria-label={`${t[key]}: ${numberFormat.format(data[key] ?? 0)}. ${t.openQueue}`}
              >
                <Card
                  variant="glass-blue"
                  padding="md"
                  className="flex h-full min-w-0 items-end justify-between gap-3"
                >
                  <div className="min-w-0">
                    <span className="block text-xs font-semibold text-brand-navy/80 break-words">
                      {t[key]}
                    </span>
                    <TileIcon
                      className="mt-2 h-5 w-5 text-brand-azure transition-transform group-hover:scale-110"
                      aria-hidden
                    />
                  </div>
                  <p className="shrink-0 text-3xl font-extrabold leading-none tabular-nums text-brand-navy">
                    {numberFormat.format(data[key] ?? 0)}
                  </p>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      );
  }

  return (
    <section className="flex min-w-0 flex-col gap-[var(--space-4)]" aria-busy={isPending}>
      <header className="min-w-0">
        <h1 className="text-2xl font-bold text-ink-primary">{t.title}</h1>
        <p className="mt-1 text-sm text-ink-secondary">{t.subtitle}</p>
      </header>
      {body}
    </section>
  );
}
