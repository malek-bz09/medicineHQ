'use client';

import React, { useState } from 'react';
import type { QcmAttemptInput, QcmAttemptResult } from '@mhq/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import { ClockCounterClockwiseIcon, TrophyIcon } from '@phosphor-icons/react';
import { Alert, Button, Card } from '@/components/ui';
import {
  ApiClientError,
  getQcmAttempts,
  submitQcmAttempt,
  type QcmLessonContent,
} from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { QcmPlayer } from './QcmPlayer';
import { QcmResults } from './QcmResults';

const STRINGS = {
  fr: {
    bestScore: 'Meilleur score :',
    score: (score: number, total: number) => `${score} / ${total}`,
    history: (count: number) =>
      count > 1 ? `${count} tentatives précédentes` : `${count} tentative précédente`,
    emptyQcm: 'Ce QCM ne contient encore aucune question.',
    staleHint: 'Le QCM a peut-être été modifié entre-temps. Rechargez-le puis réessayez.',
    reload: 'Recharger le QCM',
  },
  ar: {
    bestScore: 'أفضل نتيجة:',
    score: (score: number, total: number) => `${score} / ${total}`,
    history: (count: number) => `المحاولات السابقة: ${count}`,
    emptyQcm: 'لا يحتوي هذا الاختبار على أي سؤال بعد.',
    staleHint: 'ربما تم تعديل الاختبار في الأثناء. أعد تحميله ثم حاول مجدداً.',
    reload: 'إعادة تحميل الاختبار',
  },
} as const;

export interface QcmLessonRunnerProps {
  /** The QCM lesson as GET /lessons/:id returned it. */
  lesson: QcmLessonContent;
  /** Called after a graded attempt (the first one completes the lesson, spec §7). */
  onAttemptSubmitted?: (result: QcmAttemptResult) => void;
  /** Reloads the lesson (questions changed since it was loaded). */
  onReload: () => void;
}

/**
 * A QCM lesson end to end (spec §9 QCM player): best score and past attempts,
 * the player, then the results with "Retake". Shared by the lesson player
 * (`/learn/...`) and the standalone QCM page (`/qcm/...`).
 */
export function QcmLessonRunner({ lesson, onAttemptSubmitted, onReload }: QcmLessonRunnerProps) {
  const locale = useLocale();
  const t = STRINGS[locale === 'ar' ? 'ar' : 'fr'];
  const queryClient = useQueryClient();
  const lessonId = lesson.id;

  const [result, setResult] = useState<QcmAttemptResult | null>(null);
  // Bumped on "retake" so the player remounts with empty answers.
  const [round, setRound] = useState(0);

  const attemptsQuery = useQuery({
    queryKey: queryKeys.qcmAttempts(lessonId),
    queryFn: () => getQcmAttempts(lessonId),
  });

  const submitMutation = useMutation({
    mutationFn: (input: QcmAttemptInput) => submitQcmAttempt(lessonId, input),
    onSuccess: (graded) => {
      setResult(graded);
      onAttemptSubmitted?.(graded);
      void queryClient.invalidateQueries({ queryKey: queryKeys.qcmAttempts(lessonId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.enrollments });
      void queryClient.invalidateQueries({ queryKey: queryKeys.continueLearning });
      if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
    },
  });

  const retake = () => {
    setResult(null);
    submitMutation.reset();
    setRound((value) => value + 1);
    // Refresh the best score shown above the player.
    void queryClient.invalidateQueries({ queryKey: queryKeys.lesson(lessonId), exact: true });
  };

  const reload = () => {
    setResult(null);
    submitMutation.reset();
    setRound((value) => value + 1);
    onReload();
  };

  const attempts = attemptsQuery.data ?? [];
  const dateFormat = new Intl.DateTimeFormat(locale === 'ar' ? 'ar-DZ' : 'fr-DZ', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const submitErrorCode =
    submitMutation.error instanceof ApiClientError ? submitMutation.error.code : null;

  if (lesson.questions.length === 0) {
    return (
      <Card variant="layered" padding="lg" className="text-center">
        <p className="text-sm text-ink-secondary">{t.emptyQcm}</p>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-[var(--space-4)]">
      {(lesson.bestScore || attempts.length > 0) && (
        <div className="flex flex-col gap-2">
          {lesson.bestScore && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-navy tabular-nums">
              <TrophyIcon className="h-4 w-4 text-brand-azure" aria-hidden="true" />
              {t.bestScore} {t.score(lesson.bestScore.score, lesson.bestScore.total)}
            </span>
          )}
          {attempts.length > 0 && (
            <details className="text-xs text-ink-muted">
              <summary className="inline-flex cursor-pointer items-center gap-1 font-semibold">
                <ClockCounterClockwiseIcon className="h-4 w-4" aria-hidden="true" />
                {t.history(attempts.length)}
              </summary>
              <ul className="mt-2 flex flex-col gap-1 ps-5 tabular-nums">
                {attempts.map((attempt) => (
                  <li key={attempt.id} className="flex flex-wrap gap-x-3">
                    <span className="font-semibold text-ink-primary">
                      {t.score(attempt.score, attempt.total)}
                    </span>
                    <span>{dateFormat.format(new Date(attempt.submittedAt))}</span>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}

      {result ? (
        <QcmResults questions={lesson.questions} result={result} onRetry={retake} />
      ) : (
        <>
          {submitErrorCode === 'VALIDATION' && (
            <Alert
              variant="warning"
              title={t.staleHint}
              action={
                <Button variant="outline" size="sm" onClick={reload}>
                  {t.reload}
                </Button>
              }
            />
          )}
          <QcmPlayer
            key={round}
            questions={lesson.questions}
            onSubmit={(input) => submitMutation.mutate(input)}
            isSubmitting={submitMutation.isPending}
            submitError={
              submitMutation.isError && submitErrorCode !== 'VALIDATION'
                ? submitMutation.error.message
                : null
            }
          />
        </>
      )}
    </div>
  );
}
