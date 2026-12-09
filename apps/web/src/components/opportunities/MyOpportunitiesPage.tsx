'use client';

import type {
  CreateOpportunityInput,
  MyOpportunity,
  OpportunityLabel,
  OpportunityStatus,
} from '@mhq/contracts';
import {
  ArrowsClockwiseIcon,
  BriefcaseIcon,
  PencilSimpleIcon,
  PlusIcon,
  TrashIcon,
} from '@phosphor-icons/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import { useState, type ReactNode } from 'react';
import { StudentShell } from '@/components/layout';
import { Alert, Badge, Button, Card, type BadgeVariant } from '@/components/ui';
import { Link } from '@/i18n/navigation';
import { deleteOpportunity, getMyOpportunities, updateOpportunity } from '@/lib/api/opportunities';
import { queryKeys } from '@/lib/query-keys';
import { OpportunityErrorAlert } from './OpportunityErrorAlert';
import { OpportunityForm } from './OpportunityForm';
import { formatDate, labelName, toUiLocale, useOpportunityLabels, type UiLocale } from './shared';

const STRINGS = {
  fr: {
    title: 'Mes annonces',
    subtitle:
      'Suivez la modération de vos annonces. Une annonce en attente ou refusée peut être modifiée ; une annonce refusée repasse alors en attente.',
    newPost: 'Publier une annonce',
    board: 'Voir les opportunités',
    loading: 'Chargement de vos annonces…',
    errorTitle: 'Erreur de chargement',
    error: 'Impossible de charger vos annonces.',
    retry: 'Réessayer',
    emptyTitle: 'Aucune annonce',
    empty: 'Vous n’avez encore publié aucune annonce.',
    status: {
      pending: 'En attente de modération',
      published: 'Publiée',
      refused: 'Refusée',
      removed: 'Retirée',
    } satisfies Record<OpportunityStatus, string>,
    refusedComment: 'Motif du refus :',
    removedComment: 'Motif du retrait :',
    created: (date: string) => `Envoyée le ${date}`,
    published: (date: string) => `Publiée le ${date}`,
    edit: 'Modifier',
    save: 'Enregistrer et renvoyer',
    delete: 'Supprimer',
    confirmDelete: 'Supprimer définitivement cette annonce ?',
    confirm: 'Oui, supprimer',
    cancel: 'Annuler',
    labelsError: 'Impossible de charger les types d’annonce.',
  },
  ar: {
    title: 'إعلاناتي',
    subtitle:
      'تابع مراجعة إعلاناتك. يمكن تعديل الإعلان قيد المراجعة أو المرفوض، ويعود الإعلان المرفوض بعد تعديله إلى قيد المراجعة.',
    newPost: 'نشر إعلان',
    board: 'عرض الفرص',
    loading: 'جارٍ تحميل إعلاناتك…',
    errorTitle: 'خطأ في التحميل',
    error: 'تعذر تحميل إعلاناتك.',
    retry: 'إعادة المحاولة',
    emptyTitle: 'لا توجد إعلانات',
    empty: 'لم تنشر أي إعلان بعد.',
    status: {
      pending: 'في انتظار المراجعة',
      published: 'منشور',
      refused: 'مرفوض',
      removed: 'محذوف',
    } satisfies Record<OpportunityStatus, string>,
    refusedComment: 'سبب الرفض:',
    removedComment: 'سبب الحذف:',
    created: (date: string) => `أُرسل في ${date}`,
    published: (date: string) => `نُشر في ${date}`,
    edit: 'تعديل',
    save: 'حفظ وإعادة الإرسال',
    delete: 'حذف',
    confirmDelete: 'هل تريد حذف هذا الإعلان نهائياً؟',
    confirm: 'نعم، احذف',
    cancel: 'إلغاء',
    labelsError: 'تعذر تحميل أنواع الإعلانات.',
  },
} as const;

type Strings = (typeof STRINGS)[UiLocale];

const STATUS_BADGE: Record<OpportunityStatus, BadgeVariant> = {
  pending: 'warning',
  published: 'success',
  refused: 'danger',
  removed: 'neutral',
};

const EDITABLE: ReadonlySet<OpportunityStatus> = new Set(['pending', 'refused']);

const linkButtonClass =
  'inline-flex min-h-[44px] items-center justify-center gap-[var(--space-2)] rounded-[var(--radius-sm)] px-[var(--space-4)] text-sm font-semibold origami-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-azure';

function MyOpportunityCard({
  post,
  labels,
  labelsError,
  locale,
  t,
}: {
  post: MyOpportunity;
  labels: OpportunityLabel[] | undefined;
  labelsError: boolean;
  locale: UiLocale;
  t: Strings;
}) {
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<'view' | 'edit' | 'confirmDelete'>('view');

  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.myOpportunities });

  const save = useMutation({
    mutationFn: (input: CreateOpportunityInput) => updateOpportunity(post.id, input),
    onSuccess: async () => {
      setMode('view');
      await refresh();
    },
  });
  const remove = useMutation({
    mutationFn: () => deleteOpportunity(post.id),
    onSuccess: async () => {
      await Promise.all([
        refresh(),
        // A published post leaves the board too.
        queryClient.invalidateQueries({ queryKey: queryKeys.opportunities() }),
      ]);
    },
  });

  const comment = post.reviewComment?.trim();
  const canEdit = EDITABLE.has(post.status);

  return (
    <Card variant="layered" padding="md" className="flex flex-col gap-[var(--space-3)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={STATUS_BADGE[post.status]}>{t.status[post.status]}</Badge>
          <Badge variant="info" icon={<BriefcaseIcon className="h-3 w-3" />}>
            {labelName(post.label, locale)}
          </Badge>
        </div>
        <span className="text-xs text-ink-muted">
          {post.publishedAt
            ? t.published(formatDate(post.publishedAt, locale))
            : t.created(formatDate(post.createdAt, locale))}
        </span>
      </div>

      {comment && (post.status === 'refused' || post.status === 'removed') ? (
        <Alert variant={post.status === 'refused' ? 'danger' : 'warning'}>
          <span className="font-semibold">
            {post.status === 'refused' ? t.refusedComment : t.removedComment}
          </span>{' '}
          <span dir="auto">{comment}</span>
        </Alert>
      ) : null}

      {mode === 'edit' ? (
        labels ? (
          <OpportunityForm
            labels={labels}
            initial={{ title: post.title, description: post.description, labelId: post.label.id }}
            submitLabel={t.save}
            isSubmitting={save.isPending}
            submitError={save.error}
            onSubmit={(values) => save.mutate(values)}
            onCancel={() => {
              save.reset();
              setMode('view');
            }}
          />
        ) : labelsError ? (
          <Alert variant="danger">{t.labelsError}</Alert>
        ) : null
      ) : (
        <>
          <h2 dir="auto" className="text-lg font-bold leading-snug text-ink-primary break-words">
            {post.title}
          </h2>
          <p
            dir="auto"
            className="whitespace-pre-line break-words text-sm leading-relaxed text-ink-secondary"
          >
            {post.description}
          </p>
        </>
      )}

      {remove.isError ? <OpportunityErrorAlert error={remove.error} /> : null}

      {mode === 'confirmDelete' ? (
        <div className="flex flex-wrap items-center justify-end gap-[var(--space-3)] border-t border-line-subtle pt-[var(--space-3)]">
          <span className="text-sm text-ink-primary">{t.confirmDelete}</span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setMode('view')}
            disabled={remove.isPending}
          >
            {t.cancel}
          </Button>
          <Button
            variant="danger"
            size="sm"
            isLoading={remove.isPending}
            onClick={() => remove.mutate()}
          >
            {t.confirm}
          </Button>
        </div>
      ) : mode === 'view' ? (
        <div className="flex flex-wrap items-center justify-end gap-[var(--space-3)] border-t border-line-subtle pt-[var(--space-3)]">
          {canEdit ? (
            <Button
              variant="outline"
              size="sm"
              leftIcon={<PencilSimpleIcon className="h-4 w-4" />}
              onClick={() => setMode('edit')}
            >
              {t.edit}
            </Button>
          ) : null}
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<TrashIcon className="h-4 w-4" />}
            onClick={() => {
              remove.reset();
              setMode('confirmDelete');
            }}
          >
            {t.delete}
          </Button>
        </div>
      ) : null}
    </Card>
  );
}

/** `/me/opportunities`: own posts in every status, admin comment, edit and delete. */
export function MyOpportunitiesPage() {
  const locale = toUiLocale(useLocale());
  const t = STRINGS[locale];
  const posts = useQuery({ queryKey: queryKeys.myOpportunities, queryFn: getMyOpportunities });
  const labels = useOpportunityLabels();

  const headerAction = (
    <div className="flex flex-wrap gap-[var(--space-2)]">
      <Link
        href="/opportunities"
        className={`${linkButtonClass} border border-line-default bg-surface-primary text-ink-primary hover:border-brand-azure`}
      >
        <span>{t.board}</span>
      </Link>
      <Link
        href="/opportunities/new"
        className={`${linkButtonClass} origami-grad-deep text-ink-inverse`}
      >
        <PlusIcon className="h-4 w-4" aria-hidden="true" />
        <span>{t.newPost}</span>
      </Link>
    </div>
  );

  let body: ReactNode;
  if (posts.isPending) {
    body = (
      <div className="flex flex-col gap-[var(--space-4)]" aria-busy="true">
        <span className="sr-only">{t.loading}</span>
        {[1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="h-[160px] animate-pulse rounded-[var(--radius-md)] border border-line-subtle bg-surface-primary"
          />
        ))}
      </div>
    );
  } else if (posts.isError) {
    body = (
      <Alert
        variant="danger"
        title={t.errorTitle}
        action={
          <Button
            variant="outline"
            size="sm"
            leftIcon={<ArrowsClockwiseIcon className="h-4 w-4" />}
            onClick={() => void posts.refetch()}
          >
            {t.retry}
          </Button>
        }
      >
        {t.error}
      </Alert>
    );
  } else if (posts.data.length === 0) {
    body = (
      <Card variant="layered" padding="lg" className="text-center">
        <BriefcaseIcon className="mx-auto mb-[var(--space-3)] h-9 w-9 text-brand-azure" />
        <h2 className="text-lg font-bold text-ink-primary">{t.emptyTitle}</h2>
        <p className="mt-1 text-sm text-ink-muted">{t.empty}</p>
      </Card>
    );
  } else {
    body = (
      <div className="flex flex-col gap-[var(--space-4)]">
        {posts.data.map((post) => (
          <MyOpportunityCard
            key={post.id}
            post={post}
            labels={labels.data}
            labelsError={labels.isError}
            locale={locale}
            t={t}
          />
        ))}
      </div>
    );
  }

  return (
    <StudentShell title={t.title} subtitle={t.subtitle} headerAction={headerAction}>
      {body}
    </StudentShell>
  );
}
