'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { useLocale } from 'next-intl';
import {
  ArrowClockwiseIcon,
  CameraIcon,
  CheckCircleIcon,
  CloudArrowUpIcon,
  FilePdfIcon,
  FileTextIcon,
  TrashIcon,
  XIcon,
} from '@phosphor-icons/react';
import {
  UPLOAD_RULES,
  type CreateUploadResponse,
  type UploadPurpose,
  type UploadRule,
} from '@mhq/contracts';
import { api, ApiClientError } from '@/lib/api';
import { putWithProgress } from '@/lib/upload';
import { Spinner } from './Spinner';
import { Button } from './button';

const REQUIRED_MARK = '*';
const MB = 1024 * 1024;

type Locale = 'fr' | 'ar';

const STRINGS = {
  fr: {
    uploading: 'Téléversement du document en cours...',
    dropHere: 'Glissez-déposez vos justificatifs ici',
    dropOne: 'Glissez-déposez votre fichier ici',
    formats: (maxSizeMB: number) =>
      `Formats acceptés : PDF, JPG, PNG · Taille maximale ${maxSizeMB} Mo par fichier`,
    allowed: (types: string, maxSizeMB: number) =>
      `Formats acceptés : ${types} · ${maxSizeMB} Mo maximum`,
    browse: 'Parcourir mes fichiers',
    camera: 'Prendre une photo',
    replace: 'Remplacer',
    remove: (name: string) => `Retirer ${name}`,
    cancel: 'Annuler',
    retry: 'Réessayer',
    sending: (percent: number) => `Envoi… ${percent} %`,
    sent: 'Fichier envoyé',
    progressLabel: 'Progression de l’envoi',
    filesLabel: 'Fichiers ajoutés',
    errorType: (types: string) => `Format non accepté. Choisissez un fichier ${types}.`,
    errorSize: (maxSizeMB: number) => `Le fichier dépasse la limite de ${maxSizeMB} Mo.`,
    errorEmpty: 'Le fichier est vide.',
    errorNetwork: 'L’envoi a échoué (connexion interrompue ?). Réessayez.',
    errorSession: 'Votre session a expiré. Reconnectez-vous puis réessayez.',
    errorForbidden: 'Vous ne pouvez pas envoyer ce fichier pour le moment.',
    or: 'ou',
    units: { b: 'o', kb: 'Ko', mb: 'Mo' },
  },
  ar: {
    uploading: 'جارٍ رفع المستند...',
    dropHere: 'اسحب وأفلت وثائقك الثبوتية هنا',
    dropOne: 'اسحب وأفلت ملفك هنا',
    formats: (maxSizeMB: number) =>
      `الصيغ المقبولة: PDF، JPG، PNG · الحجم الأقصى ${maxSizeMB} ميغابايت لكل ملف`,
    allowed: (types: string, maxSizeMB: number) =>
      `الصيغ المقبولة: ${types} · بحد أقصى ${maxSizeMB} ميغابايت`,
    browse: 'تصفح ملفاتي',
    camera: 'التقاط صورة',
    replace: 'استبدال',
    remove: (name: string) => `إزالة ${name}`,
    cancel: 'إلغاء',
    retry: 'إعادة المحاولة',
    sending: (percent: number) => `جارٍ الإرسال… ${percent}٪`,
    sent: 'تم إرسال الملف',
    progressLabel: 'تقدم الإرسال',
    filesLabel: 'الملفات المضافة',
    errorType: (types: string) => `صيغة غير مقبولة. اختر ملف ${types}.`,
    errorSize: (maxSizeMB: number) => `يتجاوز الملف الحد الأقصى ${maxSizeMB} ميغابايت.`,
    errorEmpty: 'الملف فارغ.',
    errorNetwork: 'فشل الإرسال (انقطاع الاتصال؟). أعد المحاولة.',
    errorSession: 'انتهت جلستك. سجّل الدخول مجددًا ثم أعد المحاولة.',
    errorForbidden: 'لا يمكنك إرسال هذا الملف حاليًا.',
    or: 'أو',
    units: { b: 'بايت', kb: 'كيلوبايت', mb: 'ميغابايت' },
  },
} as const;

type Strings = (typeof STRINGS)[Locale];

/** A file already stored: the key to send with the form, plus what to show. */
export interface UploadedFile {
  key: string;
  name: string;
  size?: number;
  contentType?: string;
}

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
  /** Size limit in MB. With `purpose`, the smaller of this and the purpose's limit wins. */
  maxSizeMB?: number;
  required?: boolean;
  disabled?: boolean;

  /* List mode (no `purpose`): the parent keeps the selected files. */
  files?: UploadedFileItem[];
  isUploading?: boolean;
  onFilesSelected?: (files: File[]) => void | Promise<void>;
  onRemoveFile?: (id: string) => void;

  /*
   * Upload mode (`purpose` set): one file, checked against `UPLOAD_RULES`,
   * sent with `POST /uploads` + presigned PUT (spec §8), with progress,
   * cancel, retry and remove. `onChange` receives the stored key.
   */
  purpose?: UploadPurpose;
  /** Needed for course purposes (`lesson_video`, `lesson_file*`, `cover`). */
  courseId?: string;
  value?: UploadedFile | null;
  onChange?: (value: UploadedFile | null) => void;
  /** True while a file is being sent, so the form can hold its submit. */
  onBusyChange?: (busy: boolean) => void;
}

/* ----------------------------------------------------------------------------
 * File checks (shared with callers that need them before the component)
 * ------------------------------------------------------------------------- */

export type FileProblem = 'type' | 'size' | 'empty';

const EXTENSION_ALIASES: Record<string, string> = { jpeg: 'jpg' };

/**
 * The content type to send for `file` under `rule`, or null when it is not
 * allowed. Some mobile browsers give no type: fall back to the extension.
 */
export function resolveContentType(
  file: Pick<File, 'name' | 'type'>,
  rule: UploadRule,
): string | null {
  const type = file.type.trim().toLowerCase();
  if (type && Object.hasOwn(rule.contentTypes, type)) return type;
  if (type && type !== 'application/octet-stream') return null;
  const rawExtension = file.name.split('.').pop()?.toLowerCase() ?? '';
  const extension = EXTENSION_ALIASES[rawExtension] ?? rawExtension;
  const match = Object.entries(rule.contentTypes).find(([, ext]) => ext === extension);
  return match ? match[0] : null;
}

/** Type and size check before anything is sent. */
export function checkFile(
  file: Pick<File, 'name' | 'type' | 'size'>,
  rule: UploadRule,
  maxBytes: number = rule.maxBytes,
): FileProblem | null {
  if (!resolveContentType(file, rule)) return 'type';
  if (file.size === 0) return 'empty';
  if (file.size > maxBytes) return 'size';
  return null;
}

function typesLabel(rule: UploadRule): string {
  return [...new Set(Object.values(rule.contentTypes))].map((ext) => ext.toUpperCase()).join(', ');
}

function acceptFor(rule: UploadRule): string {
  const extensions = [...new Set(Object.values(rule.contentTypes))].flatMap((ext) =>
    ext === 'jpg' ? ['.jpg', '.jpeg'] : [`.${ext}`],
  );
  return [...Object.keys(rule.contentTypes), ...extensions].join(',');
}

function formatFileSize(bytes: number, s: Strings): string {
  if (bytes < 1024) return `${bytes} ${s.units.b}`;
  if (bytes < MB) return `${(bytes / 1024).toFixed(0)} ${s.units.kb}`;
  return `${(bytes / MB).toFixed(1)} ${s.units.mb}`;
}

function toMB(bytes: number): number {
  return Math.round((bytes / MB) * 10) / 10;
}

function isImageType(type: string | undefined): boolean {
  return Boolean(type && type.startsWith('image/'));
}

function isAbort(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

/* ----------------------------------------------------------------------------
 * Component
 * ------------------------------------------------------------------------- */

export const FileUpload: React.FC<FileUploadProps> = (props) => {
  const s = STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
  return props.purpose ? (
    <SingleUpload {...props} purpose={props.purpose} s={s} />
  ) : (
    <FileListField {...props} s={s} />
  );
};

/** Label + dropzone + error shared by both modes. */
function Field({
  inputId,
  label,
  required,
  helperText,
  error,
  children,
}: {
  inputId: string;
  label?: string;
  required?: boolean;
  helperText?: string;
  error?: string | null;
  children: React.ReactNode;
}) {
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
      {children}
      {error ? (
        <p role="alert" className="text-xs font-medium text-[var(--color-semantic-danger-text)]">
          {error}
        </p>
      ) : (
        helperText && <p className="text-xs text-ink-muted">{helperText}</p>
      )}
    </div>
  );
}

function Dropzone({
  isDragging,
  hasError,
  disabled,
  onDragChange,
  onDropFiles,
  children,
}: {
  isDragging: boolean;
  hasError: boolean;
  disabled?: boolean;
  onDragChange: (dragging: boolean) => void;
  onDropFiles: (files: FileList) => void;
  children: React.ReactNode;
}) {
  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        if (!disabled) onDragChange(true);
      }}
      onDragLeave={() => onDragChange(false)}
      onDrop={(event) => {
        event.preventDefault();
        onDragChange(false);
        if (!disabled) onDropFiles(event.dataTransfer.files);
      }}
      className={[
        'rounded-[var(--radius-md)] border border-dashed p-[var(--space-5)] sm:p-[var(--space-6)]',
        'flex flex-col items-center justify-center text-center origami-transition',
        disabled ? 'opacity-70' : '',
        isDragging
          ? 'border-brand-azure bg-surface-tertiary'
          : hasError
            ? 'border-[var(--color-semantic-danger-border)] bg-[var(--color-semantic-danger-bg)]/30'
            : 'border-line-default bg-surface-secondary/60 hover:border-brand-azure',
      ].join(' ')}
    >
      {children}
    </div>
  );
}

/* List mode: kept for callers that manage their own files. */
function FileListField({
  label,
  helperText,
  error,
  accept = '.pdf,.jpg,.jpeg,.png',
  multiple = true,
  maxSizeMB = 10,
  files = [],
  isUploading = false,
  onFilesSelected,
  onRemoveFile,
  required,
  disabled,
  s,
}: FileUploadProps & { s: Strings }) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setLocalError(null);
    const maxBytes = maxSizeMB * MB;
    const selected = Array.from(fileList);
    const tooBig = selected.find((file) => file.size > maxBytes);
    if (tooBig) {
      setLocalError(s.errorSize(maxSizeMB));
      return;
    }
    await onFilesSelected?.(selected);
    if (inputRef.current) inputRef.current.value = '';
  };

  const displayError = error || localError;

  return (
    <Field
      inputId={inputId}
      label={label}
      required={required}
      helperText={helperText}
      error={displayError}
    >
      <Dropzone
        isDragging={isDragging}
        hasError={Boolean(displayError)}
        disabled={disabled || isUploading}
        onDragChange={setIsDragging}
        onDropFiles={(dropped) => void handleFiles(dropped)}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={accept}
          multiple={multiple}
          disabled={disabled || isUploading}
          className="sr-only"
          onChange={(event) => void handleFiles(event.target.files)}
        />
        <div className="flex items-center justify-center text-brand-azure mb-[var(--space-3)]">
          {isUploading ? (
            <Spinner size="lg" tone="brand" label={s.uploading} />
          ) : (
            <CloudArrowUpIcon className="h-8 w-8" aria-hidden="true" />
          )}
        </div>
        <p className="text-sm font-semibold text-ink-primary">
          {isUploading ? s.uploading : s.dropHere}
        </p>
        <p className="mt-1 text-xs text-ink-muted">{s.formats(maxSizeMB)}</p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-[var(--space-4)]"
          disabled={disabled || isUploading}
          onClick={() => inputRef.current?.click()}
        >
          {s.browse}
        </Button>
      </Dropzone>

      {files.length > 0 && (
        <ul
          className="flex flex-col gap-[var(--space-2)] mt-[var(--space-1)]"
          aria-label={s.filesLabel}
        >
          {files.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-[var(--space-3)] rounded-[var(--radius-sm)] border border-line-subtle bg-surface-primary px-[var(--space-3)] py-[var(--space-2)]"
            >
              <div className="flex items-center gap-[var(--space-3)] min-w-0">
                <FileTextIcon className="h-4 w-4 text-brand-azure shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p dir="auto" className="text-sm font-medium text-ink-primary truncate">
                    {item.name}
                  </p>
                  <p className="text-xs text-ink-muted tabular-nums">
                    {formatFileSize(item.size, s)}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onRemoveFile?.(item.id)}
                aria-label={s.remove(item.name)}
                className="!px-2 text-ink-muted hover:text-[var(--color-semantic-danger-text)]"
              >
                <TrashIcon className="h-4 w-4" aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Field>
  );
}

type Phase =
  | { kind: 'idle' }
  | { kind: 'uploading'; file: File; contentType: string; progress: number }
  | { kind: 'failed'; file: File; contentType: string; message: string };

/* Upload mode: one file, sent straight to storage. */
function SingleUpload({
  label,
  helperText,
  error,
  accept,
  maxSizeMB,
  required,
  disabled,
  purpose,
  courseId,
  value = null,
  onChange,
  onBusyChange,
  s,
}: FileUploadProps & { purpose: UploadPurpose; s: Strings }) {
  const rule = UPLOAD_RULES[purpose];
  const maxBytes = Math.min(rule.maxBytes, maxSizeMB ? maxSizeMB * MB : rule.maxBytes);
  const types = typesLabel(rule);
  const acceptsImages = Object.keys(rule.contentTypes).some(isImageType);

  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' });
  const [checkError, setCheckError] = useState<string | null>(null);
  // The last file picked here, for the preview of the stored value.
  const [localFile, setLocalFile] = useState<File | null>(null);

  // Abort a running upload when the field goes away.
  useEffect(() => () => controllerRef.current?.abort(), []);

  const shownFile = phase.kind === 'idle' ? (value ? localFile : null) : phase.file;
  const previewUrl = useMemo(
    () => (shownFile && isImageType(shownFile.type) ? URL.createObjectURL(shownFile) : null),
    [shownFile],
  );
  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );

  const setBusy = (busy: boolean) => onBusyChange?.(busy);

  const messageFor = (caught: unknown): string => {
    if (caught instanceof ApiClientError) {
      if (caught.code === 'UNAUTHENTICATED') return s.errorSession;
      if (caught.code === 'VALIDATION') return s.errorType(types);
      if (caught.statusCode === 403 || caught.statusCode === 404) return s.errorForbidden;
    }
    return s.errorNetwork;
  };

  const send = async (file: File, contentType: string) => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setPhase({ kind: 'uploading', file, contentType, progress: 0 });
    setBusy(true);
    try {
      const target = await api<CreateUploadResponse>('/uploads', {
        method: 'POST',
        body: JSON.stringify({
          purpose,
          contentType,
          size: file.size,
          ...(courseId ? { courseId } : {}),
        }),
        signal: controller.signal,
      });
      // putWithProgress never settles for an already-aborted signal.
      if (controller.signal.aborted) return;
      await putWithProgress(target.url, file, {
        contentType: target.headers['content-type'] ?? contentType,
        signal: controller.signal,
        onProgress: (progress) =>
          setPhase((current) =>
            current.kind === 'uploading' && current.file === file
              ? { ...current, progress }
              : current,
          ),
      });
      setLocalFile(file);
      setPhase({ kind: 'idle' });
      onChange?.({ key: target.key, name: file.name, size: file.size, contentType });
    } catch (caught) {
      // Cancel already reset the field.
      if (controller.signal.aborted || isAbort(caught)) return;
      setPhase({ kind: 'failed', file, contentType, message: messageFor(caught) });
    } finally {
      if (controllerRef.current === controller) {
        controllerRef.current = null;
        setBusy(false);
      }
    }
  };

  const pick = (fileList: FileList | null | undefined) => {
    const file = fileList?.[0];
    if (!file) return;
    setCheckError(null);
    const problem = checkFile(file, rule, maxBytes);
    if (problem) {
      setCheckError(
        problem === 'type'
          ? s.errorType(types)
          : problem === 'empty'
            ? s.errorEmpty
            : s.errorSize(toMB(maxBytes)),
      );
      return;
    }
    const contentType = resolveContentType(file, rule);
    if (contentType) void send(file, contentType);
  };

  const cancel = () => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    setBusy(false);
    setPhase({ kind: 'idle' });
  };

  const remove = () => {
    cancel();
    setLocalFile(null);
    setCheckError(null);
    onChange?.(null);
  };

  const openPicker = (ref: React.RefObject<HTMLInputElement | null>) => ref.current?.click();

  const isBusy = phase.kind === 'uploading';
  const shownError = checkError ?? (phase.kind === 'failed' ? phase.message : null) ?? error;
  const showDropzone = phase.kind === 'idle' && !value;
  const rowName = phase.kind === 'idle' ? value?.name : phase.file.name;
  const rowSize = phase.kind === 'idle' ? value?.size : phase.file.size;
  const rowType = phase.kind === 'idle' ? value?.contentType : phase.contentType;

  const inputProps = {
    type: 'file' as const,
    accept: accept ?? acceptFor(rule),
    className: 'sr-only',
    disabled: disabled || isBusy,
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
      const files = event.target.files;
      pick(files);
      event.target.value = '';
    },
  };

  return (
    <Field
      inputId={inputId}
      label={label}
      required={required}
      helperText={helperText ?? s.allowed(types, toMB(maxBytes))}
      error={shownError}
    >
      <input ref={inputRef} id={inputId} {...inputProps} />
      {acceptsImages && (
        <input
          ref={cameraRef}
          capture="environment"
          tabIndex={-1}
          aria-hidden="true"
          {...inputProps}
        />
      )}

      {showDropzone ? (
        <Dropzone
          isDragging={isDragging}
          hasError={Boolean(shownError)}
          disabled={disabled}
          onDragChange={setIsDragging}
          onDropFiles={pick}
        >
          <CloudArrowUpIcon
            className="h-8 w-8 text-brand-azure mb-[var(--space-2)]"
            aria-hidden="true"
          />
          <p className="hidden md:block text-sm font-semibold text-ink-primary">{s.dropOne}</p>
          <div className="mt-[var(--space-3)] flex flex-wrap items-center justify-center gap-[var(--space-2)]">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled}
              onClick={() => openPicker(inputRef)}
            >
              {s.browse}
            </Button>
            {acceptsImages && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="md:hidden"
                leftIcon={<CameraIcon className="h-4 w-4" aria-hidden="true" />}
                disabled={disabled}
                onClick={() => openPicker(cameraRef)}
              >
                {s.camera}
              </Button>
            )}
          </div>
        </Dropzone>
      ) : (
        <div
          className={[
            'flex flex-col gap-[var(--space-3)] rounded-[var(--radius-md)] border bg-surface-primary p-[var(--space-3)]',
            phase.kind === 'failed'
              ? 'border-[var(--color-semantic-danger-border)]'
              : 'border-line-subtle',
          ].join(' ')}
        >
          <div className="flex items-center gap-[var(--space-3)] min-w-0">
            <FilePreview url={previewUrl} contentType={rowType} name={rowName ?? ''} />
            <div className="min-w-0 flex-1">
              <p dir="auto" className="text-sm font-medium text-ink-primary truncate">
                {rowName}
              </p>
              <p className="text-xs text-ink-muted tabular-nums">
                {phase.kind === 'uploading' ? (
                  s.sending(phase.progress)
                ) : (
                  <>
                    {rowSize !== undefined && formatFileSize(rowSize, s)}
                    {phase.kind === 'idle' && (
                      <span className="ms-2 inline-flex items-center gap-1 text-[var(--color-semantic-success-text)]">
                        <CheckCircleIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        {s.sent}
                      </span>
                    )}
                  </>
                )}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {phase.kind === 'uploading' && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="!px-2"
                  leftIcon={<XIcon className="h-4 w-4" aria-hidden="true" />}
                  onClick={cancel}
                >
                  {s.cancel}
                </Button>
              )}
              {phase.kind === 'failed' && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="!px-2"
                  leftIcon={<ArrowClockwiseIcon className="h-4 w-4" aria-hidden="true" />}
                  disabled={disabled}
                  onClick={() => void send(phase.file, phase.contentType)}
                >
                  {s.retry}
                </Button>
              )}
              {phase.kind === 'idle' && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="!px-2"
                  disabled={disabled}
                  onClick={() => openPicker(inputRef)}
                >
                  {s.replace}
                </Button>
              )}
              {phase.kind !== 'uploading' && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={disabled}
                  onClick={remove}
                  aria-label={s.remove(rowName ?? '')}
                  className="!px-2 text-ink-muted hover:text-[var(--color-semantic-danger-text)]"
                >
                  <TrashIcon className="h-4 w-4" aria-hidden="true" />
                </Button>
              )}
            </div>
          </div>
          {phase.kind === 'uploading' && (
            <div
              role="progressbar"
              aria-label={s.progressLabel}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={phase.progress}
              className="flex h-2 w-full overflow-hidden rounded-[var(--radius-full)] bg-surface-tertiary"
            >
              <div
                className="h-full origami-grad-deep transition-[width] duration-200"
                style={{ width: `${phase.progress}%` }}
              />
            </div>
          )}
        </div>
      )}
    </Field>
  );
}

function FilePreview({
  url,
  contentType,
  name,
}: {
  url: string | null;
  contentType?: string;
  name: string;
}) {
  const box =
    'flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-sm)] border border-line-subtle bg-surface-secondary text-brand-azure';
  if (url) {
    return (
      <span className={box}>
        <Image
          src={url}
          alt={name}
          width={48}
          height={48}
          unoptimized
          className="h-full w-full object-cover"
        />
      </span>
    );
  }
  return (
    <span className={box} aria-hidden="true">
      {contentType === 'application/pdf' ? (
        <FilePdfIcon className="h-6 w-6" />
      ) : (
        <FileTextIcon className="h-6 w-6" />
      )}
    </span>
  );
}
