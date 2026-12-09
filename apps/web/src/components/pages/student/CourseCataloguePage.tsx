'use client';

import React, { useEffect, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useLocale } from 'next-intl';
import {
  ArrowCounterClockwiseIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowsClockwiseIcon,
  BookOpenIcon,
  MagnifyingGlassIcon,
} from '@phosphor-icons/react';
import {
  MAX_ACADEMIC_YEAR,
  MIN_ACADEMIC_YEAR,
  courseFormatSchema,
  type CourseCategory,
  type CourseFormat,
  type CourseListQuery,
} from '@mhq/contracts';
import { CatalogCourseCard } from '@/components/catalog/CatalogCourseCard';
import { StudentShell } from '@/components/layout';
import { useMe } from '@/components/layout/StatusBanner';
import { Alert, Button, Card, Input, Select, Tabs } from '@/components/ui';
import { useNavigate, useParams, usePathname, useRouter } from '@/i18n/navigation';
import { CATALOGUE_PAGE_SIZE, getFields, listCatalogueCourses } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { CourseDetailPage } from './CourseDetailPage';

const STRINGS = {
  fr: {
    title: 'Catalogue des cours',
    subtitle: 'Cours publiés par nos enseignants, filtrables selon votre programme.',
    listLabel: 'les cours',
    theoretical: 'Théoriques',
    practical: 'Pratiques',
    search: 'Rechercher un cours',
    searchPlaceholder: 'Titre ou description…',
    field: 'Spécialité',
    allFields: 'Toutes les spécialités',
    format: 'Format',
    allFormats: 'Tous les formats',
    formats: {
      video: 'Vidéo',
      slides: 'Diaporama',
      article: 'Article',
      qcm: 'QCM',
      mixed: 'Mixte',
    } satisfies Record<CourseFormat, string>,
    year: 'Année requise',
    allYears: 'Toutes les années',
    yearOption: (year: number) => `Année ${year}`,
    price: 'Tarif',
    allPrices: 'Gratuit et payant',
    free: 'Gratuit',
    paid: 'Payant',
    reset: 'Réinitialiser les filtres',
    results: (count: number) => (count > 1 ? `${count} cours` : `${count} cours`),
    loadError: 'Chargement du catalogue impossible',
    retry: 'Réessayer',
    emptyTitle: 'Aucun cours ne correspond à vos critères',
    emptyHint: 'Élargissez la recherche ou réinitialisez les filtres.',
    previous: 'Précédente',
    next: 'Suivante',
    page: (page: number, pages: number) => `Page ${page} / ${pages}`,
  },
  ar: {
    title: 'كتالوج الدورات',
    subtitle: 'دورات ينشرها أساتذتنا، قابلة للتصفية حسب برنامجك.',
    listLabel: 'الدورات',
    theoretical: 'نظرية',
    practical: 'تطبيقية',
    search: 'البحث عن دورة',
    searchPlaceholder: 'العنوان أو الوصف…',
    field: 'التخصص',
    allFields: 'كل التخصصات',
    format: 'الشكل',
    allFormats: 'كل الأشكال',
    formats: {
      video: 'فيديو',
      slides: 'عرض تقديمي',
      article: 'مقال',
      qcm: 'اختبار',
      mixed: 'مختلط',
    } satisfies Record<CourseFormat, string>,
    year: 'السنة المطلوبة',
    allYears: 'كل السنوات',
    yearOption: (year: number) => `السنة ${year}`,
    price: 'السعر',
    allPrices: 'مجاني ومدفوع',
    free: 'مجاني',
    paid: 'مدفوع',
    reset: 'إعادة ضبط عوامل التصفية',
    results: (count: number) => `${count} دورة`,
    loadError: 'تعذّر تحميل الكتالوج',
    retry: 'إعادة المحاولة',
    emptyTitle: 'لا توجد دورة تطابق معاييرك',
    emptyHint: 'وسّع البحث أو أعد ضبط عوامل التصفية.',
    previous: 'السابقة',
    next: 'التالية',
    page: (page: number, pages: number) => `الصفحة ${page} / ${pages}`,
  },
} as const;

const SEARCH_DEBOUNCE_MS = 350;
const YEARS = Array.from(
  { length: MAX_ACADEMIC_YEAR - MIN_ACADEMIC_YEAR + 1 },
  (_, index) => MIN_ACADEMIC_YEAR + index
);

/** Catalogue filters as they live in the URL query (#12: filters synced to the URL). */
interface CatalogueParams {
  tab: CourseCategory;
  field: string;
  format: CourseFormat | '';
  year: number | null;
  paid: 'true' | 'false' | '';
  q: string;
  page: number;
}

function readParams(search: URLSearchParams): CatalogueParams {
  const format = courseFormatSchema.safeParse(search.get('format'));
  const year = Number(search.get('year'));
  const paid = search.get('paid');
  const page = Number(search.get('page'));
  return {
    tab: search.get('tab') === 'practical' ? 'practical' : 'theoretical',
    field: search.get('field') ?? '',
    format: format.success ? format.data : '',
    year: Number.isInteger(year) && year >= MIN_ACADEMIC_YEAR && year <= MAX_ACADEMIC_YEAR ? year : null,
    paid: paid === 'true' || paid === 'false' ? paid : '',
    q: search.get('q')?.trim() ?? '',
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

function writeParams(params: CatalogueParams): string {
  const search = new URLSearchParams();
  if (params.tab === 'practical') search.set('tab', 'practical');
  if (params.field) search.set('field', params.field);
  if (params.format) search.set('format', params.format);
  if (params.year !== null && params.tab === 'practical') search.set('year', String(params.year));
  if (params.paid) search.set('paid', params.paid);
  if (params.q) search.set('q', params.q);
  if (params.page > 1) search.set('page', String(params.page));
  const query = search.toString();
  return query ? `?${query}` : '';
}

export interface CourseCataloguePageProps {
  selectedSlug?: string;
}

/**
 * `/courses` (spec §9, #12): Theoretical / Practical tabs, field, format,
 * year and price filters and a search, all kept in the URL, with server-side
 * pagination (`GET /courses`). `/courses/[slug]` shows the same list next to
 * the open course.
 */
export const CourseCataloguePage: React.FC<CourseCataloguePageProps> = ({
  selectedSlug: selectedSlugProp,
}) => {
  const routeParams = useParams<{ slug?: string }>();
  const activeSlug = selectedSlugProp || routeParams.slug;
  const hasSelection = Boolean(activeSlug);
  const locale = useLocale();
  const isAr = locale === 'ar';
  const t = STRINGS[isAr ? 'ar' : 'fr'];
  const navigate = useNavigate();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const params = readParams(new URLSearchParams(searchParams?.toString() ?? ''));
  const { data: me } = useMe();
  const studentYear =
    me?.role === 'student' && me.profile?.kind === 'student' ? me.profile.academicYear : null;

  const [searchDraft, setSearchDraft] = useState(params.q);

  const update = (patch: Partial<CatalogueParams>) => {
    const next = { ...params, page: 1, ...patch };
    router.replace(`${pathname}${writeParams(next)}`, { scroll: false });
  };

  // Debounced search → URL.
  const currentQ = params.q;
  const urlState = writeParams(params);
  useEffect(() => {
    const draft = searchDraft.trim();
    if (draft === currentQ) return;
    const timer = window.setTimeout(() => {
      const next = { ...readParams(new URLSearchParams(urlState)), q: draft, page: 1 };
      router.replace(`${pathname}${writeParams(next)}`, { scroll: false });
    }, SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [searchDraft, currentQ, urlState, pathname, router]);

  const fieldsQuery = useQuery({ queryKey: queryKeys.fields, queryFn: getFields });
  const fields = fieldsQuery.data ?? [];
  const field = fields.find((item) => item.slug === params.field);

  const apiQuery: Partial<CourseListQuery> = {
    category: params.tab,
    fieldId: field?.id,
    format: params.format || undefined,
    academicYear: params.tab === 'practical' ? params.year ?? undefined : undefined,
    paid: params.paid === '' ? undefined : params.paid === 'true',
    q: params.q || undefined,
    page: params.page,
    pageSize: CATALOGUE_PAGE_SIZE,
    sort: 'newest',
  };
  const coursesQuery = useQuery({
    queryKey: queryKeys.courses(apiQuery),
    queryFn: () => listCatalogueCourses(apiQuery),
    // Wait for the field list when a field is in the URL, so its id is known.
    enabled: !params.field || fieldsQuery.isSuccess,
    placeholderData: keepPreviousData,
  });

  const list = coursesQuery.data;
  const courses = list?.items ?? [];
  const pages = list ? Math.max(1, Math.ceil(list.total / list.pageSize)) : 1;
  const hasActiveFilters = Boolean(
    params.field || params.format || params.year !== null || params.paid || params.q
  );
  const resetFilters = () => {
    setSearchDraft('');
    router.replace(`${pathname}${writeParams({ ...readParams(new URLSearchParams()), tab: params.tab })}`, {
      scroll: false,
    });
  };

  const filterBar = (
    <div className="flex flex-col gap-3">
      <Tabs
        items={[
          { id: 'theoretical', label: t.theoretical },
          { id: 'practical', label: t.practical },
        ]}
        activeId={params.tab}
        onChange={(id) =>
          update({ tab: id === 'practical' ? 'practical' : 'theoretical', year: null })
        }
      />
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
        <div className="sm:col-span-2 lg:col-span-1">
          <Input
            type="search"
            aria-label={t.search}
            placeholder={t.searchPlaceholder}
            value={searchDraft}
            onChange={(event) => setSearchDraft(event.target.value)}
            leftIcon={<MagnifyingGlassIcon className="h-4 w-4" />}
          />
        </div>
        <Select
          aria-label={t.field}
          value={params.field}
          onChange={(event) => update({ field: event.target.value })}
          options={[
            { value: '', label: t.allFields },
            ...fields.map((item) => ({ value: item.slug, label: isAr ? item.nameAr : item.nameFr })),
          ]}
        />
        <Select
          aria-label={t.format}
          value={params.format}
          onChange={(event) => {
            const parsed = courseFormatSchema.safeParse(event.target.value);
            update({ format: parsed.success ? parsed.data : '' });
          }}
          options={[
            { value: '', label: t.allFormats },
            ...courseFormatSchema.options.map((value) => ({ value, label: t.formats[value] })),
          ]}
        />
        {params.tab === 'practical' && (
          <Select
            aria-label={t.year}
            value={params.year === null ? '' : String(params.year)}
            onChange={(event) =>
              update({ year: event.target.value ? Number(event.target.value) : null })
            }
            options={[
              { value: '', label: t.allYears },
              ...YEARS.map((year) => ({ value: String(year), label: t.yearOption(year) })),
            ]}
          />
        )}
        <Select
          aria-label={t.price}
          value={params.paid}
          onChange={(event) => {
            const value = event.target.value;
            update({ paid: value === 'true' || value === 'false' ? value : '' });
          }}
          options={[
            { value: '', label: t.allPrices },
            { value: 'false', label: t.free },
            { value: 'true', label: t.paid },
          ]}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
        <span className="tabular-nums" aria-live="polite">
          {list ? t.results(list.total) : null}
        </span>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 font-semibold text-brand-azure hover:underline"
          >
            <ArrowCounterClockwiseIcon className="h-3.5 w-3.5" aria-hidden="true" />
            {t.reset}
          </button>
        )}
      </div>
    </div>
  );

  let content: React.ReactNode;
  if (coursesQuery.isPending || (params.field && fieldsQuery.isPending)) {
    content = (
      <div className="grid grid-cols-1 gap-[var(--space-5)] md:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((idx) => (
          <div
            key={idx}
            className="h-[220px] animate-pulse rounded-[var(--radius-md)] border border-line-subtle bg-surface-primary"
          />
        ))}
      </div>
    );
  } else if (coursesQuery.isError || fieldsQuery.isError) {
    content = (
      <Alert
        variant="danger"
        title={t.loadError}
        action={
          <Button
            variant="outline"
            size="sm"
            leftIcon={<ArrowsClockwiseIcon className="h-4 w-4" />}
            onClick={() => {
              void fieldsQuery.refetch();
              void coursesQuery.refetch();
            }}
          >
            {t.retry}
          </Button>
        }
      >
        {(coursesQuery.error ?? fieldsQuery.error)?.message}
      </Alert>
    );
  } else if (courses.length === 0) {
    content = (
      <Card variant="layered" padding="lg" className="text-center">
        <BookOpenIcon className="mx-auto mb-[var(--space-3)] h-9 w-9 text-brand-azure" />
        <h2 className="text-lg font-bold text-ink-primary">{t.emptyTitle}</h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-ink-muted">{t.emptyHint}</p>
        {hasActiveFilters && (
          <div className="mt-[var(--space-5)]">
            <Button
              variant="primary"
              size="sm"
              leftIcon={<ArrowCounterClockwiseIcon className="h-4 w-4" />}
              onClick={resetFilters}
            >
              {t.reset}
            </Button>
          </div>
        )}
      </Card>
    );
  } else {
    content = (
      <>
        <div
          className={
            hasSelection
              ? 'flex flex-col divide-y divide-line-subtle'
              : 'grid grid-cols-1 gap-[var(--space-5)] md:grid-cols-2 lg:grid-cols-3'
          }
        >
          {courses.map((course) => (
            <CatalogCourseCard
              key={course.id}
              course={course}
              studentYear={studentYear}
              compact={hasSelection}
              isSelected={course.slug === activeSlug}
              search={urlState}
            />
          ))}
        </div>
        {pages > 1 && (
          <nav className="flex items-center justify-between gap-3 pt-[var(--space-2)]">
            <Button
              variant="outline"
              size="sm"
              disabled={params.page <= 1}
              leftIcon={<ArrowLeftIcon className="h-4 w-4 rtl:rotate-180" />}
              onClick={() => update({ page: params.page - 1 })}
            >
              {t.previous}
            </Button>
            <span className="text-xs text-ink-muted tabular-nums">
              {t.page(params.page, pages)}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={params.page >= pages}
              rightIcon={<ArrowRightIcon className="h-4 w-4 rtl:rotate-180" />}
              onClick={() => update({ page: params.page + 1 })}
            >
              {t.next}
            </Button>
          </nav>
        )}
      </>
    );
  }

  return (
    <StudentShell
      fullHeightContent={hasSelection}
      masterListLabel={t.listLabel}
      detailPanel={activeSlug ? <CourseDetailPage embedded courseIdProp={activeSlug} /> : undefined}
      onCloseDetail={() => navigate(`/courses${urlState}`)}
      title={hasSelection ? undefined : t.title}
      subtitle={hasSelection ? undefined : t.subtitle}
      filterBar={filterBar}
    >
      <div
        className={[
          'flex flex-col gap-4',
          hasSelection ? 'md:h-full md:min-h-0 md:flex-1' : '',
        ].join(' ')}
      >
        {content}
      </div>
    </StudentShell>
  );
};

export default CourseCataloguePage;
