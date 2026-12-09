'use client';

import React, { useState } from 'react';
import type { QueryClient } from '@tanstack/react-query';
import { ArrowsClockwiseIcon, CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import type { CourseStatus, OpportunityStatus } from '@mhq/contracts';
import { Alert, Button, Textarea } from '@/components/ui';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/shadcn/dialog';
import { queryKeys } from '@/lib/query-keys';
import { ApiError } from '@/services/apiClient';

/**
 * Shared pieces of the real admin review screens (course queue, opportunity
 * moderation, playlist import, team): FR/AR labels, the required-comment
 * dialog, the pager, and loading/error blocks.
 */

export type AdminLocale = 'fr' | 'ar';

/** Longest refusal comment / removal reason the API accepts (contracts: 2000). */
export const REVIEW_COMMENT_MAX = 2000;

export const PAGE_SIZE = 20;

export const SHARED_STRINGS = {
  fr: {
    loading: 'Chargement…',
    retry: 'Réessayer',
    previous: 'Précédent',
    next: 'Suivant',
    page: 'Page',
    of: 'sur',
    cancel: 'Annuler',
    commentLabel: 'Commentaire (obligatoire)',
    commentRequired: 'Saisissez un commentaire avant de confirmer.',
    counter: 'caractères',
  },
  ar: {
    loading: 'جارٍ التحميل…',
    retry: 'إعادة المحاولة',
    previous: 'السابق',
    next: 'التالي',
    page: 'الصفحة',
    of: 'من',
    cancel: 'إلغاء',
    commentLabel: 'تعليق (إلزامي)',
    commentRequired: 'أدخل تعليقاً قبل التأكيد.',
    counter: 'حرفاً',
  },
} as const satisfies Record<AdminLocale, Record<string, string>>;

export const COURSE_STATUS_LABELS: Record<AdminLocale, Record<CourseStatus, string>> = {
  fr: {
    draft: 'Brouillon',
    pending_review: 'En attente de revue',
    published: 'Publié',
    refused: 'Refusé',
  },
  ar: {
    draft: 'مسودة',
    pending_review: 'بانتظار المراجعة',
    published: 'منشور',
    refused: 'مرفوض',
  },
};

export const OPPORTUNITY_STATUS_LABELS: Record<AdminLocale, Record<OpportunityStatus, string>> = {
  fr: { pending: 'En attente', published: 'Publiée', refused: 'Refusée', removed: 'Retirée' },
  ar: { pending: 'قيد الانتظار', published: 'منشورة', refused: 'مرفوضة', removed: 'محذوفة' },
};

export function courseStatusVariant(status: CourseStatus): 'success' | 'warning' | 'danger' | 'neutral' {
  if (status === 'published') return 'success';
  if (status === 'pending_review') return 'warning';
  if (status === 'refused') return 'danger';
  return 'neutral';
}

export function opportunityStatusVariant(
  status: OpportunityStatus,
): 'success' | 'warning' | 'danger' | 'neutral' {
  if (status === 'published') return 'success';
  if (status === 'pending') return 'warning';
  if (status === 'refused') return 'danger';
  return 'neutral';
}

/** HTTP status of a failed `apiRequest`, or null for network and unknown errors. */
export function errorStatus(error: unknown): number | null {
  return error instanceof ApiError ? error.status : null;
}

/** After a queue decision: refresh the nav badges and overview tiles (GET /admin/stats). */
export function refreshAdminStats(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: queryKeys.admin.stats });
}

export function QueueLoading({ locale }: { locale: AdminLocale }) {
  return (
    <div className="flex flex-col gap-2 p-4 sm:p-5" aria-busy="true">
      <span className="sr-only">{SHARED_STRINGS[locale].loading}</span>
      {[0, 1, 2].map((index) => (
        <div
          key={index}
          className="h-12 rounded-[var(--radius-md)] bg-surface-secondary animate-pulse"
        />
      ))}
    </div>
  );
}

export function QueueError({
  locale,
  title,
  error,
  onRetry,
}: {
  locale: AdminLocale;
  title: string;
  error: Error | null;
  onRetry: () => void;
}) {
  return (
    <Alert
      variant="danger"
      title={title}
      action={
        <Button
          variant="outline"
          size="sm"
          leftIcon={<ArrowsClockwiseIcon className="h-4 w-4" />}
          onClick={onRetry}
        >
          {SHARED_STRINGS[locale].retry}
        </Button>
      }
    >
      {error?.message}
    </Alert>
  );
}

export function AdminPager({
  locale,
  page,
  total,
  pageSize,
  busy,
  onPage,
}: {
  locale: AdminLocale;
  page: number;
  total: number;
  pageSize: number;
  busy: boolean;
  onPage: (page: number) => void;
}) {
  const t = SHARED_STRINGS[locale];
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  if (total <= pageSize) return null;
  return (
    <div className="flex items-center justify-between gap-3 border-t border-line-subtle px-4 sm:px-5 py-3">
      <Button
        variant="outline"
        size="sm"
        disabled={page <= 1 || busy}
        leftIcon={<CaretLeftIcon className="h-4 w-4 rtl:rotate-180" />}
        onClick={() => onPage(Math.max(1, page - 1))}
      >
        {t.previous}
      </Button>
      <span className="text-xs text-ink-muted tabular-nums">
        {t.page} {page} {t.of} {pageCount}
      </span>
      <Button
        variant="outline"
        size="sm"
        disabled={page >= pageCount || busy}
        rightIcon={<CaretRightIcon className="h-4 w-4 rtl:rotate-180" />}
        onClick={() => onPage(Math.min(pageCount, page + 1))}
      >
        {t.next}
      </Button>
    </div>
  );
}

export interface CommentDialogProps {
  locale: AdminLocale;
  open: boolean;
  title: string;
  description: string;
  /** Label of the text field; defaults to "Comment (required)". */
  label?: string;
  confirmLabel: string;
  pending: boolean;
  error: string | null;
  onConfirm: (comment: string) => void;
  onClose: () => void;
}

/**
 * Required-comment dialog for refuse / unpublish / remove. The confirm button
 * stays disabled until the trimmed text is non-empty (the API rejects blanks).
 */
export function CommentDialog({
  locale,
  open,
  title,
  description,
  label,
  confirmLabel,
  pending,
  error,
  onConfirm,
  onClose,
}: CommentDialogProps) {
  const t = SHARED_STRINGS[locale];
  const [comment, setComment] = useState('');
  const [touched, setTouched] = useState(false);
  const trimmed = comment.trim();

  const close = () => {
    setComment('');
    setTouched(false);
    onClose();
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (!trimmed || pending) return;
    onConfirm(trimmed);
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !pending && close()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
          <Textarea
            label={label ?? t.commentLabel}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            onBlur={() => setTouched(true)}
            maxLength={REVIEW_COMMENT_MAX}
            required
            rows={4}
            error={touched && !trimmed ? t.commentRequired : undefined}
          />
          <p className="-mt-2 text-end text-xs text-ink-muted tabular-nums">
            {comment.length} {t.of} {REVIEW_COMMENT_MAX} {t.counter}
          </p>
          {error && (
            <Alert variant="danger" className="text-sm">
              {error}
            </Alert>
          )}
          <div className="flex justify-end gap-2 pt-2 border-t border-line-subtle">
            <Button type="button" variant="outline" onClick={close} disabled={pending}>
              {t.cancel}
            </Button>
            <Button type="submit" variant="danger" disabled={!trimmed} isLoading={pending}>
              {confirmLabel}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
