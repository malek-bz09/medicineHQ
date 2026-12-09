'use client';

import React from 'react';
import type { QcmAttemptResult, QcmQuestionForStudent } from '@mhq/contracts';
import { ArrowCounterClockwiseIcon, CheckCircleIcon, XCircleIcon } from '@phosphor-icons/react';
import { useLocale } from 'next-intl';
import { Badge, Button, Card } from '@/components/ui';

const STRINGS = {
  fr: {
    title: 'Résultat',
    score: (score: number, total: number) => `${score} / ${total}`,
    percent: (value: number) => `${value} %`,
    question: (n: number) => `Question ${n}`,
    correct: 'Correct',
    wrong: 'À revoir',
    unanswered: 'Sans réponse',
    expected: 'Bonne réponse',
    yourChoice: 'Votre choix',
    explanation: 'Explication',
    retry: 'Refaire le QCM',
  },
  ar: {
    title: 'النتيجة',
    score: (score: number, total: number) => `${score} / ${total}`,
    percent: (value: number) => `${value} %`,
    question: (n: number) => `السؤال ${n}`,
    correct: 'صحيح',
    wrong: 'للمراجعة',
    unanswered: 'دون إجابة',
    expected: 'الإجابة الصحيحة',
    yourChoice: 'اختيارك',
    explanation: 'الشرح',
    retry: 'إعادة الاختبار',
  },
} as const;

export interface QcmResultsProps {
  /** The questions as the player showed them (text and options). */
  questions: QcmQuestionForStudent[];
  /** The graded attempt returned by POST /lessons/:id/qcm/attempts. */
  result: QcmAttemptResult;
  onRetry?: () => void;
}

/** Graded attempt (spec §7 QCMs): score, the student's answers, the correct options and explanations. */
export const QcmResults: React.FC<QcmResultsProps> = ({ questions, result, onRetry }) => {
  const t = STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
  const percent = result.total > 0 ? Math.round((result.score / result.total) * 100) : 0;
  const byId = new Map(questions.map((question) => [question.id, question]));

  return (
    <div className="flex flex-col gap-[var(--space-4)]">
      <Card variant="layered" padding="lg" className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold uppercase text-ink-muted">{t.title}</span>
          <span className="text-3xl font-bold text-brand-navy tabular-nums">
            {t.score(result.score, result.total)}
          </span>
          <span className="text-sm font-semibold text-brand-azure tabular-nums">
            {t.percent(percent)}
          </span>
        </div>
        {onRetry && (
          <Button
            variant="outline"
            size="md"
            leftIcon={<ArrowCounterClockwiseIcon className="h-4 w-4" />}
            onClick={onRetry}
          >
            {t.retry}
          </Button>
        )}
      </Card>

      {result.questions.map((graded, index) => {
        const question = byId.get(graded.id);
        const unanswered = graded.selected.length === 0;
        return (
          <Card key={graded.id} variant="layered" padding="md" className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-ink-muted">{t.question(index + 1)}</span>
              <Badge
                variant={graded.isCorrect ? 'success' : 'danger'}
                icon={
                  graded.isCorrect ? (
                    <CheckCircleIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <XCircleIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  )
                }
              >
                {graded.isCorrect ? t.correct : unanswered ? t.unanswered : t.wrong}
              </Badge>
            </div>
            {question && (
              <p dir="auto" className="whitespace-pre-line text-sm font-semibold leading-relaxed text-ink-primary">
                {question.text}
              </p>
            )}
            <ul className="flex flex-col gap-2">
              {(question?.options ?? []).map((option) => {
                const isExpected = graded.correct.includes(option.id);
                const isSelected = graded.selected.includes(option.id);
                const tone = isExpected
                  ? 'border-[var(--color-semantic-success-border)] bg-[var(--color-semantic-success-bg)]'
                  : isSelected
                    ? 'border-[var(--color-semantic-danger-border)] bg-[var(--color-semantic-danger-bg)]'
                    : 'border-line-subtle bg-surface-primary';
                return (
                  <li
                    key={option.id}
                    className={`flex flex-col gap-1 rounded-[var(--radius-md)] border px-3 py-2 text-sm sm:flex-row sm:items-center sm:justify-between ${tone}`}
                  >
                    <span dir="auto" className="whitespace-pre-line text-ink-primary">
                      {option.text}
                    </span>
                    <span className="flex shrink-0 flex-wrap gap-1">
                      {isExpected && <Badge variant="success">{t.expected}</Badge>}
                      {isSelected && (
                        <Badge variant={isExpected ? 'info' : 'danger'}>{t.yourChoice}</Badge>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
            {graded.explanation && (
              <div className="rounded-[var(--radius-md)] bg-surface-secondary px-3 py-2 text-sm text-ink-secondary">
                <span className="block text-xs font-semibold text-ink-muted">{t.explanation}</span>
                <span dir="auto" className="block whitespace-pre-line">
                  {graded.explanation}
                </span>
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
};
