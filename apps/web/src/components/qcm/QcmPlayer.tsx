'use client';

import React, { useState } from 'react';
import type { QcmAttemptInput, QcmQuestionForStudent } from '@mhq/contracts';
import { PaperPlaneTiltIcon } from '@phosphor-icons/react';
import { useLocale } from 'next-intl';
import { Alert, Badge, Button, Card } from '@/components/ui';

const STRINGS = {
  fr: {
    question: (n: number, total: number) => `Question ${n} / ${total}`,
    single: 'Une seule réponse',
    multiple: 'Plusieurs réponses possibles',
    answered: (count: number, total: number) => `${count} / ${total} questions répondues`,
    unansweredHint: 'Les questions sans réponse comptent comme fausses.',
    submit: 'Valider mes réponses',
    submitting: 'Correction…',
    submitError: 'Impossible d’envoyer vos réponses.',
  },
  ar: {
    question: (n: number, total: number) => `السؤال ${n} / ${total}`,
    single: 'إجابة واحدة',
    multiple: 'إجابات متعددة ممكنة',
    answered: (count: number, total: number) => `تمت الإجابة عن ${count} من ${total}`,
    unansweredHint: 'الأسئلة دون إجابة تُحتسب خاطئة.',
    submit: 'تأكيد إجاباتي',
    submitting: 'جارٍ التصحيح…',
    submitError: 'تعذر إرسال إجاباتك.',
  },
} as const;

export interface QcmPlayerProps {
  questions: QcmQuestionForStudent[];
  onSubmit: (input: QcmAttemptInput) => void;
  isSubmitting?: boolean;
  /** Message of the last failed submit, shown above the button. */
  submitError?: string | null;
}

/**
 * Student QCM form (spec §7 QCMs): every question on one page, radio buttons
 * for `single` and checkboxes for `multiple`. No timer, no answers on the
 * client: grading happens on the server after submit.
 */
export const QcmPlayer: React.FC<QcmPlayerProps> = ({
  questions,
  onSubmit,
  isSubmitting = false,
  submitError = null,
}) => {
  const t = STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
  const [answers, setAnswers] = useState<Record<string, string[]>>({});

  const total = questions.length;
  const answeredCount = questions.filter((q) => (answers[q.id]?.length ?? 0) > 0).length;

  const toggle = (question: QcmQuestionForStudent, optionId: string) => {
    setAnswers((prev) => {
      const current = prev[question.id] ?? [];
      if (question.kind === 'single') return { ...prev, [question.id]: [optionId] };
      const next = current.includes(optionId)
        ? current.filter((id) => id !== optionId)
        : [...current, optionId];
      return { ...prev, [question.id]: next };
    });
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;
    const payload: QcmAttemptInput['answers'] = {};
    for (const question of questions) {
      const selected = answers[question.id];
      if (selected && selected.length > 0) payload[question.id] = selected;
    }
    onSubmit({ answers: payload });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-[var(--space-4)]">
      {questions.map((question, index) => {
        const selected = answers[question.id] ?? [];
        const inputType = question.kind === 'single' ? 'radio' : 'checkbox';
        return (
          <Card key={question.id} variant="layered" padding="md">
            <fieldset className="flex flex-col gap-3">
              <legend className="mb-2 flex w-full flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ink-muted">
                  {t.question(index + 1, total)}
                </span>
                <Badge variant={question.kind === 'single' ? 'neutral' : 'info'}>
                  {question.kind === 'single' ? t.single : t.multiple}
                </Badge>
              </legend>
              <p className="whitespace-pre-line text-sm font-semibold leading-relaxed text-ink-primary">
                {question.text}
              </p>
              <div className="flex flex-col gap-2">
                {question.options.map((option) => {
                  const checked = selected.includes(option.id);
                  return (
                    <label
                      key={option.id}
                      className={[
                        'flex min-h-11 cursor-pointer items-start gap-3 rounded-[var(--radius-md)] border px-3 py-2.5 text-sm transition-colors',
                        checked
                          ? 'border-brand-azure bg-[var(--color-semantic-info-bg)] text-ink-primary'
                          : 'border-line-subtle bg-surface-primary text-ink-secondary hover:border-brand-azure',
                      ].join(' ')}
                    >
                      <input
                        type={inputType}
                        name={question.id}
                        value={option.id}
                        checked={checked}
                        disabled={isSubmitting}
                        onChange={() => toggle(question, option.id)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-brand-azure)]"
                      />
                      <span className="whitespace-pre-line">{option.text}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </Card>
        );
      })}

      {submitError && (
        <Alert variant="danger" title={t.submitError}>
          {submitError}
        </Alert>
      )}

      <div className="flex flex-col gap-3 border-t border-line-subtle pt-[var(--space-4)] sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-0.5">
          <span className="text-sm font-semibold text-ink-primary tabular-nums">
            {t.answered(answeredCount, total)}
          </span>
          {answeredCount < total && (
            <span className="text-xs text-ink-muted">{t.unansweredHint}</span>
          )}
        </div>
        <Button
          type="submit"
          variant="primary"
          size="md"
          disabled={isSubmitting}
          rightIcon={<PaperPlaneTiltIcon className="h-4 w-4" />}
        >
          {isSubmitting ? t.submitting : t.submit}
        </Button>
      </div>
    </form>
  );
};
