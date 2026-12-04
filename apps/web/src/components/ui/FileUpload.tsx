'use client';

import React, { useId, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { CloudArrowUpIcon, FileTextIcon, TrashIcon } from '@phosphor-icons/react';
import { Spinner } from './Spinner';
import { Button } from './button';

const REQUIRED_MARK = '*';

const STRINGS = {
  fr: {
    uploading: 'Téléversement du document en cours...',
    dropHere: 'Glissez-déposez vos justificatifs ici',
    formats: (maxSizeMB: number) =>
      `Formats acceptés : PDF, JPG, PNG · Taille maximale ${maxSizeMB} Mo par fichier`,
    browse: 'Parcourir mes fichiers',
  },
  ar: {
    uploading: 'جارٍ رفع المستند...',
    dropHere: 'اسحب وأفلت وثائقك الثبوتية هنا',
    formats: (maxSizeMB: number) =>
      `الصيغ المقبولة: PDF، JPG، PNG · الحجم الأقصى ${maxSizeMB} ميغابايت لكل ملف`,
    browse: 'تصفح ملفاتي',
  },
} as const;

export interface UploadedFileItem {
  id: string;
  name: string;
  size: number;
}

export interface FileUploadProps {
  label?: string;
  helperText?: string;
  error?: string;
  accept?: string;
  multiple?: boolean;
  maxSizeMB?: number;
  files: UploadedFileItem[];
  isUploading?: boolean;
  onFilesSelected: (files: File[]) => void | Promise<void>;
  onRemoveFile: (id: string) => void;
  required?: boolean;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

export const FileUpload: React.FC<FileUploadProps> = ({
  label,
  helperText,
  error,
  accept = '.pdf,.jpg,.jpeg,.png',
  multiple = true,
  maxSizeMB = 10,
  files,
  isUploading = false,
  onFilesSelected,
  onRemoveFile,
  required,
}) => {
  const s = STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setLocalError(null);

    const maxBytes = maxSizeMB * 1024 * 1024;
    const validFiles: File[] = [];

    for (const file of Array.from(fileList)) {
      if (file.size > maxBytes) {
        setLocalError(`Le fichier "${file.name}" dépasse la limite de ${maxSizeMB} Mo.`);
        return;
      }
      validFiles.push(file);
    }

    await onFilesSelected(validFiles);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const displayError = error || localError;

  return (
    <div className="flex flex-col gap-[var(--space-2)] w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="text-sm font-medium text-ink-primary flex items-center gap-[var(--space-1)]"
        >
          <span>{label}</span>
          {required && (
            <span className="text-brand-azure" aria-hidden="true">
              {REQUIRED_MARK}
            </span>
          )}
        </label>
      )}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          void handleFiles(e.dataTransfer.files);
        }}
        className={[
          'rounded-[var(--radius-md)] border border-dashed p-[var(--space-6)]',
          'flex flex-col items-center justify-center text-center origami-transition',
          isDragging
            ? 'border-brand-azure bg-surface-tertiary'
            : displayError
              ? 'border-[var(--color-semantic-danger-border)] bg-[var(--color-semantic-danger-bg)]/30'
              : 'border-line-default bg-surface-secondary/60 hover:border-brand-azure',
        ].join(' ')}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={accept}
          multiple={multiple}
          className="sr-only"
          onChange={(e) => void handleFiles(e.target.files)}
        />

        <div className="flex items-center justify-center text-brand-azure mb-[var(--space-3)]">
          {isUploading ? (
            <Spinner size="lg" tone="brand" />
          ) : (
            <CloudArrowUpIcon className="h-8 w-8" aria-hidden="true" />
          )}
        </div>

        <p className="text-sm font-semibold text-ink-primary">
          {isUploading ? s.uploading : s.dropHere}
        </p>
        <p className="mt-1 text-xs text-ink-muted">
          {s.formats(maxSizeMB)}
        </p>

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-[var(--space-4)]"
          disabled={isUploading}
          onClick={() => inputRef.current?.click()}
        >
          {s.browse}
        </Button>
      </div>

      {files.length > 0 && (
        <ul className="flex flex-col gap-[var(--space-2)] mt-[var(--space-1)]" aria-label="Fichiers ajoutés">
          {files.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-[var(--space-3)] rounded-[var(--radius-sm)] border border-line-subtle bg-surface-primary px-[var(--space-3)] py-[var(--space-2)]"
            >
              <div className="flex items-center gap-[var(--space-3)] min-w-0">
                <FileTextIcon className="h-4 w-4 text-brand-azure shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink-primary truncate">
                    {item.name}
                  </p>
                  <p className="text-xs text-ink-muted tabular-nums">
                    {formatFileSize(item.size)}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onRemoveFile(item.id)}
                aria-label={`Supprimer ${item.name}`}
                className="!px-2 text-ink-muted hover:text-[var(--color-semantic-danger-text)]"
              >
                <TrashIcon className="h-4 w-4" aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}

      {displayError ? (
        <p role="alert" className="text-xs font-medium text-[var(--color-semantic-danger-text)]">
          {displayError}
        </p>
      ) : (
        helperText && <p className="text-xs text-ink-muted">{helperText}</p>
      )}
    </div>
  );
};
