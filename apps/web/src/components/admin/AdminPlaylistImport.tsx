'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowSquareOutIcon, CheckCircleIcon, UploadSimpleIcon } from '@phosphor-icons/react';
import {
  importPlaylistBodySchema,
  MAX_ACADEMIC_YEAR,
  MIN_ACADEMIC_YEAR,
  type FieldList,
  type ImportPlaylistBody,
  type ImportPlaylistResult,
} from '@mhq/contracts';
import { Alert, Button, Card, Input, Select } from '@/components/ui';
import { Link } from '@/i18n/navigation';
import { queryKeys } from '@/lib/query-keys';
import { apiRequest } from '@/services/apiClient';
import { errorStatus, type AdminLocale } from './adminReviewShared';

const STRINGS = {
  fr: {
    title: 'Importer une playlist YouTube',
    intro:
      'Le cours est créé gratuit et publié directement, avec une leçon par vidéo publique de la playlist.',
    url: 'Lien de la playlist',
    urlHelp: 'Un lien youtube.com contenant « list= », ou l’identifiant de la playlist.',
    field: 'Filière',
    fieldPlaceholder: 'Choisir une filière',
    fieldsError: 'Impossible de charger les filières.',
    year: 'Année d’études (facultatif)',
    anyYear: 'Toutes les années',
    yearOption: 'année',
    submit: 'Importer',
    pending: 'Import en cours… Cela peut prendre une minute pour une longue playlist.',
    urlRequired: 'Saisissez le lien de la playlist.',
    fieldRequired: 'Choisissez une filière.',
    invalidUrl: 'Ce lien ne contient pas de playlist YouTube.',
    alreadyImported: 'Cette playlist a déjà été importée.',
    nothingImportable: 'Playlist introuvable, ou aucune vidéo publique à importer.',
    youtubeFailure: 'YouTube n’a pas répondu correctement. Réessayez dans quelques minutes.',
    genericError: 'L’import a échoué.',
    successTitle: 'Playlist importée',
    lessonsImported: 'leçons importées',
    skipped: 'vidéos ignorées (privées ou supprimées)',
    openCourse: 'Voir le cours',
    reviewCourse: 'Ouvrir dans la revue des cours',
    importAnother: 'Importer une autre playlist',
  },
  ar: {
    title: 'استيراد قائمة تشغيل YouTube',
    intro: 'تُنشأ الدورة مجانية وتُنشر مباشرة، بدرس لكل فيديو عام في قائمة التشغيل.',
    url: 'رابط قائمة التشغيل',
    urlHelp: 'رابط youtube.com يحتوي على «list=»، أو معرّف قائمة التشغيل.',
    field: 'الشعبة',
    fieldPlaceholder: 'اختر شعبة',
    fieldsError: 'تعذّر تحميل الشعب.',
    year: 'السنة الدراسية (اختياري)',
    anyYear: 'كل السنوات',
    yearOption: 'السنة',
    submit: 'استيراد',
    pending: 'جارٍ الاستيراد… قد يستغرق ذلك دقيقة لقائمة طويلة.',
    urlRequired: 'أدخل رابط قائمة التشغيل.',
    fieldRequired: 'اختر شعبة.',
    invalidUrl: 'هذا الرابط لا يحتوي على قائمة تشغيل YouTube.',
    alreadyImported: 'تم استيراد قائمة التشغيل هذه من قبل.',
    nothingImportable: 'قائمة التشغيل غير موجودة، أو لا تحتوي على فيديو عام للاستيراد.',
    youtubeFailure: 'لم يستجب YouTube بشكل صحيح. أعد المحاولة بعد دقائق.',
    genericError: 'فشل الاستيراد.',
    successTitle: 'تم استيراد قائمة التشغيل',
    lessonsImported: 'درساً مستورداً',
    skipped: 'فيديو متجاهَل (خاص أو محذوف)',
    openCourse: 'عرض الدورة',
    reviewCourse: 'فتح في مراجعة الدورات',
    importAnother: 'استيراد قائمة أخرى',
  },
} as const satisfies Record<AdminLocale, Record<string, string>>;

type Strings = (typeof STRINGS)[AdminLocale];

/** D-19: 409 already imported, 400 bad URL/field, 404 nothing importable, 5xx YouTube failure. */
function importErrorMessage(error: unknown, t: Strings): string {
  switch (errorStatus(error)) {
    case 409:
      return t.alreadyImported;
    case 400:
      return t.invalidUrl;
    case 404:
      return t.nothingImportable;
    case 500:
    case 502:
    case 503:
    case 504:
      return t.youtubeFailure;
    default:
      return error instanceof Error && error.message ? error.message : t.genericError;
  }
}

const YEARS = Array.from(
  { length: MAX_ACADEMIC_YEAR - MIN_ACADEMIC_YEAR + 1 },
  (_, index) => MIN_ACADEMIC_YEAR + index,
);

/** /admin/import: POST /admin/courses/import-playlist (review_courses, spec §6 Admin, §7). */
export function AdminPlaylistImport({ locale }: { locale: AdminLocale }) {
  const t = STRINGS[locale];
  const queryClient = useQueryClient();
  const [playlistUrl, setPlaylistUrl] = useState('');
  const [fieldId, setFieldId] = useState('');
  const [year, setYear] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ playlistUrl?: string; fieldId?: string }>({});

  const fieldsQuery = useQuery({
    queryKey: queryKeys.fields,
    queryFn: () => apiRequest<FieldList>('/fields'),
    staleTime: 5 * 60_000,
  });

  const importMutation = useMutation({
    mutationFn: (body: ImportPlaylistBody) =>
      apiRequest<ImportPlaylistResult>('/admin/courses/import-playlist', {
        method: 'POST',
        body,
      }),
    onSuccess: async () => {
      setPlaylistUrl('');
      // The import is published straight away: refresh the course queue lists.
      await queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] });
    },
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (importMutation.isPending) return;
    const parsed = importPlaylistBodySchema.safeParse({
      playlistUrl,
      fieldId,
      academicYear: year ? Number(year) : undefined,
    });
    if (!parsed.success) {
      const failed = new Set(parsed.error.issues.map((issue) => issue.path[0]));
      setFieldErrors({
        playlistUrl: failed.has('playlistUrl') ? t.urlRequired : undefined,
        fieldId: failed.has('fieldId') ? t.fieldRequired : undefined,
      });
      return;
    }
    setFieldErrors({});
    importMutation.mutate(parsed.data);
  };

  const result = importMutation.data;
  const fieldOptions = (fieldsQuery.data ?? []).map((field) => ({
    value: field.id,
    label: locale === 'ar' ? field.nameAr : field.nameFr,
  }));

  return (
    <div className="flex flex-col gap-[var(--space-4)] max-w-3xl min-w-0">
      {result && (
        <Card variant="default" padding="lg" className="min-w-0">
          <div className="flex items-start gap-3">
            <CheckCircleIcon
              className="h-6 w-6 shrink-0 text-[var(--color-semantic-success-text)]"
              weight="fill"
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-bold text-ink-primary">{t.successTitle}</h2>
              <p className="mt-1 font-semibold text-ink-primary break-words">{result.title}</p>
              <p className="mt-2 text-sm text-ink-secondary tabular-nums">
                {result.lessonCount} {t.lessonsImported} · {result.skipped} {t.skipped}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  to={`/courses/${result.slug}`}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-sm)] border border-line-default px-3 text-sm font-semibold text-brand-azure hover:bg-surface-secondary"
                >
                  <ArrowSquareOutIcon className="h-4 w-4" aria-hidden="true" />
                  {t.openCourse}
                </Link>
                <Link
                  to={`/admin/courses/${result.courseId}`}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-sm)] border border-line-default px-3 text-sm font-semibold text-brand-azure hover:bg-surface-secondary"
                >
                  {t.reviewCourse}
                </Link>
              </div>
            </div>
          </div>
        </Card>
      )}

      <Card variant="default" padding="lg" className="min-w-0">
        <div className="mb-4 flex items-start gap-3">
          <UploadSimpleIcon className="h-6 w-6 shrink-0 text-red-600" weight="bold" aria-hidden="true" />
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-ink-primary">
              {result ? t.importAnother : t.title}
            </h2>
            <p className="text-sm text-ink-secondary">{t.intro}</p>
          </div>
        </div>

        <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
          <Input
            label={t.url}
            value={playlistUrl}
            onChange={(event) => setPlaylistUrl(event.target.value)}
            placeholder="https://www.youtube.com/playlist?list=…"
            helperText={t.urlHelp}
            error={fieldErrors.playlistUrl}
            dir="ltr"
            inputMode="url"
            autoComplete="off"
            required
            disabled={importMutation.isPending}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label={t.field}
              value={fieldId}
              onChange={(event) => setFieldId(event.target.value)}
              placeholder={t.fieldPlaceholder}
              options={fieldOptions}
              error={fieldErrors.fieldId ?? (fieldsQuery.isError ? t.fieldsError : undefined)}
              required
              disabled={importMutation.isPending || fieldsQuery.isLoading}
            />
            <Select
              label={t.year}
              value={year}
              onChange={(event) => setYear(event.target.value)}
              options={[
                { value: '', label: t.anyYear },
                ...YEARS.map((value) => ({
                  value: String(value),
                  label: `${t.yearOption} ${value}`,
                })),
              ]}
              disabled={importMutation.isPending}
            />
          </div>

          {importMutation.isError && (
            <Alert variant="danger">{importErrorMessage(importMutation.error, t)}</Alert>
          )}
          {importMutation.isPending && (
            <p role="status" className="text-sm text-ink-secondary">
              {t.pending}
            </p>
          )}

          <div>
            <Button
              type="submit"
              isLoading={importMutation.isPending}
              leftIcon={<UploadSimpleIcon className="h-4 w-4" weight="bold" />}
            >
              {t.submit}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
