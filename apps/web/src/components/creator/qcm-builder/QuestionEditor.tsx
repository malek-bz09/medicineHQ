'use client';

import React from 'react';
import { QCM_MAX_OPTIONS, QCM_MIN_OPTIONS, type QcmKind } from '@mhq/contracts';
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CopyIcon,
  PlusIcon,
  TrashIcon,
  XIcon,
} from '@phosphor-icons/react';
import { useLocale } from 'next-intl';
import { useFieldArray, useWatch, type FieldError, type UseFormReturn } from 'react-hook-form';
import type { QcmBuilder } from '@mhq/contracts';
import { Button, Card, Input, Textarea } from '@/components/ui';
import { emptyOption, optionsForKind, type BuilderFormValues } from './formModel';

const STRINGS = {
  fr: {
    question: (n: number, total: number) => `Question ${n} / ${total}`,
    questionText: 'Énoncé',
    questionPlaceholder: 'Rédigez la question…',
    kind: 'Type de réponse',
    single: 'Une seule réponse',
    multiple: 'Plusieurs réponses',
    options: 'Propositions',
    optionsHintSingle: 'Cochez la bonne réponse.',
    optionsHintMultiple: 'Cochez toutes les bonnes réponses.',
    option: (n: number) => `Proposition ${n}`,
    markCorrect: (n: number) => `Proposition ${n} correcte`,
    removeOption: (n: number) => `Supprimer la proposition ${n}`,
    addOption: 'Ajouter une proposition',
    optionCount: (count: number) => `${count} / ${QCM_MAX_OPTIONS}`,
    explanation: 'Explication (facultative)',
    explanationHelp: 'Affichée à l’étudiant avec la correction.',
    moveUp: 'Monter la question',
    moveDown: 'Descendre la question',
    duplicate: 'Dupliquer la question',
    remove: 'Supprimer la question',
    errors: {
      textRequired: 'L’énoncé est obligatoire.',
      textTooLong: 'L’énoncé est trop long (2000 caractères au plus).',
      optionRequired: 'Le texte de la proposition est obligatoire.',
      optionTooLong: 'La proposition est trop longue (1000 caractères au plus).',
      explanationTooLong: 'L’explication est trop longue (5000 caractères au plus).',
      optionCount: `Il faut entre ${QCM_MIN_OPTIONS} et ${QCM_MAX_OPTIONS} propositions.`,
      singleCorrect: 'Une question à réponse unique doit avoir exactement une bonne réponse.',
      multipleCorrect: 'Une question à réponses multiples doit avoir au moins une bonne réponse.',
      invalid: 'Valeur invalide.',
    },
  },
  ar: {
    question: (n: number, total: number) => `السؤال ${n} / ${total}`,
    questionText: 'نص السؤال',
    questionPlaceholder: 'اكتب السؤال…',
    kind: 'نوع الإجابة',
    single: 'إجابة واحدة',
    multiple: 'إجابات متعددة',
    options: 'الاقتراحات',
    optionsHintSingle: 'حدّد الإجابة الصحيحة.',
    optionsHintMultiple: 'حدّد كل الإجابات الصحيحة.',
    option: (n: number) => `الاقتراح ${n}`,
    markCorrect: (n: number) => `الاقتراح ${n} صحيح`,
    removeOption: (n: number) => `حذف الاقتراح ${n}`,
    addOption: 'إضافة اقتراح',
    optionCount: (count: number) => `${count} / ${QCM_MAX_OPTIONS}`,
    explanation: 'الشرح (اختياري)',
    explanationHelp: 'يظهر للطالب مع التصحيح.',
    moveUp: 'تحريك السؤال للأعلى',
    moveDown: 'تحريك السؤال للأسفل',
    duplicate: 'تكرار السؤال',
    remove: 'حذف السؤال',
    errors: {
      textRequired: 'نص السؤال إلزامي.',
      textTooLong: 'نص السؤال طويل جداً (2000 حرف كحد أقصى).',
      optionRequired: 'نص الاقتراح إلزامي.',
      optionTooLong: 'الاقتراح طويل جداً (1000 حرف كحد أقصى).',
      explanationTooLong: 'الشرح طويل جداً (5000 حرف كحد أقصى).',
      optionCount: `يجب أن يكون عدد الاقتراحات بين ${QCM_MIN_OPTIONS} و${QCM_MAX_OPTIONS}.`,
      singleCorrect: 'سؤال الإجابة الواحدة يحتاج إلى إجابة صحيحة واحدة بالضبط.',
      multipleCorrect: 'سؤال الإجابات المتعددة يحتاج إلى إجابة صحيحة واحدة على الأقل.',
      invalid: 'قيمة غير صالحة.',
    },
  },
} as const;

type Strings = (typeof STRINGS)['fr' | 'ar'];

/** Maps a schema issue on a text field (zod issue code in `type`) to a localized message. */
function textError(
  error: FieldError | undefined,
  required: string,
  tooLong: string,
  invalid: string
): string | undefined {
  if (!error) return undefined;
  if (error.type === 'too_small') return required;
  if (error.type === 'too_big') return tooLong;
  return invalid;
}

/** The error the schema puts on a question's `options` array (count or correct marking). */
function optionsError(
  error: { message?: string; type?: string; root?: FieldError } | undefined,
  kind: QcmKind,
  t: Strings
): string | undefined {
  const issue = error?.root ?? (error?.type ? error : undefined);
  if (!issue) return undefined;
  if (issue.type === 'custom') return kind === 'single' ? t.errors.singleCorrect : t.errors.multipleCorrect;
  if (issue.type === 'too_small' || issue.type === 'too_big') return t.errors.optionCount;
  return t.errors.invalid;
}

export interface QuestionEditorProps {
  form: UseFormReturn<BuilderFormValues, unknown, QcmBuilder>;
  index: number;
  total: number;
  disabled: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDuplicate: () => void;
  onRemove: () => void;
}

/**
 * One question of the builder (spec §9 QCM builder): text, single/multiple
 * toggle, 2–6 options with the correct ones marked (radio for single,
 * checkboxes for multiple), optional explanation, and the question actions.
 */
export const QuestionEditor: React.FC<QuestionEditorProps> = ({
  form,
  index,
  total,
  disabled,
  onMoveUp,
  onMoveDown,
  onDuplicate,
  onRemove,
}) => {
  const t = STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
  const { control, register, setValue, getValues, trigger, formState } = form;
  const base = `questions.${index}` as const;
  const { fields, append, remove } = useFieldArray({ control, name: `${base}.options` });
  const kind = useWatch({ control, name: `${base}.kind` });
  const options = useWatch({ control, name: `${base}.options` });

  const errors = formState.errors.questions?.[index];
  const revalidate = () => {
    if (formState.isSubmitted) void trigger(base);
  };

  const setKind = (next: QcmKind) => {
    if (next === kind) return;
    setValue(`${base}.kind`, next, { shouldDirty: true });
    optionsForKind(getValues(`${base}.options`), next).forEach((option, optionIndex) => {
      setValue(`${base}.options.${optionIndex}.isCorrect`, option.isCorrect, { shouldDirty: true });
    });
    revalidate();
  };

  const toggleCorrect = (optionIndex: number) => {
    const current = getValues(`${base}.options`);
    current.forEach((option, i) => {
      const next =
        kind === 'single' ? i === optionIndex : i === optionIndex ? !option.isCorrect : option.isCorrect;
      if (next !== option.isCorrect) {
        setValue(`${base}.options.${i}.isCorrect`, next, { shouldDirty: true });
      }
    });
    revalidate();
  };

  const removeOption = (optionIndex: number) => {
    remove(optionIndex);
    revalidate();
  };

  const addOption = () => {
    append(emptyOption(), { shouldFocus: true });
    revalidate();
  };

  const optionsMessage = optionsError(errors?.options, kind, t);
  const inputType = kind === 'single' ? 'radio' : 'checkbox';
  const groupName = `qcm-correct-${index}`;

  return (
    <Card
      variant="layered"
      padding="md"
      className={[
        'flex flex-col gap-[var(--space-4)]',
        errors ? 'border-[var(--color-semantic-danger-border)]' : '',
      ].join(' ')}
      aria-labelledby={`${groupName}-title`}
      role="group"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={`${groupName}-title`} className="text-sm font-semibold text-ink-muted tabular-nums">
          {t.question(index + 1, total)}
        </h2>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={t.moveUp}
            title={t.moveUp}
            disabled={disabled || index === 0}
            onClick={onMoveUp}
          >
            <ArrowUpIcon className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={t.moveDown}
            title={t.moveDown}
            disabled={disabled || index === total - 1}
            onClick={onMoveDown}
          >
            <ArrowDownIcon className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={t.duplicate}
            title={t.duplicate}
            disabled={disabled}
            onClick={onDuplicate}
          >
            <CopyIcon className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={t.remove}
            title={t.remove}
            disabled={disabled}
            onClick={onRemove}
          >
            <TrashIcon className="h-4 w-4 text-[var(--color-semantic-danger-text)]" aria-hidden="true" />
          </Button>
        </div>
      </div>

      <Textarea
        label={t.questionText}
        placeholder={t.questionPlaceholder}
        dir="auto"
        rows={2}
        className="[&_textarea]:min-h-[64px]"
        disabled={disabled}
        error={textError(errors?.text, t.errors.textRequired, t.errors.textTooLong, t.errors.invalid)}
        {...register(`${base}.text`)}
      />

      <div className="flex flex-col gap-2">
        <span id={`${groupName}-kind`} className="text-sm font-medium text-ink-primary">
          {t.kind}
        </span>
        <div
          role="radiogroup"
          aria-labelledby={`${groupName}-kind`}
          className="inline-flex w-full rounded-[var(--radius-md)] border border-line-default bg-surface-secondary p-1 sm:w-auto sm:self-start"
        >
          {(['single', 'multiple'] as const).map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={kind === value}
              disabled={disabled}
              onClick={() => setKind(value)}
              className={[
                'min-h-9 flex-1 rounded-[var(--radius-sm)] px-3 text-sm font-semibold transition-colors sm:flex-none',
                kind === value
                  ? 'bg-surface-primary text-brand-navy shadow-sm'
                  : 'text-ink-muted hover:text-ink-primary',
                disabled ? 'cursor-not-allowed opacity-65' : 'cursor-pointer',
              ].join(' ')}
            >
              {value === 'single' ? t.single : t.multiple}
            </button>
          ))}
        </div>
      </div>

      <fieldset className="flex flex-col gap-2" disabled={disabled}>
        <legend className="mb-1 flex w-full flex-wrap items-baseline justify-between gap-2">
          <span className="text-sm font-medium text-ink-primary">{t.options}</span>
          <span className="flex gap-2 text-xs text-ink-muted tabular-nums">
            <span>{kind === 'single' ? t.optionsHintSingle : t.optionsHintMultiple}</span>
            <span>{t.optionCount(fields.length)}</span>
          </span>
        </legend>

        {fields.map((field, optionIndex) => {
          const optionErrors = errors?.options?.[optionIndex];
          const isCorrect = options?.[optionIndex]?.isCorrect ?? false;
          return (
            <div key={field.id} className="flex items-start gap-2">
              <label className="flex min-h-11 shrink-0 cursor-pointer items-center px-1">
                <input
                  type={inputType}
                  name={groupName}
                  checked={isCorrect}
                  onChange={() => toggleCorrect(optionIndex)}
                  aria-label={t.markCorrect(optionIndex + 1)}
                  className="h-5 w-5 accent-[var(--color-semantic-success-text)]"
                />
              </label>
              <Input
                aria-label={t.option(optionIndex + 1)}
                placeholder={t.option(optionIndex + 1)}
                dir="auto"
                className={isCorrect ? '[&_input]:border-[var(--color-semantic-success-border)]' : ''}
                error={textError(
                  optionErrors?.text,
                  t.errors.optionRequired,
                  t.errors.optionTooLong,
                  t.errors.invalid
                )}
                {...register(`${base}.options.${optionIndex}.text`)}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="mt-1 shrink-0"
                aria-label={t.removeOption(optionIndex + 1)}
                title={t.removeOption(optionIndex + 1)}
                disabled={disabled || fields.length <= QCM_MIN_OPTIONS}
                onClick={() => removeOption(optionIndex)}
              >
                <XIcon className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          );
        })}

        {optionsMessage && (
          <p role="alert" className="text-xs font-medium text-[var(--color-semantic-danger-text)]">
            {optionsMessage}
          </p>
        )}

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="self-start"
          leftIcon={<PlusIcon className="h-4 w-4" aria-hidden="true" />}
          disabled={disabled || fields.length >= QCM_MAX_OPTIONS}
          onClick={addOption}
        >
          {t.addOption}
        </Button>
      </fieldset>

      <Textarea
        label={t.explanation}
        helperText={t.explanationHelp}
        dir="auto"
        rows={2}
        className="[&_textarea]:min-h-[64px]"
        disabled={disabled}
        error={textError(
          errors?.explanation,
          t.errors.invalid,
          t.errors.explanationTooLong,
          t.errors.invalid
        )}
        {...register(`${base}.explanation`)}
      />
    </Card>
  );
};
