'use client';

import {
  createOpportunitySchema,
  OPPORTUNITY_DESCRIPTION_MAX,
  OPPORTUNITY_DESCRIPTION_MIN,
  OPPORTUNITY_TITLE_MAX,
  OPPORTUNITY_TITLE_MIN,
  type CreateOpportunityInput,
  type OpportunityLabel,
} from '@mhq/contracts';
import { useLocale } from 'next-intl';
import { useState, type FormEvent } from 'react';
import { Button, Input, Select, Textarea } from '@/components/ui';
import { OpportunityErrorAlert } from './OpportunityErrorAlert';
import { labelName, toUiLocale } from './shared';

type Field = keyof CreateOpportunityInput;

const STRINGS = {
  fr: {
    title: 'Titre',
    titlePlaceholder: 'Ex. Stage d’été en cardiologie au CHU',
    label: 'Type d’annonce',
    labelPlaceholder: 'Choisissez un type',
    description: 'Description',
    descriptionPlaceholder: 'Lieu, dates, public concerné, modalités de candidature et contact…',
    descriptionHelp: `Entre ${OPPORTUNITY_DESCRIPTION_MIN} et ${OPPORTUNITY_DESCRIPTION_MAX} caractères.`,
    cancel: 'Annuler',
    errors: {
      title: `Le titre doit contenir entre ${OPPORTUNITY_TITLE_MIN} et ${OPPORTUNITY_TITLE_MAX} caractères.`,
      labelId: 'Choisissez un type d’annonce.',
      description: `La description doit contenir entre ${OPPORTUNITY_DESCRIPTION_MIN} et ${OPPORTUNITY_DESCRIPTION_MAX} caractères.`,
    } satisfies Record<Field, string>,
  },
  ar: {
    title: 'العنوان',
    titlePlaceholder: 'مثال: تربص صيفي في أمراض القلب بالمستشفى الجامعي',
    label: 'نوع الإعلان',
    labelPlaceholder: 'اختر نوعاً',
    description: 'الوصف',
    descriptionPlaceholder: 'المكان، التواريخ، الفئة المعنية، طريقة الترشح وجهة الاتصال…',
    descriptionHelp: `بين ${OPPORTUNITY_DESCRIPTION_MIN} و${OPPORTUNITY_DESCRIPTION_MAX} حرفاً.`,
    cancel: 'إلغاء',
    errors: {
      title: `يجب أن يحتوي العنوان على ${OPPORTUNITY_TITLE_MIN} إلى ${OPPORTUNITY_TITLE_MAX} حرفاً.`,
      labelId: 'اختر نوع الإعلان.',
      description: `يجب أن يحتوي الوصف على ${OPPORTUNITY_DESCRIPTION_MIN} إلى ${OPPORTUNITY_DESCRIPTION_MAX} حرفاً.`,
    } satisfies Record<Field, string>,
  },
} as const;

export interface OpportunityFormProps {
  labels: OpportunityLabel[];
  initial?: CreateOpportunityInput;
  submitLabel: string;
  isSubmitting: boolean;
  /** Error from the last submit (rendered as a localized alert). */
  submitError?: unknown;
  onSubmit: (values: CreateOpportunityInput) => void;
  onCancel?: () => void;
}

/** Title, label and description, validated with the contracts schema before sending. */
export function OpportunityForm({
  labels,
  initial,
  submitLabel,
  isSubmitting,
  submitError,
  onSubmit,
  onCancel,
}: OpportunityFormProps) {
  const locale = toUiLocale(useLocale());
  const t = STRINGS[locale];
  const [values, setValues] = useState<CreateOpportunityInput>(
    initial ?? { title: '', description: '', labelId: '' },
  );
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});

  const update = (field: Field, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = createOpportunitySchema.safeParse(values);
    if (!parsed.success) {
      const next: Partial<Record<Field, string>> = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (field === 'title' || field === 'description' || field === 'labelId') {
          next[field] = t.errors[field];
        }
      }
      setErrors(next);
      return;
    }
    onSubmit(parsed.data);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-[var(--space-4)]" noValidate>
      {submitError ? <OpportunityErrorAlert error={submitError} /> : null}

      <Input
        label={t.title}
        placeholder={t.titlePlaceholder}
        required
        dir="auto"
        maxLength={OPPORTUNITY_TITLE_MAX}
        value={values.title}
        error={errors.title}
        onChange={(event) => update('title', event.target.value)}
      />

      <Select
        label={t.label}
        required
        value={values.labelId}
        error={errors.labelId}
        onChange={(event) => update('labelId', event.target.value)}
        placeholder={t.labelPlaceholder}
        options={labels.map((label) => ({ value: label.id, label: labelName(label, locale) }))}
      />

      <Textarea
        label={t.description}
        placeholder={t.descriptionPlaceholder}
        helperText={t.descriptionHelp}
        required
        dir="auto"
        rows={8}
        maxLength={OPPORTUNITY_DESCRIPTION_MAX}
        value={values.description}
        error={errors.description}
        onChange={(event) => update('description', event.target.value)}
      />

      <div className="flex flex-wrap items-center justify-end gap-[var(--space-3)]">
        {onCancel ? (
          <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
            {t.cancel}
          </Button>
        ) : null}
        <Button type="submit" variant="primary" isLoading={isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
