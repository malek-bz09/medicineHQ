'use client';

import { FileUpload, type UploadedFile } from '@/components/ui';

export type UploadedDocument = UploadedFile;

export interface DocumentUploadFieldProps {
  label: string;
  value: UploadedDocument | null;
  onChange: (value: UploadedDocument | null) => void;
  /** Error from the surrounding form (e.g. "required"). */
  error?: string;
  disabled?: boolean;
  /** True while the file is being sent, so the form can hold its submit. */
  onBusyChange?: (busy: boolean) => void;
}

/**
 * One document (enrollment card or diploma): jpg/png/pdf up to 5 MB, sent with
 * a presigned PUT (spec §8, purpose `document`). Reports the storage key.
 */
export function DocumentUploadField({
  label,
  value,
  onChange,
  error,
  disabled,
  onBusyChange,
}: DocumentUploadFieldProps) {
  return (
    <FileUpload
      purpose="document"
      label={label}
      required
      value={value}
      onChange={onChange}
      onBusyChange={onBusyChange}
      error={error}
      disabled={disabled}
    />
  );
}
