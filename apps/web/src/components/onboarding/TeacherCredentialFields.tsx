'use client';

import type { CredentialType } from '@mhq/contracts';
import { useLocale } from 'next-intl';
import { Input } from '@/components/ui';
import { DocumentUploadField, type UploadedDocument } from './DocumentUploadField';

const STRINGS = {
  fr: {
    legend: 'Justificatif',
    diploma: 'Diplôme',
    number: 'Numéro professionnel',
    diplomaLabel: 'Diplôme (fichier)',
    numberLabel: 'Numéro professionnel (ordre, matricule)',
  },
  ar: {
    legend: 'الإثبات',
    diploma: 'الشهادة',
    number: 'الرقم المهني',
    diplomaLabel: 'الشهادة (ملف)',
    numberLabel: 'الرقم المهني (رقم التسجيل)',
  },
} as const;

export type TeacherCredentialValue = {
  type: CredentialType;
  diploma: UploadedDocument | null;
  professionalNumber: string;
};

export const EMPTY_TEACHER_CREDENTIAL: TeacherCredentialValue = {
  type: 'diploma',
  diploma: null,
  professionalNumber: '',
};

export interface TeacherCredentialFieldsProps {
  value: TeacherCredentialValue;
  onChange: (value: TeacherCredentialValue) => void;
  error?: string;
  disabled?: boolean;
  /** True while the diploma is being sent. */
  onBusyChange?: (busy: boolean) => void;
}

/** Diploma file or professional number toggle (spec §4 teacher onboarding). */
export function TeacherCredentialFields({
  value,
  onChange,
  error,
  disabled,
  onBusyChange,
}: TeacherCredentialFieldsProps) {
  const t = useLocale() === 'ar' ? STRINGS.ar : STRINGS.fr;
  const options: { type: CredentialType; label: string }[] = [
    { type: 'diploma', label: t.diploma },
    { type: 'professional_number', label: t.number },
  ];

  return (
    <fieldset className="flex flex-col gap-[var(--space-3)]" disabled={disabled}>
      <legend className="mb-[var(--space-2)] text-sm font-medium text-ink-primary">{t.legend}</legend>
      <div role="radiogroup" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {options.map((option) => {
          const selected = value.type === option.type;
          return (
            <button
              key={option.type}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange({ ...value, type: option.type })}
              className={[
                'min-h-[44px] rounded-[var(--radius-sm)] border px-[var(--space-3)] text-sm font-semibold origami-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-azure',
                selected
                  ? 'border-brand-azure bg-surface-secondary text-brand-navy'
                  : 'border-line-default bg-surface-primary text-ink-secondary hover:border-brand-azure',
              ].join(' ')}
            >
              {option.label}
            </button>
          );
        })}
      </div>
      {value.type === 'diploma' ? (
        <DocumentUploadField
          label={t.diplomaLabel}
          value={value.diploma}
          onChange={(diploma) => onChange({ ...value, diploma })}
          error={error}
          disabled={disabled}
          onBusyChange={onBusyChange}
        />
      ) : (
        <Input
          label={t.numberLabel}
          value={value.professionalNumber}
          maxLength={100}
          dir="auto"
          error={error}
          onChange={(event) => onChange({ ...value, professionalNumber: event.target.value })}
        />
      )}
    </fieldset>
  );
}
