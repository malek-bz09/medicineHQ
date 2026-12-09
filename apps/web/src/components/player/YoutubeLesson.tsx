'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { ArrowSquareOutIcon, VideoCameraSlashIcon } from '@phosphor-icons/react';
import type { LessonProgress } from '@mhq/contracts';
import { Spinner } from '@/components/ui';
import { saveLessonProgress } from '@/lib/api';
import { YT_STATE, loadYoutubeApi, type YtPlayer } from './youtubeApi';

/** Spec §7 Progress: the player saves the position every 15 s while playing. */
const REPORT_INTERVAL_MS = 15_000;
/** Contract maximum for `positionSec` (24 h). */
const MAX_POSITION_SEC = 86_400;

const STRINGS = {
  fr: {
    loading: 'Chargement de la vidéo…',
    unavailable: 'Vidéo non disponible.',
    failed: 'La vidéo YouTube n’a pas pu être chargée ici.',
    openOnYoutube: 'Ouvrir sur YouTube',
  },
  ar: {
    loading: 'جارٍ تحميل الفيديو…',
    unavailable: 'الفيديو غير متوفر.',
    failed: 'تعذّر تحميل فيديو يوتيوب هنا.',
    openOnYoutube: 'فتح على يوتيوب',
  },
} as const;

type Status = 'loading' | 'ready' | 'failed';

export interface YoutubeLessonProps {
  lessonId: string;
  title: string;
  /** YouTube video id from GET /lessons/:id, or null when none is stored. */
  videoId: string | null;
  /** Saved position in seconds; playback resumes there. */
  positionSec: number;
  /** Known duration (imported videos), used to restart a finished video from 0. */
  durationSec?: number | null;
  /** Called with the saved progress after each successful PUT. */
  onProgressSaved?: (progress: LessonProgress) => void;
}

/**
 * YouTube lesson (spec §7 Progress, §9 "YouTube player", D-32, D-45): the
 * IFrame Player API on youtube-nocookie.com. Resumes at the saved position,
 * saves `{ positionSec }` every 15 s while playing, on pause and on unmount,
 * and `{ completed: true }` when the video ends. No auto-advance. Render it
 * with `key={lessonId}`.
 */
export function YoutubeLesson({
  lessonId,
  title,
  videoId,
  positionSec,
  durationSec = null,
  onProgressSaved,
}: YoutubeLessonProps) {
  const t = STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
  const hostRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<Status>('loading');

  const lastReportedRef = useRef<number | null>(positionSec);
  // Only the mount-time position matters: the component is keyed by lesson.
  // Start over when the saved position is at (or past) the end.
  const resumeAtRef = useRef(
    positionSec > 0 && (durationSec === null || positionSec < durationSec - 1)
      ? Math.floor(positionSec)
      : 0
  );
  const onProgressSavedRef = useRef(onProgressSaved);
  useEffect(() => {
    onProgressSavedRef.current = onProgressSaved;
  }, [onProgressSaved]);

  const save = useCallback(
    (input: { positionSec: number } | { completed: true }) =>
      saveLessonProgress(lessonId, input).then((progress) => {
        if (progress) onProgressSavedRef.current?.(progress);
      }),
    [lessonId]
  );

  const reportPosition = useCallback(
    (seconds: number) => {
      if (!Number.isFinite(seconds)) return;
      const position = Math.min(MAX_POSITION_SEC, Math.max(0, Math.floor(seconds)));
      if (position === lastReportedRef.current) return;
      lastReportedRef.current = position;
      save({ positionSec: position }).catch(() => {
        // Let the next tick try again.
        lastReportedRef.current = null;
      });
    },
    [save]
  );

  useEffect(() => {
    const host = hostRef.current;
    if (!videoId || !host) return;

    // The API replaces this node with its iframe, so React never owns it.
    const mount = document.createElement('div');
    mount.className = 'h-full w-full';
    host.appendChild(mount);

    let player: YtPlayer | null = null;
    let timer: number | null = null;
    let ended = false;
    let disposed = false;

    const stopTimer = () => {
      if (timer !== null) window.clearInterval(timer);
      timer = null;
    };
    const currentTime = () => {
      try {
        return player?.getCurrentTime() ?? Number.NaN;
      } catch {
        return Number.NaN;
      }
    };

    const resumeAt = resumeAtRef.current;

    loadYoutubeApi()
      .then((YT) => {
        if (disposed) return;
        player = new YT.Player(mount, {
          videoId,
          host: 'https://www.youtube-nocookie.com',
          width: '100%',
          height: '100%',
          playerVars: {
            start: resumeAt,
            rel: 0,
            playsinline: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: () => {
              if (!disposed) setStatus('ready');
            },
            onError: () => {
              if (!disposed) setStatus('failed');
            },
            onStateChange: (event) => {
              if (event.data === YT_STATE.PLAYING) {
                ended = false;
                if (timer === null) {
                  timer = window.setInterval(() => reportPosition(currentTime()), REPORT_INTERVAL_MS);
                }
              } else if (event.data === YT_STATE.PAUSED) {
                stopTimer();
                reportPosition(currentTime());
              } else if (event.data === YT_STATE.ENDED) {
                stopTimer();
                ended = true;
                save({ completed: true }).catch(() => {
                  // Watching to the end again retries; the API never un-completes.
                });
              }
            },
          },
        });
      })
      .catch(() => {
        if (!disposed) setStatus('failed');
      });

    return () => {
      disposed = true;
      stopTimer();
      if (player && !ended) reportPosition(currentTime());
      try {
        player?.destroy();
      } catch {
        // Already gone.
      }
      mount.remove();
      host.replaceChildren();
    };
  }, [videoId, reportPosition, save]);

  if (!videoId) {
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-[var(--radius-xl)] border border-line-subtle bg-surface-deep p-6 text-center text-ink-inverse-muted">
        <VideoCameraSlashIcon className="h-10 w-10" aria-hidden="true" />
        <p className="text-sm">{t.unavailable}</p>
      </div>
    );
  }

  const watchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;

  return (
    <div
      className="relative aspect-video w-full overflow-hidden rounded-[var(--radius-xl)] border border-line-subtle bg-surface-deep shadow-[var(--shadow-soft)]"
      aria-label={title}
    >
      <div ref={hostRef} className="h-full w-full" />

      {status === 'loading' && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-surface-deepest/40 text-ink-inverse">
          <Spinner size="lg" tone="inverse" label={t.loading} />
          <span className="text-xs">{t.loading}</span>
        </div>
      )}

      {status === 'failed' && (
        <div
          role="alert"
          className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-surface-deepest/90 p-6 text-center text-ink-inverse"
        >
          <VideoCameraSlashIcon className="h-10 w-10" aria-hidden="true" />
          <p className="max-w-sm text-sm">{t.failed}</p>
          <a
            href={watchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-10 items-center gap-2 rounded-[var(--radius-md)] border border-line-subtle px-4 text-sm font-semibold hover:bg-white/10"
          >
            {t.openOnYoutube}
            <ArrowSquareOutIcon className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      )}
    </div>
  );
}
