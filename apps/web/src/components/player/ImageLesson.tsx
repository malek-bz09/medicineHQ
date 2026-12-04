'use client';

import React, { useState } from 'react';
import { useLocale } from 'next-intl';
import { ArrowSquareOutIcon, ArrowsClockwiseIcon, ImageBrokenIcon } from '@phosphor-icons/react';
import { Button, Spinner } from '@/components/ui';
import { getLessonContent } from '@/lib/api';

const STRINGS = {
  fr: {
    loading: 'Chargement de l’image…',
    failed: 'L’image n’a pas pu être chargée.',
    retry: 'Réessayer',
    open: 'Ouvrir l’image dans un nouvel onglet',
  },
  ar: {
    loading: 'جارٍ تحميل الصورة…',
    failed: 'تعذّر تحميل الصورة.',
    retry: 'إعادة المحاولة',
    open: 'فتح الصورة في علامة تبويب جديدة',
  },
} as const;

type Status = 'loading' | 'ready' | 'failed';

export interface ImageLessonProps {
  lessonId: string;
  title: string;
  /** Signed GET URL (valid 5 minutes) of the jpg or png file. */
  fileUrl: string;
}

/**
 * A `file` lesson whose file is a jpg or png, shown inline (spec §7). When
 * the image fails to load (expired signed URL), it fetches the lesson again
 * once for a fresh URL. Render it with `key={lessonId}`.
 */
export function ImageLesson({ lessonId, title, fileUrl }: ImageLessonProps) {
  const t = STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
  const [src, setSrc] = useState(fileUrl);
  const [status, setStatus] = useState<Status>('loading');
  const [refreshed, setRefreshed] = useState(false);

  const refreshUrl = async () => {
    setStatus('loading');
    try {
      const content = await getLessonContent(lessonId);
      if (content.type === 'file' && content.fileUrl) {
        setSrc(content.fileUrl);
      } else {
        setStatus('failed');
      }
    } catch {
      setStatus('failed');
    }
  };

  const handleError = () => {
    if (refreshed) {
      setStatus('failed');
      return;
    }
    setRefreshed(true);
    void refreshUrl();
  };

  return (
    <div className="flex flex-col gap-[var(--space-3)]">
      <div className="relative flex min-h-[240px] items-center justify-center overflow-hidden rounded-[var(--radius-xl)] border border-line-subtle bg-surface-secondary">
        {status !== 'failed' && (
          // Signed R2 URLs are not known to next/image; a plain img is intended.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={title}
            decoding="async"
            referrerPolicy="no-referrer"
            className="max-h-[70vh] w-full object-contain"
            onLoad={() => setStatus('ready')}
            onError={handleError}
          />
        )}

        {status === 'loading' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-surface-secondary/80 text-ink-muted">
            <Spinner size="lg" label={t.loading} />
            <span className="text-xs">{t.loading}</span>
          </div>
        )}

        {status === 'failed' && (
          <div role="alert" className="flex flex-col items-center gap-3 p-6 text-center text-ink-secondary">
            <ImageBrokenIcon className="h-10 w-10 text-ink-muted" aria-hidden="true" />
            <p className="text-sm">{t.failed}</p>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<ArrowsClockwiseIcon className="h-4 w-4" />}
              onClick={() => {
                setRefreshed(true);
                void refreshUrl();
              }}
            >
              {t.retry}
            </Button>
          </div>
        )}
      </div>

      {status === 'ready' && (
        <a
          href={src}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 self-start text-sm font-semibold text-brand-azure hover:underline"
        >
          <ArrowSquareOutIcon className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
          {t.open}
        </a>
      )}
    </div>
  );
}
