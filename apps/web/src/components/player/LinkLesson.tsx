'use client';

import React, { useState } from 'react';
import { useLocale } from 'next-intl';
import { ArrowSquareOutIcon, CheckCircleIcon, LinkBreakIcon } from '@phosphor-icons/react';
import { Alert, Button } from '@/components/ui';
import { linkHostname } from './media';

const STRINGS = {
  fr: {
    open: 'Ouvrir le lien',
    newTab: 'S’ouvre dans un nouvel onglet',
    markComplete: 'Marquer comme terminé',
    completed: 'Leçon terminée',
    unavailable: 'Lien non disponible.',
    saveError: 'Impossible d’enregistrer la progression. Réessayez.',
  },
  ar: {
    open: 'فتح الرابط',
    newTab: 'يُفتح في علامة تبويب جديدة',
    markComplete: 'تحديد كمكتمل',
    completed: 'الدرس مكتمل',
    unavailable: 'الرابط غير متوفر.',
    saveError: 'تعذّر حفظ التقدّم. أعد المحاولة.',
  },
} as const;

export interface LinkLessonProps {
  externalUrl: string | null;
  completed: boolean;
  /** Saves `{ completed: true }`; must reject when the save fails. */
  onMarkComplete: () => Promise<void>;
}

/**
 * External link lesson (spec §7, D-36): opens the link in a new tab and lets
 * the viewer mark the lesson as complete, which never reverts. The lesson
 * description is shown under the title by the player page.
 */
export function LinkLesson({ externalUrl, completed, onMarkComplete }: LinkLessonProps) {
  const t = STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);

  const handleMarkComplete = async () => {
    setIsSaving(true);
    setSaveError(false);
    try {
      await onMarkComplete();
    } catch {
      setSaveError(true);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex min-h-[240px] flex-col items-center justify-center gap-[var(--space-4)] rounded-[var(--radius-xl)] border border-line-subtle bg-surface-deep p-[var(--space-6)] text-center text-ink-inverse">
      {externalUrl ? (
        <>
          <ArrowSquareOutIcon className="h-10 w-10" aria-hidden="true" />
          <p dir="ltr" className="max-w-full break-all text-sm text-ink-inverse-muted">
            {linkHostname(externalUrl)}
          </p>
          <div className="flex w-full flex-col items-stretch gap-[var(--space-3)] sm:w-auto sm:flex-row sm:items-center">
            <a
              href={externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-describedby="link-lesson-new-tab"
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-[var(--radius-md)] bg-brand-white px-4 text-sm font-semibold text-brand-navy hover:bg-brand-sky"
            >
              <ArrowSquareOutIcon className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
              {t.open}
            </a>
            <Button
              variant={completed ? 'secondary' : 'primary'}
              size="md"
              leftIcon={<CheckCircleIcon className="h-4 w-4" />}
              isLoading={isSaving}
              disabled={completed || isSaving}
              onClick={() => void handleMarkComplete()}
            >
              {completed ? t.completed : t.markComplete}
            </Button>
          </div>
          <span id="link-lesson-new-tab" className="text-xs text-ink-inverse-muted">
            {t.newTab}
          </span>
          {saveError && (
            <Alert variant="danger" className="w-full max-w-md text-start">
              {t.saveError}
            </Alert>
          )}
        </>
      ) : (
        <>
          <LinkBreakIcon className="h-10 w-10" aria-hidden="true" />
          <p className="text-sm text-ink-inverse-muted">{t.unavailable}</p>
        </>
      )}
    </div>
  );
}
