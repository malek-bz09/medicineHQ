'use client';

import React from 'react';
import Image from 'next/image';
import { ArrowSquareOutIcon, ArrowsClockwiseIcon, FileTextIcon } from '@phosphor-icons/react';
import { Button, Card } from '@/components/ui';
import type { AdminLocale } from './adminReviewShared';

const STRINGS = {
  fr: {
    title: 'Justificatif',
    image: 'Justificatif du compte',
    pdf: 'Justificatif du compte (PDF)',
    open: 'Ouvrir dans un nouvel onglet',
    refresh: 'Recharger le lien',
    expiry: 'Le lien sécurisé expire au bout de 5 minutes : rechargez-le s’il ne s’ouvre plus.',
    none: 'Aucun document envoyé.',
  },
  ar: {
    title: 'الوثيقة',
    image: 'وثيقة الحساب',
    pdf: 'وثيقة الحساب (PDF)',
    open: 'فتح في علامة تبويب جديدة',
    refresh: 'إعادة تحميل الرابط',
    expiry: 'ينتهي الرابط الآمن بعد 5 دقائق: أعد تحميله إذا لم يعد يفتح.',
    none: 'لم يتم إرسال أي وثيقة.',
  },
} as const satisfies Record<AdminLocale, Record<string, string>>;

type DocumentKind = 'image' | 'pdf' | 'other';

/** Uploaded documents are pdf, jpg or png (D-34); the key's extension is in the signed URL path. */
export function documentKind(url: string): DocumentKind {
  let path: string;
  try {
    path = new URL(url).pathname.toLowerCase();
  } catch {
    return 'other';
  }
  if (/\.(jpe?g|png)$/.test(path)) return 'image';
  if (path.endsWith('.pdf')) return 'pdf';
  return 'other';
}

export interface AccountDocumentViewerProps {
  locale: AdminLocale;
  /** Signed GET URL (5 minutes, C-25), or null when the account has no document. */
  url: string | null;
  refreshing: boolean;
  onRefresh: () => void;
}

/** Enrollment card or diploma: image inline, PDF in an iframe, always with an "open" link. */
export function AccountDocumentViewer({
  locale,
  url,
  refreshing,
  onRefresh,
}: AccountDocumentViewerProps) {
  const t = STRINGS[locale];
  const kind = url ? documentKind(url) : null;

  return (
    <Card variant="default" padding="lg" className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-sm font-bold text-ink-primary">
          <FileTextIcon className="h-4 w-4 text-brand-azure" aria-hidden="true" />
          {t.title}
        </h3>
        {url && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<ArrowsClockwiseIcon className="h-4 w-4" />}
              isLoading={refreshing}
              onClick={onRefresh}
            >
              {t.refresh}
            </Button>
            <a
              href={url}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-azure hover:underline"
            >
              <ArrowSquareOutIcon className="h-4 w-4" aria-hidden="true" />
              {t.open}
            </a>
          </div>
        )}
      </div>

      {!url ? (
        <p className="mt-3 text-sm text-ink-muted">{t.none}</p>
      ) : (
        <>
          <p className="mt-2 text-xs text-ink-muted">{t.expiry}</p>
          {kind === 'image' && (
            // Signed, short-lived R2 URL: `unoptimized` loads it directly (no proxy, no cache).
            <Image
              src={url}
              alt={t.image}
              width={1200}
              height={1600}
              unoptimized
              className="mt-3 h-auto max-h-[70vh] w-full rounded-[var(--radius-md)] border border-line-subtle object-contain bg-surface-secondary"
            />
          )}
          {kind === 'pdf' && (
            <iframe
              src={url}
              title={t.pdf}
              className="mt-3 h-[70vh] w-full rounded-[var(--radius-md)] border border-line-subtle bg-surface-secondary"
            />
          )}
        </>
      )}
    </Card>
  );
}
