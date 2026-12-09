'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { UploadSimpleIcon, XIcon } from '@phosphor-icons/react';
import {
  createTeacherLessonSchema,
  externalUrlSchema,
  UPLOAD_RULES,
  updateTeacherLessonSchema,
  type CreateTeacherLesson,
  type TeacherLesson,
  type TeacherLessonType,
  type UpdateTeacherLesson,
} from '@mhq/contracts';
import { Alert, Button, Input, Select, Textarea } from '@/components/ui';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/shadcn/dialog';
import { Link } from '@/i18n/navigation';
import {
  checkUploadFile,
  createTeacherLesson,
  updateTeacherLesson,
  uploadCourseFile,
  type CourseUploadPurpose,
} from '@/lib/api/creator';
import {
  builderErrorMessage,
  isAbortError,
  LESSON_TYPE_LABELS,
  qcmBuilderHref,
  TEACHER_LESSON_TYPES,
  useCreatorLocale,
} from './courseBuilderShared';

const STRINGS = {
  fr: {
    createTitle: 'Nouvelle leçon',
    editTitle: 'Modifier la leçon',
    hint: 'Choisissez le format puis renseignez son contenu. La description est facultative.',
    type: 'Format',
    title: 'Titre',
    description: 'Description (facultative)',
    file: 'Fichier',
    fileHint: {
      video: 'Vidéo MP4 (H.264) · 500 Mo maximum.',
      slides: 'Diaporama PDF · 50 Mo maximum.',
      file: 'PDF, PPTX, DOCX, JPG ou PNG · 50 Mo maximum.',
    },
    chooseFile: 'Choisir un fichier',
    replaceFile: 'Remplacer le fichier',
    currentFile: 'Fichier actuel :',
    newFile: 'Nouveau fichier :',
    noFile: 'Aucun fichier pour le moment (obligatoire avant la soumission).',
    uploading: 'Envoi en cours',
    cancelUpload: 'Annuler l’envoi',
    uploadCancelled: 'Envoi annulé.',
    uploadDone: 'Fichier envoyé. Enregistrez la leçon pour le conserver.',
    duration: 'Durée (minutes)',
    durationHint: 'Lue automatiquement depuis la vidéo ; modifiable.',
    article: 'Contenu (Markdown)',
    url: 'Adresse du lien',
    urlHint: 'http ou https uniquement ; le lien s’ouvre dans un nouvel onglet.',
    qcmHint:
      'Les questions se rédigent dans le constructeur de QCM, accessible une fois la leçon enregistrée.',
    editQuestions: 'Modifier les questions',
    cancel: 'Annuler',
    save: 'Enregistrer',
    errTitle: 'Saisissez un titre (200 caractères maximum).',
    errDescription: '2000 caractères maximum.',
    errArticle: 'Saisissez le contenu de l’article.',
    errUrl: 'Saisissez une adresse http ou https valide.',
    errDuration: 'Saisissez une durée en minutes (24 h maximum).',
    errType: 'Type de fichier non accepté pour ce format.',
    errSize: 'Fichier trop volumineux pour ce format.',
    errUploading: 'Attendez la fin de l’envoi du fichier.',
  },
  ar: {
    createTitle: 'درس جديد',
    editTitle: 'تعديل الدرس',
    hint: 'اختر الصيغة ثم أدخل محتواها. الوصف اختياري.',
    type: 'الصيغة',
    title: 'العنوان',
    description: 'الوصف (اختياري)',
    file: 'الملف',
    fileHint: {
      video: 'فيديو MP4 (H.264) · 500 ميغابايت كحد أقصى.',
      slides: 'عرض شرائح PDF · 50 ميغابايت كحد أقصى.',
      file: 'PDF أو PPTX أو DOCX أو JPG أو PNG · 50 ميغابايت كحد أقصى.',
    },
    chooseFile: 'اختر ملفًا',
    replaceFile: 'استبدال الملف',
    currentFile: 'الملف الحالي:',
    newFile: 'الملف الجديد:',
    noFile: 'لا يوجد ملف حاليًا (إلزامي قبل الإرسال للمراجعة).',
    uploading: 'جارٍ الرفع',
    cancelUpload: 'إلغاء الرفع',
    uploadCancelled: 'تم إلغاء الرفع.',
    uploadDone: 'تم رفع الملف. احفظ الدرس للاحتفاظ به.',
    duration: 'المدة (بالدقائق)',
    durationHint: 'تُقرأ تلقائيًا من الفيديو، ويمكن تعديلها.',
    article: 'المحتوى (Markdown)',
    url: 'عنوان الرابط',
    urlHint: 'http أو https فقط؛ يُفتح الرابط في علامة تبويب جديدة.',
    qcmHint: 'تُكتب الأسئلة في منشئ الاختبارات، المتاح بعد حفظ الدرس.',
    editQuestions: 'تعديل الأسئلة',
    cancel: 'إلغاء',
    save: 'حفظ',
    errTitle: 'أدخل عنوانًا (200 حرف كحد أقصى).',
    errDescription: '2000 حرف كحد أقصى.',
    errArticle: 'أدخل محتوى المقال.',
    errUrl: 'أدخل عنوان http أو https صالحًا.',
    errDuration: 'أدخل مدة بالدقائق (24 ساعة كحد أقصى).',
    errType: 'نوع الملف غير مقبول لهذه الصيغة.',
    errSize: 'الملف كبير جدًا لهذه الصيغة.',
    errUploading: 'انتظر انتهاء رفع الملف.',
  },
} as const;

type FileLessonType = 'video' | 'slides' | 'file';

const UPLOAD_PURPOSE: Record<FileLessonType, CourseUploadPurpose> = {
  video: 'lesson_video',
  slides: 'lesson_file_slides',
  file: 'lesson_file',
};

function isFileType(type: TeacherLessonType): type is FileLessonType {
  return type === 'video' || type === 'slides' || type === 'file';
}

/** Reads a video's duration in seconds from its metadata; null when the browser cannot. */
function readVideoDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    const done = (value: number | null) => {
      URL.revokeObjectURL(url);
      video.removeAttribute('src');
      resolve(value);
    };
    video.preload = 'metadata';
    video.onloadedmetadata = () =>
      done(Number.isFinite(video.duration) ? Math.round(video.duration) : null);
    video.onerror = () => done(null);
    video.src = url;
  });
}

function fileNameOfKey(key: string): string {
  return key.split('/').pop() ?? key;
}

type Errors = Partial<Record<'title' | 'description' | 'content' | 'duration' | 'file', string>>;

export interface LessonEditorDialogProps {
  open: boolean;
  courseId: string;
  /** Chapter that receives a new lesson. */
  moduleId: string;
  /** The lesson to edit; omitted to create one. */
  lesson?: TeacherLesson;
  onClose: () => void;
  onSaved: (lesson: TeacherLesson) => void;
}

/**
 * Create or edit a lesson (D-28): uploaded video (progress, cancel, duration
 * read from the file), PDF slides, file, Markdown article, external link or
 * QCM. Never YouTube.
 */
export function LessonEditorDialog(props: LessonEditorDialogProps) {
  const locale = useCreatorLocale();
  const t = STRINGS[locale];
  return (
    <Dialog open={props.open} onOpenChange={(open) => !open && props.onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{props.lesson ? t.editTitle : t.createTitle}</DialogTitle>
          <DialogDescription>{t.hint}</DialogDescription>
        </DialogHeader>
        {props.open && <LessonEditorForm {...props} />}
      </DialogContent>
    </Dialog>
  );
}

function LessonEditorForm({
  courseId,
  moduleId,
  lesson,
  onClose,
  onSaved,
}: LessonEditorDialogProps) {
  const locale = useCreatorLocale();
  const t = STRINGS[locale];
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [type, setType] = useState<TeacherLessonType>(
    lesson?.type === 'youtube' ? 'video' : (lesson?.type ?? 'video'),
  );
  const [title, setTitle] = useState(lesson?.title ?? '');
  const [description, setDescription] = useState(lesson?.description ?? '');
  const [articleBody, setArticleBody] = useState(lesson?.articleBody ?? '');
  const [externalUrl, setExternalUrl] = useState(lesson?.externalUrl ?? '');
  const [durationMin, setDurationMin] = useState(
    lesson?.durationSec ? String(Math.round((lesson.durationSec / 60) * 10) / 10) : '',
  );
  const [upload, setUpload] = useState<{
    name: string;
    progress: number;
    key: string | null;
  } | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);

  // Cancel an upload still running when the dialog closes.
  useEffect(() => () => abortRef.current?.abort(), []);

  const uploading = upload !== null && upload.key === null;
  const progressLabel = `${upload?.progress ?? 0}%`;

  const startUpload = async (file: File, fileType: FileLessonType) => {
    const check = checkUploadFile(file, UPLOAD_PURPOSE[fileType]);
    if (check) {
      setErrors((current) => ({ ...current, file: check === 'type' ? t.errType : t.errSize }));
      return;
    }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setErrors((current) => ({ ...current, file: undefined }));
    setUploadNotice(null);
    setUpload({ name: file.name, progress: 0, key: null });
    if (fileType === 'video') {
      void readVideoDuration(file).then((seconds) => {
        if (seconds && seconds > 0) setDurationMin(String(Math.round((seconds / 60) * 10) / 10));
      });
    }
    try {
      const key = await uploadCourseFile(file, courseId, UPLOAD_PURPOSE[fileType], {
        signal: controller.signal,
        onProgress: (progress) =>
          setUpload((current) => (current && !current.key ? { ...current, progress } : current)),
      });
      if (controller.signal.aborted) return;
      setUpload({ name: file.name, progress: 100, key });
      setUploadNotice(t.uploadDone);
    } catch (error) {
      if (abortRef.current !== controller) return;
      setUpload(null);
      if (isAbortError(error)) setUploadNotice(t.uploadCancelled);
      else setErrors((current) => ({ ...current, file: builderErrorMessage(error, locale) }));
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
    }
  };

  const cancelUpload = () => abortRef.current?.abort();

  const save = useMutation({
    mutationFn: (
      payload:
        | { kind: 'create'; body: CreateTeacherLesson }
        | { kind: 'update'; body: UpdateTeacherLesson },
    ) =>
      payload.kind === 'update' && lesson
        ? updateTeacherLesson(lesson.id, payload.body)
        : createTeacherLesson(moduleId, payload.body as CreateTeacherLesson),
    onSuccess: (saved) => onSaved(saved),
    onError: (error) => setFormError(builderErrorMessage(error, locale)),
  });

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    if (uploading) {
      setErrors({ file: t.errUploading });
      return;
    }
    const nextErrors: Errors = {};
    const trimmedDescription = description.trim();
    const base = { title: title.trim(), description: trimmedDescription || null };

    let durationSec: number | undefined;
    if (type === 'video' && durationMin.trim() !== '') {
      const minutes = Number(durationMin);
      if (!Number.isFinite(minutes) || minutes < 0 || minutes > 1440)
        nextErrors.duration = t.errDuration;
      else durationSec = Math.round(minutes * 60);
    }
    if (type === 'link' && !externalUrlSchema.safeParse(externalUrl).success) {
      nextErrors.content = t.errUrl;
    }
    if (type === 'article' && !articleBody.trim()) nextErrors.content = t.errArticle;

    const newKey = upload?.key ?? undefined;
    let payload:
      { kind: 'create'; body: CreateTeacherLesson } | { kind: 'update'; body: UpdateTeacherLesson };
    if (!lesson) {
      const body =
        type === 'video'
          ? { ...base, type, fileKey: newKey, durationSec }
          : type === 'slides' || type === 'file'
            ? { ...base, type, fileKey: newKey }
            : type === 'article'
              ? { ...base, type, articleBody }
              : type === 'link'
                ? { ...base, type, externalUrl }
                : { ...base, type };
      const parsed = createTeacherLessonSchema.safeParse(body);
      if (!parsed.success) collectIssues(parsed.error.issues, nextErrors);
      payload = {
        kind: 'create',
        body: parsed.success ? parsed.data : (body as CreateTeacherLesson),
      };
    } else {
      const body: UpdateTeacherLesson = { ...base };
      if (isFileType(type) && newKey) body.fileKey = newKey;
      if (type === 'video') {
        const next = durationSec ?? null;
        if (next !== lesson.durationSec) body.durationSec = next;
      }
      if (type === 'article') body.articleBody = articleBody;
      if (type === 'link') body.externalUrl = externalUrl;
      const parsed = updateTeacherLessonSchema.safeParse(body);
      if (!parsed.success) collectIssues(parsed.error.issues, nextErrors);
      payload = { kind: 'update', body: parsed.success ? parsed.data : body };
    }

    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;
    save.mutate(payload);
  };

  function collectIssues(issues: { path: PropertyKey[] }[], target: Errors) {
    for (const issue of issues) {
      const key = issue.path[0];
      if (key === 'title') target.title = t.errTitle;
      else if (key === 'description') target.description = t.errDescription;
      else if (key === 'articleBody') target.content = t.errArticle;
      else if (key === 'externalUrl') target.content = t.errUrl;
      else if (key === 'durationSec') target.duration = t.errDuration;
    }
  }

  const typeOptions = TEACHER_LESSON_TYPES.map((value) => ({
    value,
    label: LESSON_TYPE_LABELS[locale][value],
  }));
  const busy = save.isPending;

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-[var(--space-4)]">
      <Select
        label={t.type}
        value={type}
        options={typeOptions}
        disabled={Boolean(lesson) || busy || uploading}
        onChange={(event) => {
          setType(event.target.value as TeacherLessonType);
          setUpload(null);
          setUploadNotice(null);
          setErrors({});
        }}
      />
      <Input
        label={t.title}
        value={title}
        maxLength={200}
        dir="auto"
        required
        disabled={busy}
        error={errors.title}
        onChange={(event) => setTitle(event.target.value)}
      />
      <Textarea
        label={t.description}
        value={description}
        maxLength={2000}
        rows={2}
        dir="auto"
        disabled={busy}
        error={errors.description}
        onChange={(event) => setDescription(event.target.value)}
      />

      {isFileType(type) && (
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-ink-primary">{t.file}</span>
          <p className="text-xs text-ink-muted">{t.fileHint[type]}</p>
          {upload?.key ? (
            <p className="text-sm text-ink-secondary break-all">
              {t.newFile} <span dir="auto">{upload.name}</span>
            </p>
          ) : lesson?.fileKey ? (
            <p className="text-sm text-ink-secondary break-all">
              {t.currentFile} <span dir="ltr">{fileNameOfKey(lesson.fileKey)}</span>
            </p>
          ) : (
            !uploading && <p className="text-sm text-ink-muted">{t.noFile}</p>
          )}

          {uploading ? (
            <div className="flex flex-col gap-2" aria-live="polite">
              <div className="flex items-center justify-between gap-2 text-xs text-ink-secondary">
                <span dir="auto" className="truncate">
                  {t.uploading} · {upload.name}
                </span>
                <span className="tabular-nums">{progressLabel}</span>
              </div>
              <div
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={upload.progress}
                aria-label={t.uploading}
                className="h-2 w-full overflow-hidden rounded-full bg-surface-secondary"
              >
                <div
                  className="h-full bg-brand-azure transition-[width]"
                  style={{ width: `${upload.progress}%` }}
                />
              </div>
              <div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  leftIcon={<XIcon className="h-4 w-4" />}
                  onClick={cancelUpload}
                >
                  {t.cancelUpload}
                </Button>
              </div>
            </div>
          ) : (
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept={Object.keys(UPLOAD_RULES[UPLOAD_PURPOSE[type]].contentTypes).join(',')}
                className="sr-only"
                tabIndex={-1}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = '';
                  if (file) void startUpload(file, type);
                }}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busy}
                leftIcon={<UploadSimpleIcon className="h-4 w-4" />}
                onClick={() => fileInputRef.current?.click()}
              >
                {upload?.key || lesson?.fileKey ? t.replaceFile : t.chooseFile}
              </Button>
            </div>
          )}
          {errors.file && <Alert variant="danger">{errors.file}</Alert>}
          {uploadNotice && <p className="text-xs text-ink-muted">{uploadNotice}</p>}
        </div>
      )}

      {type === 'video' && (
        <Input
          label={t.duration}
          type="number"
          inputMode="decimal"
          min={0}
          step={0.1}
          value={durationMin}
          helperText={t.durationHint}
          disabled={busy}
          error={errors.duration}
          onChange={(event) => setDurationMin(event.target.value)}
        />
      )}

      {type === 'article' && (
        <Textarea
          label={t.article}
          value={articleBody}
          rows={10}
          dir="auto"
          required
          disabled={busy}
          error={errors.content}
          onChange={(event) => setArticleBody(event.target.value)}
        />
      )}

      {type === 'link' && (
        <Input
          label={t.url}
          type="url"
          inputMode="url"
          dir="ltr"
          value={externalUrl}
          placeholder="https://"
          required
          disabled={busy}
          helperText={t.urlHint}
          error={errors.content}
          onChange={(event) => setExternalUrl(event.target.value)}
        />
      )}

      {type === 'qcm' && (
        <div className="flex flex-col items-start gap-2 text-sm text-ink-secondary">
          <p>{t.qcmHint}</p>
          {lesson && (
            <Link
              href={qcmBuilderHref(courseId, lesson.id)}
              className="font-semibold text-brand-azure hover:underline"
            >
              {t.editQuestions}
            </Link>
          )}
        </div>
      )}

      {formError && <Alert variant="danger">{formError}</Alert>}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="ghost" onClick={onClose} disabled={busy}>
          {t.cancel}
        </Button>
        <Button type="submit" variant="primary" isLoading={busy} disabled={uploading}>
          {t.save}
        </Button>
      </div>
    </form>
  );
}
