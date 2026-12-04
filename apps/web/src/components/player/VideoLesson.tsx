'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { ArrowsClockwiseIcon, VideoCameraSlashIcon } from '@phosphor-icons/react';
import type { LessonProgress } from '@mhq/contracts';
import { Button, Spinner } from '@/components/ui';
import { getLessonContent, saveLessonProgress } from '@/lib/api';

/** Spec §7 Progress: the player saves the position every 15 s while playing. */
const REPORT_INTERVAL_MS = 15_000;
/** Contract maximum for `positionSec` (24 h). */
const MAX_POSITION_SEC = 86_400;
/** Fresh-URL attempts in a row before the player gives up and shows an error. */
const MAX_REFRESH_ATTEMPTS = 2;

const STRINGS = {
  fr: {
    loading: 'Chargement de la vidéo…',
    refreshing: 'Reconnexion à la vidéo…',
    unavailable: 'Vidéo non disponible.',
    failed: 'La vidéo n’a pas pu être lue. Vérifiez votre connexion puis réessayez.',
    retry: 'Réessayer',
  },
  ar: {
    loading: 'جارٍ تحميل الفيديو…',
    refreshing: 'جارٍ إعادة الاتصال بالفيديو…',
    unavailable: 'الفيديو غير متوفر.',
    failed: 'تعذّر تشغيل الفيديو. تحقّق من اتصالك ثم أعد المحاولة.',
    retry: 'إعادة المحاولة',
  },
} as const;

type Status = 'loading' | 'ready' | 'refreshing' | 'failed';

export interface VideoLessonProps {
  lessonId: string;
  title: string;
  /** Signed GET URL (valid 5 minutes) from GET /lessons/:id, or null. */
  fileUrl: string | null;
  /** Saved position in seconds; playback resumes there. */
  positionSec: number;
  /** Called with the saved progress after each successful PUT. */
  onProgressSaved?: (progress: LessonProgress) => void;
}

/**
 * HTML5 player for an uploaded lesson video (spec §7, D-32, D-36). Resumes at
 * the saved position, saves `{ positionSec }` every 15 s while playing and on
 * pause, saves `{ completed: true }` at the end, and after a media error (an
 * expired signed URL) fetches the lesson again for a fresh URL and resumes at
 * the current time. Render it with `key={lessonId}`.
 */
export function VideoLesson({
  lessonId,
  title,
  fileUrl,
  positionSec,
  onProgressSaved,
}: VideoLessonProps) {
  const t = STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
  const videoRef = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState(fileUrl);
  const [status, setStatus] = useState<Status>('loading');
  const [isPlaying, setIsPlaying] = useState(false);

  const resumeAtRef = useRef(positionSec);
  const resumePlayingRef = useRef(false);
  const lastTimeRef = useRef(positionSec);
  const lastReportedRef = useRef<number | null>(positionSec);
  const refreshAttemptsRef = useRef(0);
  const onProgressSavedRef = useRef(onProgressSaved);

  useEffect(() => {
    onProgressSavedRef.current = onProgressSaved;
  }, [onProgressSaved]);

  const save = useCallback(
    (input: { positionSec: number } | { completed: true }) => {
      return saveLessonProgress(lessonId, input)
        .then((progress) => {
          if (progress) onProgressSavedRef.current?.(progress);
        });
    },
    [lessonId]
  );

  const reportPosition = useCallback(
    (seconds: number) => {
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

  // Save the position every 15 s while playing, and once more when playback
  // stops or the player unmounts (duplicates are skipped by reportPosition).
  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      reportPosition(lastTimeRef.current);
    }, REPORT_INTERVAL_MS);
    const lastTime = lastTimeRef;
    return () => {
      window.clearInterval(timer);
      reportPosition(lastTime.current);
    };
  }, [isPlaying, reportPosition]);

  const refreshUrl = useCallback(async () => {
    setStatus('refreshing');
    try {
      const content = await getLessonContent(lessonId);
      if (content.type === 'video' && content.fileUrl) {
        setSrc(content.fileUrl);
        setStatus('loading');
        // The same URL would not reload; nudge the element in that case.
        if (videoRef.current && videoRef.current.src === content.fileUrl) {
          videoRef.current.load();
        }
      } else {
        setStatus('failed');
      }
    } catch {
      setStatus('failed');
    }
  }, [lessonId]);

  const handleError = () => {
    if (!videoRef.current?.error) return;
    resumeAtRef.current = lastTimeRef.current;
    resumePlayingRef.current = resumePlayingRef.current || isPlaying;
    setIsPlaying(false);
    if (refreshAttemptsRef.current >= MAX_REFRESH_ATTEMPTS) {
      setStatus('failed');
      return;
    }
    refreshAttemptsRef.current += 1;
    void refreshUrl();
  };

  const handleRetry = () => {
    refreshAttemptsRef.current = 0;
    resumeAtRef.current = lastTimeRef.current;
    void refreshUrl();
  };

  const handleLoadedMetadata = (event: React.SyntheticEvent<HTMLVideoElement>) => {
    const video = event.currentTarget;
    const resumeAt = resumeAtRef.current;
    const duration = video.duration;
    // Start over when the saved position is at (or past) the end.
    if (resumeAt > 0 && (!Number.isFinite(duration) || resumeAt < duration - 1)) {
      video.currentTime = resumeAt;
    }
    if (resumePlayingRef.current) {
      resumePlayingRef.current = false;
      video.play().catch(() => {
        // Autoplay can be refused; the viewer presses play.
      });
    }
    setStatus('ready');
  };

  const handleEnded = () => {
    setIsPlaying(false);
    save({ completed: true }).catch(() => {
      // Completion is retried by the "Mark as complete" button.
    });
  };

  if (!src) {
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-[var(--radius-xl)] border border-line-subtle bg-surface-deep p-6 text-center text-ink-inverse-muted">
        <VideoCameraSlashIcon className="h-10 w-10" aria-hidden="true" />
        <p className="text-sm">{t.unavailable}</p>
      </div>
    );
  }

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-[var(--radius-xl)] border border-line-subtle bg-surface-deep shadow-[var(--shadow-soft)]">
      <video
        ref={videoRef}
        src={src}
        title={title}
        controls
        playsInline
        preload="metadata"
        controlsList="nodownload"
        className="h-full w-full object-contain"
        onLoadedMetadata={handleLoadedMetadata}
        onTimeUpdate={(event) => {
          lastTimeRef.current = event.currentTarget.currentTime;
        }}
        onPlay={() => setIsPlaying(true)}
        onPlaying={() => {
          refreshAttemptsRef.current = 0;
        }}
        onPause={(event) => {
          setIsPlaying(false);
          reportPosition(event.currentTarget.currentTime);
        }}
        onEnded={handleEnded}
        onError={handleError}
      />

      {(status === 'loading' || status === 'refreshing') && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-surface-deepest/40 text-ink-inverse">
          <Spinner size="lg" tone="inverse" label={status === 'refreshing' ? t.refreshing : t.loading} />
          <span className="text-xs">{status === 'refreshing' ? t.refreshing : t.loading}</span>
        </div>
      )}

      {status === 'failed' && (
        <div
          role="alert"
          className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-surface-deepest/90 p-6 text-center text-ink-inverse"
        >
          <VideoCameraSlashIcon className="h-10 w-10" aria-hidden="true" />
          <p className="max-w-sm text-sm">{t.failed}</p>
          <Button
            variant="outline"
            size="sm"
            leftIcon={<ArrowsClockwiseIcon className="h-4 w-4" />}
            onClick={handleRetry}
          >
            {t.retry}
          </Button>
        </div>
      )}
    </div>
  );
}
