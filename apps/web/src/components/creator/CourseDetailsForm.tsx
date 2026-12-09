'use client';

import React, { useRef, useState } from 'react';
import Image from 'next/image';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ImageIcon, TrashIcon, UploadSimpleIcon } from '@phosphor-icons/react';
import {
  createTeacherCourseSchema,
  MAX_ACADEMIC_YEAR,
  MIN_ACADEMIC_YEAR,
  UPLOAD_RULES,
  updateTeacherCourseSchema,
  type CourseCategory,
  type CreateTeacherCourseInput,
  type FieldList,
  type TeacherCourseDetail,
} from '@mhq/contracts';
import { resolveAssetUrl } from '@/assets/media';
import { Alert, Button, Card, Input, Select, Textarea } from '@/components/ui';
import { api } from '@/lib/api';
import {
  checkUploadFile,
  createTeacherCourse,
  updateTeacherCourse,
  uploadCourseFile,
} from '@/lib/api/creator';
import { queryKeys } from '@/lib/query-keys';
import { builderErrorMessage, isAbortError, useCreatorLocale } from './courseBuilderShared';

const STRINGS = {
  fr: {
    detailsTitle: 'Informations du cours',
    title: 'Titre',
    description: 'Description',
    field: 'Domaine',
    fieldPlaceholder: 'Choisissez un domaine',
    fieldsError: 'Impossible de charger les domaines.',
    category: 'Catégorie',
    theoretical: 'Théorique',
    practical: 'Pratique',
    categoryHint: 'Un cours pratique est réservé à une année d’études et il est toujours payant.',
    year: 'Année minimale',
    yearPlaceholder: 'Choisissez une année',
    yearOption: (year: number) => `${year}e année et plus`,
    price: 'Prix (DZD)',
    priceHint:
      '0 = gratuit. Le paiement se fait hors plateforme ; un administrateur ouvre l’accès.',
    objectives: 'Objectifs (un par ligne, facultatif)',
    cover: 'Image de couverture',
    coverHint: 'JPEG, PNG ou WebP · 2 Mo maximum.',
    coverAfterCreate: 'Vous pourrez ajouter une couverture après la création du cours.',
    coverChoose: 'Choisir une image',
    coverReplace: 'Remplacer',
    coverRemove: 'Retirer',
    coverAlt: 'Couverture du cours',
    coverNoPreview: 'Aperçu indisponible (NEXT_PUBLIC_ASSET_BASE_URL non configurée).',
    coverType: 'Choisissez une image JPEG, PNG ou WebP.',
    coverSize: 'L’image doit peser 2 Mo maximum.',
    coverSaved: 'Couverture enregistrée.',
    uploading: 'Envoi…',
    create: 'Créer le cours',
    save: 'Enregistrer les informations',
    saved: 'Informations enregistrées.',
    errTitle: 'Saisissez un titre (200 caractères maximum).',
    errDescription: 'Saisissez une description (5000 caractères maximum).',
    errField: 'Choisissez un domaine.',
    errYear: 'Un cours pratique doit préciser son année.',
    errPrice: 'Un cours pratique doit être payant (prix supérieur à 0).',
    errPriceFormat: 'Saisissez un prix entier positif ou 0.',
    errObjectives: '20 objectifs maximum, 500 caractères chacun.',
    readOnly: 'Lecture seule pendant la revue.',
  },
  ar: {
    detailsTitle: 'معلومات الدرس',
    title: 'العنوان',
    description: 'الوصف',
    field: 'المجال',
    fieldPlaceholder: 'اختر مجالًا',
    fieldsError: 'تعذّر تحميل المجالات.',
    category: 'الفئة',
    theoretical: 'نظري',
    practical: 'تطبيقي',
    categoryHint: 'الدرس التطبيقي مخصص لسنة دراسية محددة وهو دائمًا مدفوع.',
    year: 'السنة الدنيا',
    yearPlaceholder: 'اختر سنة',
    yearOption: (year: number) => `السنة ${year} فما فوق`,
    price: 'السعر (دج)',
    priceHint: '0 = مجاني. يتم الدفع خارج المنصة ويفتح المشرف الوصول.',
    objectives: 'الأهداف (هدف في كل سطر، اختياري)',
    cover: 'صورة الغلاف',
    coverHint: 'JPEG أو PNG أو WebP · 2 ميغابايت كحد أقصى.',
    coverAfterCreate: 'يمكنك إضافة صورة غلاف بعد إنشاء الدرس.',
    coverChoose: 'اختر صورة',
    coverReplace: 'استبدال',
    coverRemove: 'إزالة',
    coverAlt: 'غلاف الدرس',
    coverNoPreview: 'المعاينة غير متاحة (NEXT_PUBLIC_ASSET_BASE_URL غير مضبوط).',
    coverType: 'اختر صورة JPEG أو PNG أو WebP.',
    coverSize: 'يجب ألا يتجاوز حجم الصورة 2 ميغابايت.',
    coverSaved: 'تم حفظ الغلاف.',
    uploading: 'جارٍ الرفع…',
    create: 'إنشاء الدرس',
    save: 'حفظ المعلومات',
    saved: 'تم حفظ المعلومات.',
    errTitle: 'أدخل عنوانًا (200 حرف كحد أقصى).',
    errDescription: 'أدخل وصفًا (5000 حرف كحد أقصى).',
    errField: 'اختر مجالًا.',
    errYear: 'يجب أن يحدد الدرس التطبيقي سنته.',
    errPrice: 'يجب أن يكون الدرس التطبيقي مدفوعًا (سعر أكبر من 0).',
    errPriceFormat: 'أدخل سعرًا صحيحًا موجبًا أو 0.',
    errObjectives: '20 هدفًا كحد أقصى، 500 حرف لكل هدف.',
    readOnly: 'للقراءة فقط أثناء المراجعة.',
  },
} as const;

type FormErrors = Partial<
  Record<'title' | 'description' | 'fieldId' | 'academicYear' | 'priceDzd' | 'objectives', string>
>;

type FormState = {
  title: string;
  description: string;
  fieldId: string;
  category: CourseCategory;
  academicYear: string;
  priceDzd: string;
  objectives: string;
};

function initialState(course?: TeacherCourseDetail): FormState {
  return {
    title: course?.title ?? '',
    description: course?.description ?? '',
    fieldId: course?.fieldId ?? '',
    category: course?.category ?? 'theoretical',
    academicYear: course?.academicYear ? String(course.academicYear) : '',
    priceDzd: String(course?.priceDzd ?? 0),
    objectives: (course?.objectives ?? []).join('\n'),
  };
}

const YEARS = Array.from(
  { length: MAX_ACADEMIC_YEAR - MIN_ACADEMIC_YEAR + 1 },
  (_, index) => MIN_ACADEMIC_YEAR + index,
);

const COVER_ACCEPT = Object.keys(UPLOAD_RULES.cover.contentTypes).join(',');

export interface CourseDetailsFormProps {
  /** The course to edit; omitted on `/teach/courses/new`. */
  course?: TeacherCourseDetail;
  /** Fields are read-only (course pending review). */
  readOnly?: boolean;
  onCreated?: (course: TeacherCourseDetail) => void;
}

/**
 * Course details (spec §6 Teacher): title, description, field, category with
 * the year rule, price in DZD, objectives and, once the course exists, the
 * cover. Validated with the contracts schemas before sending.
 */
export function CourseDetailsForm({ course, readOnly = false, onCreated }: CourseDetailsFormProps) {
  const locale = useCreatorLocale();
  const t = STRINGS[locale];
  const queryClient = useQueryClient();
  const [form, setForm] = useState<FormState>(() => initialState(course));
  const [errors, setErrors] = useState<FormErrors>({});
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'danger'; text: string } | null>(
    null,
  );

  const fieldsQuery = useQuery({
    queryKey: queryKeys.fields,
    queryFn: () => api<FieldList>('/fields'),
    staleTime: 5 * 60_000,
  });

  const storeCourse = (detail: TeacherCourseDetail) => {
    queryClient.setQueryData(queryKeys.teacherCourse(detail.id), detail);
    void queryClient.invalidateQueries({ queryKey: queryKeys.teacherCourses, exact: true });
  };

  const save = useMutation({
    mutationFn: (body: CreateTeacherCourseInput) =>
      course ? updateTeacherCourse(course.id, body) : createTeacherCourse(body),
    onSuccess: (detail) => {
      storeCourse(detail);
      setForm(initialState(detail));
      if (course) setFeedback({ kind: 'success', text: t.saved });
      else onCreated?.(detail);
    },
    onError: (error) => setFeedback({ kind: 'danger', text: builderErrorMessage(error, locale) }),
  });

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setFeedback(null);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (readOnly) return;
    const price = form.priceDzd.trim() === '' ? NaN : Number(form.priceDzd);
    const nextErrors: FormErrors = {};
    if (!Number.isInteger(price) || price < 0) nextErrors.priceDzd = t.errPriceFormat;

    const body: CreateTeacherCourseInput = {
      title: form.title,
      description: form.description,
      fieldId: form.fieldId,
      format: course?.format ?? 'mixed',
      category: form.category,
      academicYear:
        form.category === 'practical' && form.academicYear ? Number(form.academicYear) : null,
      priceDzd: Number.isInteger(price) && price >= 0 ? price : 0,
      objectives: form.objectives
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
    };

    // Same refine as the API (contracts): practical ⇒ year and price > 0.
    const parsed = course
      ? updateTeacherCourseSchema.safeParse(body)
      : createTeacherCourseSchema.safeParse(body);
    const ruleCheck = createTeacherCourseSchema.safeParse(body);
    for (const issue of [
      ...(parsed.success ? [] : parsed.error.issues),
      ...(ruleCheck.success ? [] : ruleCheck.error.issues),
    ]) {
      const key = issue.path[0];
      if (key === 'title') nextErrors.title = t.errTitle;
      else if (key === 'description') nextErrors.description = t.errDescription;
      else if (key === 'fieldId') nextErrors.fieldId = t.errField;
      else if (key === 'academicYear') nextErrors.academicYear = t.errYear;
      else if (key === 'priceDzd') nextErrors.priceDzd ??= t.errPrice;
      else if (key === 'objectives') nextErrors.objectives = t.errObjectives;
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    save.mutate(body);
  };

  const fieldOptions = (fieldsQuery.data ?? []).map((field) => ({
    value: field.id,
    label: locale === 'ar' ? field.nameAr : field.nameFr,
  }));

  return (
    <Card variant="default" padding="lg" className="flex flex-col gap-[var(--space-4)]">
      <h2 className="text-lg font-bold text-ink-primary">{t.detailsTitle}</h2>
      {readOnly && <p className="text-sm text-ink-muted">{t.readOnly}</p>}

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-[var(--space-4)]">
        <fieldset
          disabled={readOnly || save.isPending}
          className="flex flex-col gap-[var(--space-4)]"
        >
          <Input
            label={t.title}
            value={form.title}
            maxLength={200}
            dir="auto"
            required
            error={errors.title}
            onChange={(event) => set('title', event.target.value)}
          />
          <Textarea
            label={t.description}
            value={form.description}
            maxLength={5000}
            rows={4}
            dir="auto"
            required
            error={errors.description}
            onChange={(event) => set('description', event.target.value)}
          />
          <Select
            label={t.field}
            value={form.fieldId}
            placeholder={t.fieldPlaceholder}
            options={fieldOptions}
            required
            error={errors.fieldId ?? (fieldsQuery.isError ? t.fieldsError : undefined)}
            onChange={(event) => set('fieldId', event.target.value)}
          />

          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-ink-primary">{t.category}</span>
            <div role="radiogroup" aria-label={t.category} className="flex flex-wrap gap-2">
              {(['theoretical', 'practical'] as const).map((category) => (
                <Button
                  key={category}
                  type="button"
                  size="sm"
                  role="radio"
                  aria-checked={form.category === category}
                  variant={form.category === category ? 'primary' : 'outline'}
                  onClick={() => set('category', category)}
                >
                  {category === 'practical' ? t.practical : t.theoretical}
                </Button>
              ))}
            </div>
            <p className="text-xs text-ink-muted">{t.categoryHint}</p>
          </div>

          <div className="grid grid-cols-1 gap-[var(--space-4)] sm:grid-cols-2">
            {form.category === 'practical' && (
              <Select
                label={t.year}
                value={form.academicYear}
                placeholder={t.yearPlaceholder}
                options={YEARS.map((year) => ({ value: String(year), label: t.yearOption(year) }))}
                required
                error={errors.academicYear}
                onChange={(event) => set('academicYear', event.target.value)}
              />
            )}
            <Input
              label={t.price}
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              value={form.priceDzd}
              required={form.category === 'practical'}
              helperText={t.priceHint}
              error={errors.priceDzd}
              onChange={(event) => set('priceDzd', event.target.value)}
            />
          </div>

          <Textarea
            label={t.objectives}
            value={form.objectives}
            rows={3}
            dir="auto"
            error={errors.objectives}
            onChange={(event) => set('objectives', event.target.value)}
          />
        </fieldset>

        {feedback && <Alert variant={feedback.kind}>{feedback.text}</Alert>}

        {!readOnly && (
          <div className="flex justify-end">
            <Button type="submit" variant="primary" isLoading={save.isPending}>
              {course ? t.save : t.create}
            </Button>
          </div>
        )}
      </form>

      <div className="border-t border-line-subtle pt-[var(--space-4)]">
        {course ? (
          <CoverEditor course={course} readOnly={readOnly} onSaved={storeCourse} />
        ) : (
          <p className="text-sm text-ink-muted">{t.coverAfterCreate}</p>
        )}
      </div>
    </Card>
  );
}

function CoverEditor({
  course,
  readOnly,
  onSaved,
}: {
  course: TeacherCourseDetail;
  readOnly: boolean;
  onSaved: (course: TeacherCourseDetail) => void;
}) {
  const locale = useCreatorLocale();
  const t = STRINGS[locale];
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'danger'; text: string } | null>(
    null,
  );

  const saveCover = useMutation({
    mutationFn: async (file: File | null) => {
      if (!file) return updateTeacherCourse(course.id, { coverKey: null });
      setProgress(0);
      const key = await uploadCourseFile(file, course.id, 'cover', { onProgress: setProgress });
      return updateTeacherCourse(course.id, { coverKey: key });
    },
    onSuccess: (detail) => {
      onSaved(detail);
      setFeedback({ kind: 'success', text: t.coverSaved });
    },
    onError: (error) => {
      if (!isAbortError(error)) {
        setFeedback({ kind: 'danger', text: builderErrorMessage(error, locale) });
      }
    },
    onSettled: () => setProgress(null),
  });

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    const check = checkUploadFile(file, 'cover');
    if (check) {
      setFeedback({ kind: 'danger', text: check === 'type' ? t.coverType : t.coverSize });
      return;
    }
    setFeedback(null);
    saveCover.mutate(file);
  };

  const coverUrl = course.coverKey ? resolveAssetUrl(course.coverKey) : undefined;
  const busy = saveCover.isPending || readOnly;

  return (
    <div className="flex flex-col gap-3">
      <div>
        <p className="text-sm font-medium text-ink-primary">{t.cover}</p>
        <p className="text-xs text-ink-muted">{t.coverHint}</p>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex aspect-video w-full max-w-[240px] items-center justify-center overflow-hidden rounded-[var(--radius-md)] border border-line-subtle bg-surface-secondary">
          {coverUrl ? (
            <Image src={coverUrl} alt={t.coverAlt} fill unoptimized className="object-cover" />
          ) : (
            <ImageIcon className="h-8 w-8 text-ink-muted" aria-hidden="true" />
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            ref={inputRef}
            type="file"
            accept={COVER_ACCEPT}
            className="sr-only"
            tabIndex={-1}
            onChange={(event) => {
              handleFile(event.target.files?.[0]);
              event.target.value = '';
            }}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            isLoading={saveCover.isPending && progress !== null}
            leftIcon={<UploadSimpleIcon className="h-4 w-4" />}
            onClick={() => inputRef.current?.click()}
          >
            {progress !== null
              ? `${t.uploading} ${progress}%`
              : course.coverKey
                ? t.coverReplace
                : t.coverChoose}
          </Button>
          {course.coverKey && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={busy}
              leftIcon={<TrashIcon className="h-4 w-4" />}
              onClick={() => saveCover.mutate(null)}
            >
              {t.coverRemove}
            </Button>
          )}
        </div>
      </div>
      {course.coverKey && !coverUrl && <p className="text-xs text-ink-muted">{t.coverNoPreview}</p>}
      {feedback && <Alert variant={feedback.kind}>{feedback.text}</Alert>}
    </div>
  );
}
