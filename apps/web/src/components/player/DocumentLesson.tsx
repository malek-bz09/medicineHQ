'use client';

import React, { useState } from 'react';
import { useLocale } from 'next-intl';
import { ArrowSquareOutIcon, DownloadSimpleIcon, FileXIcon } from '@phosphor-icons/react';
import { LessonTypeIcon } from '@/components/student/LessonTypeIcon';

const STRINGS = {
  fr: {
    unavailable: 'Fichier non disponible.',
    openSlides: 'Ouvrir le diaporama dans un nouvel onglet',
    download: 'Télécharger le fichier',
    linkExpiry: 'Le lien expire après 5 minutes ; il est renouvelé automatiquement.',
  },
  ar: {
    unavailable: 'الملف غير متوفر.',
    openSlides: 'فتح العرض في علامة تبويب جديدة',
    download: 'تنزيل الملف',
    linkExpiry: 'تنتهي صلاحية الرابط بعد 5 دقائق ويتم تجديده تلقائياً.',
  },
} as const;

function Unavailable({ label }: { label: string }) {
  return (
    <div className="flex min-h-[200px] flex-col items-center justify-center gap-3 rounded-[var(--radius-xl)] border border-line-subtle bg-surface-deep p-6 text-center text-ink-inverse-muted">
      <FileXIcon className="h-10 w-10" aria-hidden="true" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

export interface SlidesLessonProps {
  title: string;
  /** Signed GET URL (5 min) of the PDF, refreshed by the page; null when none is stored. */
  fileUrl: string | null;
}

/**
 * Slides lesson (spec §9): the PDF in an iframe on its signed URL. The iframe
 * keeps the first URL (a reload would lose the reader's page); the "open"
 * link always uses the newest one.
 */
export function SlidesLesson({ title, fileUrl }: SlidesLessonProps) {
  const t = STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
  const [frameSrc] = useState(fileUrl);
  if (!fileUrl || !frameSrc) return <Unavailable label={t.unavailable} />;
  return (
    <div className="flex flex-col gap-[var(--space-3)]">
      <iframe
        title={title}
        src={frameSrc}
        className="h-[70vh] min-h-[320px] w-full rounded-[var(--radius-xl)] border border-line-subtle bg-surface-secondary"
      />
      <a
        href={fileUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 self-start text-sm font-semibold text-brand-azure hover:underline"
      >
        {t.openSlides}
        <ArrowSquareOutIcon className="h-4 w-4" aria-hidden="true" />
      </a>
    </div>
  );
}

export interface FileLessonProps {
  title: string;
  /** Signed GET URL (5 min), refreshed by the page; null when none is stored. */
  fileUrl: string | null;
}

/** File lesson (spec §9): a download of the file on its signed URL. */
export function FileLesson({ title, fileUrl }: FileLessonProps) {
  const t = STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
  if (!fileUrl) return <Unavailable label={t.unavailable} />;
  return (
    <div className="flex min-h-[200px] flex-col items-center justify-center gap-[var(--space-4)] rounded-[var(--radius-xl)] border border-line-subtle bg-surface-secondary/60 p-[var(--space-6)] text-center">
      <LessonTypeIcon type="file" className="h-10 w-10 text-brand-azure" />
      <p dir="auto" className="text-base font-semibold text-ink-primary">
        {title}
      </p>
      <a
        href={fileUrl}
        target="_blank"
        rel="noopener noreferrer"
        download
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--radius-md)] bg-brand-navy px-5 text-sm font-semibold text-ink-inverse hover:bg-brand-azure"
      >
        <DownloadSimpleIcon className="h-4 w-4" aria-hidden="true" />
        {t.download}
      </a>
      <p className="text-xs text-ink-muted">{t.linkExpiry}</p>
    </div>
  );
}
