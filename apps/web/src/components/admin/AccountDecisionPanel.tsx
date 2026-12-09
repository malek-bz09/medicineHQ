'use client';

import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowCounterClockwiseIcon, CheckIcon, ProhibitIcon, XIcon } from '@phosphor-icons/react';
import type { AccountStatus, AdminAccountDetail } from '@mhq/contracts';
import { Alert, Button } from '@/components/ui';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/shadcn/dialog';
import { api, ApiClientError } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { CommentDialog, refreshAdminStats, type AdminLocale } from './adminReviewShared';

const STRINGS = {
  fr: {
    actions: 'Décision',
    validate: 'Valider',
    refuse: 'Refuser',
    suspend: 'Suspendre',
    unsuspend: 'Réactiver',
    noActions: 'Aucune décision possible dans ce statut.',
    refuseTitle: 'Refuser ce compte ?',
    refuseText:
      'Le commentaire est envoyé par e-mail à l’utilisateur pour qu’il corrige son dossier.',
    suspendTitle: 'Suspendre ce compte ?',
    suspendText:
      'L’utilisateur est déconnecté partout et ne peut plus se connecter tant que le compte est suspendu.',
    cancel: 'Annuler',
    validated: 'Compte validé. Un e-mail a été envoyé à l’utilisateur.',
    refused: 'Compte refusé. Le commentaire a été envoyé à l’utilisateur.',
    suspended: 'Compte suspendu.',
    unsuspended: 'Compte réactivé.',
    stateChanged:
      'Le statut de ce compte a changé entre-temps. La page a été rechargée : vérifiez avant de décider.',
    forbidden: 'Vous n’avez pas la permission de gérer les comptes.',
    notFound: 'Ce compte est introuvable.',
    invalidComment: 'Le commentaire est obligatoire (2000 caractères au plus).',
    generic: 'L’opération a échoué. Réessayez.',
  },
  ar: {
    actions: 'القرار',
    validate: 'قبول',
    refuse: 'رفض',
    suspend: 'إيقاف',
    unsuspend: 'إعادة التفعيل',
    noActions: 'لا يوجد قرار ممكن في هذه الحالة.',
    refuseTitle: 'رفض هذا الحساب؟',
    refuseText: 'يُرسل التعليق إلى المستخدم عبر البريد الإلكتروني ليصحح ملفه.',
    suspendTitle: 'إيقاف هذا الحساب؟',
    suspendText: 'يتم تسجيل خروج المستخدم من كل الأجهزة ولا يمكنه الدخول ما دام الحساب موقوفاً.',
    cancel: 'إلغاء',
    validated: 'تم قبول الحساب وإرسال بريد إلكتروني إلى المستخدم.',
    refused: 'تم رفض الحساب وإرسال التعليق إلى المستخدم.',
    suspended: 'تم إيقاف الحساب.',
    unsuspended: 'تمت إعادة تفعيل الحساب.',
    stateChanged:
      'تغيرت حالة هذا الحساب في الأثناء. تمت إعادة تحميل الصفحة: تحقق قبل اتخاذ القرار.',
    forbidden: 'ليست لديك صلاحية إدارة الحسابات.',
    notFound: 'هذا الحساب غير موجود.',
    invalidComment: 'التعليق إلزامي (2000 حرف على الأكثر).',
    generic: 'فشلت العملية. أعد المحاولة.',
  },
} as const satisfies Record<AdminLocale, Record<string, string>>;

type Strings = (typeof STRINGS)[AdminLocale];
export type AccountAction = 'validate' | 'refuse' | 'suspend' | 'unsuspend';

/** Statuses each action may start from (API `ALLOWED_FROM`, D-22). */
const ALLOWED_FROM: Record<AccountAction, readonly AccountStatus[]> = {
  validate: ['pending', 'refused'],
  refuse: ['pending'],
  suspend: ['incomplete', 'pending', 'validated', 'refused'],
  unsuspend: ['suspended'],
};

export function allowedAccountActions(status: AccountStatus): AccountAction[] {
  return (Object.keys(ALLOWED_FROM) as AccountAction[]).filter((action) =>
    ALLOWED_FROM[action].includes(status),
  );
}

const SUCCESS_KEY: Record<AccountAction, keyof Strings> = {
  validate: 'validated',
  refuse: 'refused',
  suspend: 'suspended',
  unsuspend: 'unsuspended',
};

/** User-facing message for a failed decision, by API error code. */
function errorMessage(error: unknown, t: Strings): string {
  if (!(error instanceof ApiClientError)) return t.generic;
  switch (error.code) {
    case 'FORBIDDEN':
    case 'MISSING_PERMISSION':
      return t.forbidden;
    case 'NOT_FOUND':
      return t.notFound;
    case 'VALIDATION':
      return t.invalidComment;
    case 'INVALID_STATE':
      return t.stateChanged;
    default:
      return t.generic;
  }
}

export interface AccountDecisionPanelProps {
  account: AdminAccountDetail;
  locale: AdminLocale;
  /** Reload the account after a stale-status refusal (409 INVALID_STATE). */
  onStale: () => Promise<unknown>;
}

/**
 * Validate / Refuse (required comment) / Suspend (confirmation) / Unsuspend
 * on /admin/accounts/[id]. Only the actions the current status allows are shown.
 */
export function AccountDecisionPanel({ account, locale, onStale }: AccountDecisionPanelProps) {
  const t = STRINGS[locale];
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<'refuse' | 'suspend' | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'danger'; text: string } | null>(
    null,
  );

  const decision = useMutation({
    mutationFn: ({ action, comment }: { action: AccountAction; comment?: string }) =>
      api<AdminAccountDetail>(`/admin/accounts/${encodeURIComponent(account.id)}/${action}`, {
        method: 'POST',
        body: comment === undefined ? undefined : JSON.stringify({ comment }),
      }),
    onSuccess: async (updated, { action }) => {
      queryClient.setQueryData(queryKeys.admin.account(account.id), updated);
      setDialog(null);
      setFeedback({ kind: 'success', text: t[SUCCESS_KEY[action]] });
      await Promise.all([
        // List queries only: `['admin', 'accounts', <filters>]`, not the per-account grants.
        queryClient.invalidateQueries({
          queryKey: ['admin', 'accounts'],
          predicate: (query) => typeof query.queryKey[2] !== 'string',
        }),
        refreshAdminStats(queryClient),
      ]);
    },
    onError: async (error) => {
      if (error instanceof ApiClientError && error.code === 'INVALID_STATE') {
        setDialog(null);
        setFeedback({ kind: 'danger', text: t.stateChanged });
        await onStale();
        return;
      }
      if (!dialog) setFeedback({ kind: 'danger', text: errorMessage(error, t) });
    },
  });

  const run = (action: AccountAction, comment?: string) => {
    setFeedback(null);
    decision.mutate({ action, comment });
  };

  const openDialog = (kind: 'refuse' | 'suspend') => {
    decision.reset();
    setFeedback(null);
    setDialog(kind);
  };

  const allowed = allowedAccountActions(account.status);
  const busy = decision.isPending;
  const pendingAction = busy ? decision.variables?.action : undefined;
  const dialogError =
    dialog &&
    decision.isError &&
    !(decision.error instanceof ApiClientError && decision.error.code === 'INVALID_STATE')
      ? errorMessage(decision.error, t)
      : null;

  return (
    <div className="flex flex-col gap-3">
      {feedback && (
        <Alert variant={feedback.kind} role="status">
          {feedback.text}
        </Alert>
      )}

      <div>
        <h3 className="mb-2 text-sm font-bold text-ink-primary">{t.actions}</h3>
        <div className="flex flex-wrap gap-2">
          {allowed.includes('validate') && (
            <Button
              size="sm"
              leftIcon={<CheckIcon className="h-4 w-4" weight="bold" />}
              isLoading={pendingAction === 'validate'}
              disabled={busy}
              onClick={() => run('validate')}
            >
              {t.validate}
            </Button>
          )}
          {allowed.includes('refuse') && (
            <Button
              size="sm"
              variant="danger"
              leftIcon={<XIcon className="h-4 w-4" weight="bold" />}
              disabled={busy}
              onClick={() => openDialog('refuse')}
            >
              {t.refuse}
            </Button>
          )}
          {allowed.includes('unsuspend') && (
            <Button
              size="sm"
              leftIcon={<ArrowCounterClockwiseIcon className="h-4 w-4" weight="bold" />}
              isLoading={pendingAction === 'unsuspend'}
              disabled={busy}
              onClick={() => run('unsuspend')}
            >
              {t.unsuspend}
            </Button>
          )}
          {allowed.includes('suspend') && (
            <Button
              size="sm"
              variant="outline"
              leftIcon={<ProhibitIcon className="h-4 w-4" />}
              disabled={busy}
              onClick={() => openDialog('suspend')}
            >
              {t.suspend}
            </Button>
          )}
          {allowed.length === 0 && <p className="text-sm text-ink-muted">{t.noActions}</p>}
        </div>
      </div>

      <CommentDialog
        key={dialog === 'refuse' ? 'refuse-open' : 'refuse-closed'}
        locale={locale}
        open={dialog === 'refuse'}
        title={t.refuseTitle}
        description={t.refuseText}
        confirmLabel={t.refuse}
        pending={busy}
        error={dialog === 'refuse' ? dialogError : null}
        onConfirm={(comment) => run('refuse', comment)}
        onClose={() => setDialog(null)}
      />

      <Dialog
        open={dialog === 'suspend'}
        onOpenChange={(open) => !open && !busy && setDialog(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t.suspendTitle}</DialogTitle>
            <DialogDescription>{t.suspendText}</DialogDescription>
          </DialogHeader>
          {dialog === 'suspend' && dialogError && (
            <Alert variant="danger" className="text-sm">
              {dialogError}
            </Alert>
          )}
          <div className="flex justify-end gap-2 pt-2 border-t border-line-subtle">
            <Button variant="outline" disabled={busy} onClick={() => setDialog(null)}>
              {t.cancel}
            </Button>
            <Button variant="danger" isLoading={busy} onClick={() => run('suspend')}>
              {t.suspend}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
