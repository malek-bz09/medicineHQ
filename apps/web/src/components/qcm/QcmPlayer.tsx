'use client';

import React, { useState } from 'react';
import type { QcmAttemptInput, QcmQuestionForStudent } from '@mhq/contracts';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  FlagIcon,
  PaperPlaneTiltIcon,
} from '@phosphor-icons/react';
import { useLocale } from 'next-intl';
import { Alert, Badge, Button, Card } from '@/components/ui';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/shadcn/dialog';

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
    previous: 'Précédente',
    next: 'Suivante',
    flag: 'Marquer pour revoir',
    unflag: 'Retirer le marquage',
    flagged: 'À revoir',
    grid: 'Aller à une question',
    gridItem: (n: number, answered: boolean, flagged: boolean) =>
      `Question ${n}${answered ? ', répondue' : ', sans réponse'}${flagged ? ', marquée pour revoir' : ''}`,
    confirmTitle: 'Valider vos réponses ?',
    confirmUnanswered: (count: number) =>
      count === 1
        ? '1 question est sans réponse. Elle comptera comme fausse.'
        : `${count} questions sont sans réponse. Elles compteront comme fausses.`,
    confirmAllAnswered: 'Vous avez répondu à toutes les questions.',
    confirmFlagged: (count: number) =>
      count === 1 ? '1 question est marquée pour revoir.' : `${count} questions sont marquées pour revoir.`,
    confirm: 'Valider',
    cancel: 'Revenir au QCM',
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
    previous: 'السابق',
    next: 'التالي',
    flag: 'وضع علامة للمراجعة',
    unflag: 'إزالة العلامة',
    flagged: 'للمراجعة',
    grid: 'الانتقال إلى سؤال',
    gridItem: (n: number, answered: boolean, flagged: boolean) =>
      `السؤال ${n}${answered ? '، تمت الإجابة' : '، دون إجابة'}${flagged ? '، عليه علامة للمراجعة' : ''}`,
    confirmTitle: 'تأكيد إجاباتك؟',
    confirmUnanswered: (count: number) =>
      count === 1
        ? 'سؤال واحد دون إجابة وسيُحتسب خاطئاً.'
        : `${count} أسئلة دون إجابة وستُحتسب خاطئة.`,
    confirmAllAnswered: 'لقد أجبت عن جميع الأسئلة.',
    confirmFlagged: (count: number) =>
      count === 1 ? 'سؤال واحد عليه علامة للمراجعة.' : `${count} أسئلة عليها علامة للمراجعة.`,
    confirm: 'تأكيد',
    cancel: 'العودة إلى الاختبار',
  },
} as const;

export interface QcmPlayerProps {
  questions: QcmQuestionForStudent[];
  onSubmit: (input: QcmAttemptInput) => void;
  isSubmitting?: boolean;
  /** Message of the last failed submit, shown above the button. */
  submitError?: string | null;
  /**
   * Show every question on one page instead of one per screen (spec §9 shows
   * one per screen, the default).
   */
  showAllQuestions?: boolean;
  /** Skip the confirmation dialog and submit at once (e.g. a teacher preview). */
  skipConfirm?: boolean;
}

/**
 * Student QCM player (spec §7 QCMs, §9 QCM player): one question per screen
 * with Previous / Next, a question grid and "Flag for review"; radios for
 * `single`, checkboxes for `multiple`. Submit asks for confirmation and says
 * how many questions are unanswered. Local state only: nothing is sent before
 * submit and grading happens on the server. Remount it (`key`) for a retake.
 */
export const QcmPlayer: React.FC<QcmPlayerProps> = ({
  questions,
  onSubmit,
  isSubmitting = false,
  submitError = null,
  showAllQuestions = false,
  skipConfirm = false,
}) => {
  const t = STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [flags, setFlags] = useState<Set<string>>(() => new Set());
  const [current, setCurrent] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const total = questions.length;
  const isAnswered = (question: QcmQuestionForStudent) => (answers[question.id]?.length ?? 0) > 0;
  const answeredCount = questions.filter(isAnswered).length;
  const unansweredCount = total - answeredCount;
  const flaggedCount = questions.filter((q) => flags.has(q.id)).length;
  const index = Math.min(current, Math.max(0, total - 1));

  const toggle = (question: QcmQuestionForStudent, optionId: string) => {
    setAnswers((prev) => {
      const selected = prev[question.id] ?? [];
      if (question.kind === 'single') return { ...prev, [question.id]: [optionId] };
      const next = selected.includes(optionId)
        ? selected.filter((id) => id !== optionId)
        : [...selected, optionId];
      return { ...prev, [question.id]: next };
    });
  };

  const toggleFlag = (questionId: string) => {
    setFlags((prev) => {
      const next = new Set(prev);
      if (next.has(questionId)) next.delete(questionId);
      else next.add(questionId);
      return next;
    });
  };

  const submitNow = () => {
    if (isSubmitting) return;
    setConfirmOpen(false);
    const payload: QcmAttemptInput['answers'] = {};
    for (const question of questions) {
      const selected = answers[question.id];
      if (selected && selected.length > 0) payload[question.id] = selected;
    }
    onSubmit({ answers: payload });
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;
    if (skipConfirm) submitNow();
    else setConfirmOpen(true);
  };

  const renderQuestion = (question: QcmQuestionForStudent, position: number) => {
    const selected = answers[question.id] ?? [];
    const inputType = question.kind === 'single' ? 'radio' : 'checkbox';
    const isFlagged = flags.has(question.id);
    return (
      <Card key={question.id} variant="layered" padding="md">
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-2 flex w-full flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-ink-muted tabular-nums">
              {t.question(position + 1, total)}
            </span>
            <span className="flex flex-wrap items-center gap-2">
              {isFlagged && <Badge variant="warning">{t.flagged}</Badge>}
              <Badge variant={question.kind === 'single' ? 'neutral' : 'info'}>
                {question.kind === 'single' ? t.single : t.multiple}
              </Badge>
            </span>
          </legend>
          <p
            dir="auto"
            className="whitespace-pre-line text-sm font-semibold leading-relaxed text-ink-primary"
          >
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
                  <span dir="auto" className="whitespace-pre-line">
                    {option.text}
                  </span>
                </label>
              );
            })}
          </div>
          <div>
            <Button
              type="button"
              variant={isFlagged ? 'secondary' : 'ghost'}
              size="sm"
              aria-pressed={isFlagged}
              leftIcon={<FlagIcon className="h-4 w-4" weight={isFlagged ? 'fill' : 'regular'} />}
              onClick={() => toggleFlag(question.id)}
            >
              {isFlagged ? t.unflag : t.flag}
            </Button>
          </div>
        </fieldset>
      </Card>
    );
  };

  const currentQuestion = questions[index];

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-[var(--space-4)]">
      {!showAllQuestions && total > 1 && (
        <nav aria-label={t.grid} className="flex flex-wrap gap-1.5">
          {questions.map((question, position) => {
            const answered = isAnswered(question);
            const flagged = flags.has(question.id);
            const active = position === index;
            return (
              <button
                key={question.id}
                type="button"
                onClick={() => setCurrent(position)}
                aria-current={active ? 'step' : undefined}
                aria-label={t.gridItem(position + 1, answered, flagged)}
                className={[
                  'relative inline-flex h-9 min-w-9 items-center justify-center rounded-[var(--radius-sm)] border px-2 text-xs font-semibold tabular-nums transition-colors',
                  active
                    ? 'border-brand-azure ring-2 ring-brand-azure/40'
                    : 'border-line-subtle hover:border-brand-azure',
                  answered
                    ? 'bg-[var(--color-semantic-info-bg)] text-brand-navy'
                    : 'bg-surface-primary text-ink-muted',
                ].join(' ')}
              >
                {position + 1}
                {flagged && (
                  <FlagIcon
                    weight="fill"
                    aria-hidden="true"
                    className="absolute -top-1.5 -end-1.5 h-3.5 w-3.5 text-[var(--color-semantic-warning-text)]"
                  />
                )}
              </button>
            );
          })}
        </nav>
      )}

      {showAllQuestions
        ? questions.map((question, position) => renderQuestion(question, position))
        : currentQuestion && renderQuestion(currentQuestion, index)}

      {!showAllQuestions && total > 1 && (
        <div className="flex items-center justify-between gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={index === 0}
            leftIcon={<ArrowLeftIcon className="h-4 w-4 rtl:rotate-180" />}
            onClick={() => setCurrent(Math.max(0, index - 1))}
          >
            {t.previous}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={index >= total - 1}
            rightIcon={<ArrowRightIcon className="h-4 w-4 rtl:rotate-180" />}
            onClick={() => setCurrent(Math.min(total - 1, index + 1))}
          >
            {t.next}
          </Button>
        </div>
      )}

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
          {unansweredCount > 0 && (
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

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t.confirmTitle}</DialogTitle>
            <DialogDescription>
              {unansweredCount > 0 ? t.confirmUnanswered(unansweredCount) : t.confirmAllAnswered}
            </DialogDescription>
          </DialogHeader>
          {flaggedCount > 0 && (
            <p className="mb-[var(--space-4)] text-sm text-ink-secondary">
              {t.confirmFlagged(flaggedCount)}
            </p>
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" size="sm" onClick={() => setConfirmOpen(false)}>
              {t.cancel}
            </Button>
            <Button type="button" variant="primary" size="sm" onClick={submitNow}>
              {t.confirm}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </form>
  );
};
