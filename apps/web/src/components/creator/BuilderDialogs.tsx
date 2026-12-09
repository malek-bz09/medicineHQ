'use client';

import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  createTeacherModuleSchema,
  updateTeacherModuleSchema,
  type TeacherModule,
} from '@mhq/contracts';
import { Alert, Button, Input, Textarea } from '@/components/ui';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/shadcn/dialog';
import { createTeacherModule, updateTeacherModule } from '@/lib/api/creator';
import { builderErrorMessage, useCreatorLocale } from './courseBuilderShared';

const STRINGS = {
  fr: {
    createTitle: 'Nouveau chapitre',
    editTitle: 'Modifier le chapitre',
    hint: 'Un chapitre regroupe des leçons. La description est facultative.',
    title: 'Titre du chapitre',
    description: 'Description (facultative)',
    errTitle: 'Saisissez un titre (200 caractères maximum).',
    errDescription: '2000 caractères maximum.',
    cancel: 'Annuler',
    save: 'Enregistrer',
  },
  ar: {
    createTitle: 'فصل جديد',
    editTitle: 'تعديل الفصل',
    hint: 'يجمع الفصل عدة دروس. الوصف اختياري.',
    title: 'عنوان الفصل',
    description: 'الوصف (اختياري)',
    errTitle: 'أدخل عنوانًا (200 حرف كحد أقصى).',
    errDescription: '2000 حرف كحد أقصى.',
    cancel: 'إلغاء',
    save: 'حفظ',
  },
} as const;

/** Create or edit a chapter (module): title and optional description. */
export function ModuleEditorDialog({
  open,
  courseId,
  chapter,
  onClose,
  onSaved,
}: {
  open: boolean;
  courseId: string;
  chapter?: TeacherModule;
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = STRINGS[useCreatorLocale()];
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{chapter ? t.editTitle : t.createTitle}</DialogTitle>
          <DialogDescription>{t.hint}</DialogDescription>
        </DialogHeader>
        {open && (
          <ModuleForm courseId={courseId} chapter={chapter} onClose={onClose} onSaved={onSaved} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function ModuleForm({
  courseId,
  chapter,
  onClose,
  onSaved,
}: {
  courseId: string;
  chapter?: TeacherModule;
  onClose: () => void;
  onSaved: () => void;
}) {
  const locale = useCreatorLocale();
  const t = STRINGS[locale];
  const [title, setTitle] = useState(chapter?.title ?? '');
  const [description, setDescription] = useState(chapter?.description ?? '');
  const [errors, setErrors] = useState<{ title?: string; description?: string }>({});

  const save = useMutation({
    mutationFn: (body: { title: string; description: string | null }) =>
      chapter ? updateTeacherModule(chapter.id, body) : createTeacherModule(courseId, body),
    onSuccess: () => onSaved(),
  });

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const body = { title: title.trim(), description: description.trim() || null };
    const parsed = chapter
      ? updateTeacherModuleSchema.safeParse(body)
      : createTeacherModuleSchema.safeParse(body);
    const next: { title?: string; description?: string } = {};
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        if (issue.path[0] === 'description') next.description = t.errDescription;
        else next.title = t.errTitle;
      }
    }
    setErrors(next);
    if (!parsed.success) return;
    save.mutate(body);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-[var(--space-4)]">
      <Input
        label={t.title}
        value={title}
        maxLength={200}
        dir="auto"
        required
        disabled={save.isPending}
        error={errors.title}
        onChange={(event) => setTitle(event.target.value)}
      />
      <Textarea
        label={t.description}
        value={description}
        maxLength={2000}
        rows={3}
        dir="auto"
        disabled={save.isPending}
        error={errors.description}
        onChange={(event) => setDescription(event.target.value)}
      />
      {save.isError && <Alert variant="danger">{builderErrorMessage(save.error, locale)}</Alert>}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="ghost" onClick={onClose} disabled={save.isPending}>
          {t.cancel}
        </Button>
        <Button type="submit" variant="primary" isLoading={save.isPending}>
          {t.save}
        </Button>
      </div>
    </form>
  );
}

/** A yes/no confirmation (delete, submit). */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  danger = false,
  busy = false,
  error,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  danger?: boolean;
  busy?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && !busy && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {error && <Alert variant="danger">{error}</Alert>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="ghost" onClick={onClose} disabled={busy}>
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant={danger ? 'danger' : 'primary'}
            isLoading={busy}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
