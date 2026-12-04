'use client';

import type { Me } from '@mhq/contracts';
import { ClockIcon, WarningCircleIcon } from '@phosphor-icons/react';
import { useQuery } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';

const STRINGS = {
  fr: {
    pendingTitle: 'Compte en cours de validation',
    pendingBody:
      'Vous pouvez parcourir le catalogue, la banque de QCM et les opportunités. Les cours et les QCM s’ouvriront dès qu’un administrateur aura validé votre compte.',
    refusedTitle: 'Votre dossier a été refusé',
    refusedBody:
      'Vous pouvez continuer à parcourir la plateforme. Pour apprendre, envoyez un nouveau justificatif depuis votre compte.',
    comment: 'Commentaire de l’administrateur :',
    link: 'Voir mon compte',
  },
  ar: {
    pendingTitle: 'حسابك قيد المراجعة',
    pendingBody:
      'يمكنك تصفح الدروس وبنك الأسئلة والفرص. ستُفتح الدروس والاختبارات بمجرد أن يوافق المشرف على حسابك.',
    refusedTitle: 'تم رفض ملفك',
    refusedBody: 'يمكنك مواصلة تصفح المنصة. للتعلم، أرسل وثيقة جديدة من صفحة حسابك.',
    comment: 'تعليق المشرف:',
    link: 'عرض حسابي',
  },
} as const;

/** Shared GET /api/me query for client components (spec §9). */
export function useMe() {
  return useQuery({ queryKey: queryKeys.me, queryFn: () => api<Me>('/me') });
}

/**
 * Pending / refused banner with the admin's comment (spec §9 "Data and auth").
 * Renders nothing for other statuses, while loading or on error.
 */
export function StatusBanner() {
  const locale = useLocale();
  const t = locale === 'ar' ? STRINGS.ar : STRINGS.fr;
  const pathname = usePathname();
  const { data: me } = useMe();

  if (!me || (me.status !== 'pending' && me.status !== 'refused')) return null;

  const isRefused = me.status === 'refused';
  const comment = me.latestReview?.comment?.trim();
  const Icon = isRefused ? WarningCircleIcon : ClockIcon;
  const onAccountPage = pathname === '/account';

  return (
    <div
      role="status"
      className={[
        'mb-[var(--space-4)] flex flex-col gap-2 rounded-[var(--radius-md)] border px-[var(--space-4)] py-[var(--space-3)] text-sm sm:flex-row sm:items-start sm:justify-between',
        isRefused
          ? 'bg-[var(--color-semantic-danger-bg)] border-[var(--color-semantic-danger-border)] text-[var(--color-semantic-danger-text)]'
          : 'bg-[var(--color-semantic-warning-bg)] border-[var(--color-semantic-warning-border)] text-[var(--color-semantic-warning-text)]',
      ].join(' ')}
    >
      <div className="flex min-w-0 items-start gap-2">
        <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div className="min-w-0">
          <p className="font-semibold">{isRefused ? t.refusedTitle : t.pendingTitle}</p>
          <p className="mt-0.5 leading-relaxed">{isRefused ? t.refusedBody : t.pendingBody}</p>
          {comment && (
            <p className="mt-1 leading-relaxed">
              <span className="font-semibold">{t.comment}</span>{' '}
              <span dir="auto">{comment}</span>
            </p>
          )}
        </div>
      </div>
      {!onAccountPage && (
        <Link
          href="/account"
          className="shrink-0 self-start font-semibold underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-azure rounded-sm"
        >
          {t.link}
        </Link>
      )}
    </div>
  );
}
