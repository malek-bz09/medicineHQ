'use client';

import { CheckCircleIcon, CloudArrowUpIcon } from '@phosphor-icons/react';
import { useLocale } from 'next-intl';
import { useId, useState } from 'react';
import { Spinner } from '@/components/ui';
import {
  checkDocumentFile,
  DOCUMENT_ACCEPT,
  DOCUMENT_MAX_BYTES,
  onboardingService,
} from '@/services/onboardingService';

const MAX_MB = Math.floor(DOCUMENT_MAX_BYTES / (1024 * 1024));

const STRINGS = {
  fr: {
    choose: 'Choisir un fichier',
    replace: 'Remplacer le fichier',
    hint: `JPG, PNG ou PDF, ${MAX_MB} Mo maximum.`,
    uploading: 'Envoi en cours…',
    uploaded: 'Fichier envoyé :',
    errorType: 'Format non accepté : choisissez un JPG, un PNG ou un PDF.',
    errorSize: `Le fichier doit peser ${MAX_MB} Mo maximum.`,
    errorUpload: 'L’envoi du fichier a échoué. Réessayez.',
  },
  ar: {
    choose: 'اختر ملفًا',
    replace: 'استبدال الملف',
    hint: `JPG أو PNG أو PDF، بحد أقصى ${MAX_MB} ميغابايت.`,
    uploading: 'جارٍ الإرسال…',
    uploaded: 'تم إرسال الملف:',
    errorType: 'صيغة غير مقبولة: اختر ملف JPG أو PNG أو PDF.',
    errorSize: `يجب ألا يتجاوز حجم الملف ${MAX_MB} ميغابايت.`,
    errorUpload: 'فشل إرسال الملف. أعد المحاولة.',
  },
} as const;

export type UploadedDocument = { key: string; name: string };

export interface DocumentUploadFieldProps {
  label: string;
  value: UploadedDocument | null;
  onChange: (value: UploadedDocument | null) => void;
  /** Error from the surrounding form (e.g. "required"). */
  error?: string;
  disabled?: boolean;
}

/**
 * One document (enrollment card or diploma) uploaded with a presigned PUT
 * (spec §8, purpose `document`). Reports the storage key to the form.
 */
export function DocumentUploadField({
  label,
  value,
  onChange,
  error,
  disabled,
}: DocumentUploadFieldProps) {
  const t = useLocale() === 'ar' ? STRINGS.ar : STRINGS.fr;
  const inputId = useId();
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    const problem = checkDocumentFile(file);
    if (problem) {
      setUploadError(problem === 'type' ? t.errorType : t.errorSize);
      return;
    }
    setIsUploading(true);
    try {
      const key = await onboardingService.uploadDocument(file);
      onChange({ key, name: file.name });
    } catch {
      onChange(null);
      setUploadError(t.errorUpload);
    } finally {
      setIsUploading(false);
    }
  };

  const shownError = uploadError ?? error;

  return (
    <div className="flex flex-col gap-[var(--space-1)]">
      <span className="text-sm font-medium text-ink-primary">{label}</span>
      <label
        htmlFor={inputId}
        className={[
          'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[var(--radius-md)] border border-dashed px-[var(--space-4)] py-[var(--space-5)] text-center text-sm origami-transition focus-within:ring-2 focus-within:ring-brand-azure',
          shownError ? 'border-[var(--color-semantic-danger-border)]' : 'border-line-default hover:border-brand-azure',
          disabled || isUploading ? 'pointer-events-none opacity-70' : '',
        ].join(' ')}
      >
        {isUploading ? (
          <Spinner size="md" label={t.uploading} />
        ) : value ? (
          <CheckCircleIcon className="h-6 w-6 text-brand-azure" aria-hidden="true" />
        ) : (
          <CloudArrowUpIcon className="h-6 w-6 text-brand-azure" aria-hidden="true" />
        )}
        <span className="font-semibold text-brand-navy">
          {isUploading ? t.uploading : value ? t.replace : t.choose}
        </span>
        {value && !isUploading && (
          <span className="max-w-full truncate text-xs text-ink-secondary">
            {t.uploaded} <span dir="auto">{value.name}</span>
          </span>
        )}
        <span className="text-xs text-ink-muted">{t.hint}</span>
        <input
          id={inputId}
          type="file"
          accept={DOCUMENT_ACCEPT}
          className="sr-only"
          disabled={disabled || isUploading}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            void handleFile(file);
          }}
        />
      </label>
      {shownError && (
        <p role="alert" className="text-xs text-[var(--color-semantic-danger-text)]">
          {shownError}
        </p>
      )}
    </div>
  );
}
