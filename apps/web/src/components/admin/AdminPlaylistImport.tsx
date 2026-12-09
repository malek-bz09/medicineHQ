'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowSquareOutIcon, CheckCircleIcon, UploadSimpleIcon } from '@phosphor-icons/react';
import {
  importPlaylistBodySchema,
  MAX_ACADEMIC_YEAR,
  MIN_ACADEMIC_YEAR,
  type ChannelPlaylists,
  type FieldList,
  type ImportPlaylistBody,
  type ImportPlaylistResult,
} from '@mhq/contracts';
import { Alert, Button, Card, Select } from '@/components/ui';
import { Link } from '@/i18n/navigation';
import { queryKeys } from '@/lib/query-keys';
import { apiRequest } from '@/services/apiClient';
import { errorStatus, type AdminLocale } from './adminReviewShared';

const STRINGS = {
  fr: {
    title: 'Importer une playlist YouTube',
    intro:
      'Le cours est créé gratuit et publié directement, avec une leçon par vidéo publique de la playlist.',
    playlist: 'Playlist de la chaîne Medecine - HQ Algeria',
    playlistsLoading: 'Chargement des playlists de la chaîne…',
    playlistsError: 'Impossible de charger les playlists de la chaîne.',
    playlistsEmpty: 'Aucune playlist publique sur la chaîne.',
    retry: 'Réessayer',
    videos: 'vidéos',
    imported: 'Déjà importée',
    field: 'Filière',
    fieldPlaceholder: 'Choisir une filière',
    fieldsError: 'Impossible de charger les filières.',
    year: 'Année d’études (facultatif)',
    anyYear: 'Toutes les années',
    yearOption: 'année',
    submit: 'Importer',
    pending: 'Import en cours… Cela peut prendre une minute pour une longue playlist.',
    urlRequired: 'Choisissez une playlist.',
    fieldRequired: 'Choisissez une filière.',
    invalidUrl: 'Cette playlist n’appartient pas à la chaîne Medecine - HQ Algeria.',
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
    playlist: 'قائمة تشغيل من قناة Medecine - HQ Algeria',
    playlistsLoading: 'جارٍ تحميل قوائم تشغيل القناة…',
    playlistsError: 'تعذّر تحميل قوائم تشغيل القناة.',
    playlistsEmpty: 'لا توجد قوائم تشغيل عامة في القناة.',
    retry: 'إعادة المحاولة',
    videos: 'فيديو',
    imported: 'مستوردة سابقاً',
    field: 'الشعبة',
    fieldPlaceholder: 'اختر شعبة',
    fieldsError: 'تعذّر تحميل الشعب.',
    year: 'السنة الدراسية (اختياري)',
    anyYear: 'كل السنوات',
    yearOption: 'السنة',
    submit: 'استيراد',
    pending: 'جارٍ الاستيراد… قد يستغرق ذلك دقيقة لقائمة طويلة.',
    urlRequired: 'اختر قائمة تشغيل.',
    fieldRequired: 'اختر شعبة.',
    invalidUrl: 'قائمة التشغيل هذه لا تنتمي إلى قناة Medecine - HQ Algeria.',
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

/**
 * /admin/import: pick one of the Medecine HQ channel's playlists
 * (GET /admin/youtube/playlists), then POST /admin/courses/import-playlist
 * with its id (review_courses, spec §6 Admin, §7; owner 2026-12-09).
 */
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

  const playlistsQuery = useQuery({
    queryKey: queryKeys.admin.channelPlaylists,
    queryFn: () => apiRequest<ChannelPlaylists>('/admin/youtube/playlists'),
    staleTime: 60_000,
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
      await queryClient.invalidateQueries({ queryKey: queryKeys.admin.channelPlaylists });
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
          <fieldset className="flex min-w-0 flex-col gap-2">
            <legend className="mb-2 text-sm font-semibold text-ink-primary">{t.playlist}</legend>
            {playlistsQuery.isLoading && (
              <p role="status" className="text-sm text-ink-secondary">
                {t.playlistsLoading}
              </p>
            )}
            {playlistsQuery.isError && (
              <Alert
                variant="danger"
                action={
                  <Button variant="outline" size="sm" onClick={() => void playlistsQuery.refetch()}>
                    {t.retry}
                  </Button>
                }
              >
                {t.playlistsError}
              </Alert>
            )}
            {playlistsQuery.data?.items.length === 0 && (
              <p className="text-sm text-ink-secondary">{t.playlistsEmpty}</p>
            )}
            {playlistsQuery.data && playlistsQuery.data.items.length > 0 && (
              <ul className="flex max-h-[420px] flex-col gap-1.5 overflow-y-auto pe-1">
                {playlistsQuery.data.items.map((playlist) => {
                  const imported = playlist.importedCourseId !== null;
                  const selected = playlistUrl === playlist.id;
                  return (
                    <li key={playlist.id}>
                      <label
                        className={`flex min-h-11 items-center gap-3 rounded-[var(--radius-sm)] border px-3 py-2 text-sm ${
                          imported
                            ? 'cursor-not-allowed border-line-subtle bg-surface-secondary text-ink-muted'
                            : selected
                              ? 'cursor-pointer border-brand-azure bg-surface-secondary'
                              : 'cursor-pointer border-line-default hover:bg-surface-secondary'
                        }`}
                      >
                        <input
                          type="radio"
                          name="playlist"
                          value={playlist.id}
                          checked={selected}
                          disabled={imported || importMutation.isPending}
                          onChange={() => setPlaylistUrl(playlist.id)}
                          className="h-4 w-4 shrink-0 accent-[var(--color-brand-azure)]"
                        />
                        <span className="min-w-0 flex-1 break-words font-medium" dir="auto">
                          {playlist.title}
                        </span>
                        <span className="shrink-0 text-xs tabular-nums text-ink-muted">
                          {playlist.videoCount} {t.videos}
                        </span>
                        {imported && playlist.importedCourseId && (
                          <Link
                            to={`/admin/courses/${playlist.importedCourseId}`}
                            className="shrink-0 text-xs font-semibold text-brand-azure hover:underline"
                          >
                            {t.imported}
                          </Link>
                        )}
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
            {fieldErrors.playlistUrl && (
              <p className="text-sm text-[var(--color-semantic-danger-text)]">{fieldErrors.playlistUrl}</p>
            )}
          </fieldset>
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
