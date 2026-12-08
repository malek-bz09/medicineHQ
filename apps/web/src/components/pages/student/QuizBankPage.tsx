'use client';

import React, { useEffect, useState } from 'react';
import type { CourseCategory, QcmBankItem } from '@mhq/contracts';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import {
  ArrowCounterClockwiseIcon,
  ArrowRightIcon,
  ArrowsClockwiseIcon,
  CaretLeftIcon,
  CaretRightIcon,
  ExamIcon,
  LockSimpleIcon,
  MagnifyingGlassIcon,
} from '@phosphor-icons/react';
import { StudentShell } from '@/components/layout';
import { useMe } from '@/components/layout/StatusBanner';
import {
  Alert,
  Badge,
  Button,
  Card,
  FilterBar,
  FilterDropdown,
  FilterResetButton,
  Input,
} from '@/components/ui';
import { useNavigate } from '@/i18n/navigation';
import { getQcmBank, getQcmFields, type QcmBankFilters } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';

const PAGE_SIZE = 20;
const YEARS = [1, 2, 3, 4, 5, 6, 7] as const;
const SEARCH_DELAY_MS = 300;

const STRINGS = {
  fr: {
    title: 'Banque QCM',
    subtitle: 'Tous les QCM des cours publiés. Ouvrir un QCM vous inscrit à son cours.',
    navLabel: 'Filtres de la banque QCM',
    searchPlaceholder: 'Rechercher un QCM ou un cours…',
    searchLabel: 'Rechercher un QCM',
    field: 'Spécialité',
    allFields: 'Toutes les spécialités',
    category: 'Type',
    allCategories: 'Tous les types',
    theoretical: 'Théorique',
    practical: 'Pratique',
    year: 'Année',
    allYears: 'Toutes les années',
    yearN: (n: number) => `Année ${n}`,
    yearPlus: (n: number) => `Année ${n}+`,
    reset: 'Réinitialiser',
    retry: 'Réessayer',
    loadError: 'Impossible de charger la banque de QCM.',
    emptyTitle: 'Aucun QCM ne correspond à votre recherche',
    emptyHint: 'Réinitialisez les filtres pour afficher tous les QCM disponibles.',
    emptyBankTitle: 'Aucun QCM pour le moment',
    emptyBankHint: 'Les QCM apparaîtront ici dès qu’un cours en contenant sera publié.',
    showAll: 'Tout afficher',
    questions: (n: number) => (n > 1 ? `${n} questions` : `${n} question`),
    paid: (price: number) => `Payant · ${price} DZD`,
    start: 'Lancer le QCM',
    locked: (n: number) => `Réservé à l’année ${n}+`,
    previous: 'Précédent',
    next: 'Suivant',
    pageOf: (page: number, pages: number) => `Page ${page} / ${pages}`,
    total: (n: number) => `${n} QCM`,
  },
  ar: {
    title: 'بنك الاختبارات',
    subtitle: 'جميع اختبارات الدورات المنشورة. فتح اختبار يسجلك في دورته.',
    navLabel: 'عوامل تصفية بنك الاختبارات',
    searchPlaceholder: 'ابحث عن اختبار أو دورة…',
    searchLabel: 'ابحث عن اختبار',
    field: 'التخصص',
    allFields: 'جميع التخصصات',
    category: 'النوع',
    allCategories: 'جميع الأنواع',
    theoretical: 'نظري',
    practical: 'تطبيقي',
    year: 'السنة',
    allYears: 'جميع السنوات',
    yearN: (n: number) => `السنة ${n}`,
    yearPlus: (n: number) => `السنة ${n}+`,
    reset: 'إعادة الضبط',
    retry: 'إعادة المحاولة',
    loadError: 'تعذر تحميل بنك الاختبارات.',
    emptyTitle: 'لا يوجد اختبار يطابق بحثك',
    emptyHint: 'أعد ضبط عوامل التصفية لعرض جميع الاختبارات المتاحة.',
    emptyBankTitle: 'لا توجد اختبارات حالياً',
    emptyBankHint: 'ستظهر الاختبارات هنا بمجرد نشر دورة تحتوي عليها.',
    showAll: 'عرض الكل',
    questions: (n: number) => `${n} أسئلة`,
    paid: (price: number) => `مدفوع · ${price} دج`,
    start: 'بدء الاختبار',
    locked: (n: number) => `مخصص للسنة ${n} فما فوق`,
    previous: 'السابق',
    next: 'التالي',
    pageOf: (page: number, pages: number) => `الصفحة ${page} / ${pages}`,
    total: (n: number) => `${n} اختبار`,
  },
} as const;

interface BankFilterState {
  search: string;
  fieldId: string;
  category: CourseCategory | 'all';
  academicYear: string;
  page: number;
}

const DEFAULT_FILTERS: BankFilterState = {
  search: '',
  fieldId: 'all',
  category: 'all',
  academicYear: 'all',
  page: 1,
};

function toQuery(filters: BankFilterState, q: string): QcmBankFilters {
  return {
    q: q.trim() || undefined,
    fieldId: filters.fieldId === 'all' ? undefined : filters.fieldId,
    category: filters.category === 'all' ? undefined : filters.category,
    academicYear: filters.academicYear === 'all' ? undefined : Number(filters.academicYear),
    page: filters.page,
    pageSize: PAGE_SIZE,
  };
}

/**
 * QCM bank (spec §7 QCM bank, §9 Routes `/qcm`): every QCM lesson of a
 * published course, from GET /qcms. Filters are the ones the API supports
 * (field, category, year, text). Practical QCMs above the student's year are
 * shown locked; opening a QCM goes to `/qcm/<lessonId>?course=<courseId>`,
 * which enrolls in the parent course.
 */
export const QuizBankPage: React.FC = () => {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const t = STRINGS[isAr ? 'ar' : 'fr'];
  const navigate = useNavigate();
  const { data: me } = useMe();
  const studentYear = me?.profile?.kind === 'student' ? me.profile.academicYear : null;

  const [filters, setFilters] = useState<BankFilterState>(DEFAULT_FILTERS);
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(filters.search), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [filters.search]);

  const query = toQuery(filters, debouncedSearch);
  const bankQuery = useQuery({
    queryKey: queryKeys.qcms({ ...query }),
    queryFn: () => getQcmBank(query),
    placeholderData: keepPreviousData,
  });
  const fieldsQuery = useQuery({ queryKey: queryKeys.fields, queryFn: getQcmFields });

  const items = bankQuery.data?.items ?? [];
  const total = bankQuery.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const fields = fieldsQuery.data ?? [];

  const hasActiveFilters =
    Boolean(filters.search.trim()) ||
    filters.fieldId !== 'all' ||
    filters.category !== 'all' ||
    filters.academicYear !== 'all';

  const update = (patch: Partial<BankFilterState>) =>
    setFilters((prev) => ({ ...prev, page: 1, ...patch }));
  const resetFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setDebouncedSearch('');
  };

  const isLocked = (item: QcmBankItem) =>
    item.course.category === 'practical' &&
    item.course.academicYear !== null &&
    studentYear !== null &&
    studentYear < item.course.academicYear;

  const filterBar = (
    <FilterBar
      navLabel={t.navLabel}
      search={
        <Input
          placeholder={t.searchPlaceholder}
          value={filters.search}
          onChange={(e) => update({ search: e.target.value })}
          leftIcon={<MagnifyingGlassIcon className="h-4 w-4" />}
          aria-label={t.searchLabel}
        />
      }
    >
      <FilterDropdown
        label={t.field}
        align="start"
        activeValue={filters.fieldId}
        isActive={filters.fieldId !== 'all'}
        options={[
          { value: 'all', label: t.allFields },
          ...fields.map((field) => ({
            value: field.id,
            label: isAr ? field.nameAr : field.nameFr,
          })),
        ]}
        onSelect={(value) => update({ fieldId: value })}
      />
      <FilterDropdown
        label={t.category}
        align="start"
        activeValue={filters.category}
        isActive={filters.category !== 'all'}
        options={[
          { value: 'all', label: t.allCategories },
          { value: 'theoretical', label: t.theoretical },
          { value: 'practical', label: t.practical },
        ]}
        onSelect={(value) =>
          update({ category: value === 'theoretical' || value === 'practical' ? value : 'all' })
        }
      />
      <FilterDropdown
        label={t.year}
        align="start"
        activeValue={filters.academicYear}
        isActive={filters.academicYear !== 'all'}
        options={[
          { value: 'all', label: t.allYears },
          ...YEARS.map((year) => ({ value: String(year), label: t.yearN(year) })),
        ]}
        onSelect={(value) => update({ academicYear: value })}
      />
      <FilterResetButton
        label={t.reset}
        onClick={resetFilters}
        hasActiveFilters={hasActiveFilters}
      />
    </FilterBar>
  );

  let body: React.ReactNode;
  if (bankQuery.isPending) {
    body = (
      <div className="grid grid-cols-1 gap-[var(--space-5)] md:grid-cols-2">
        {[1, 2, 3, 4].map((idx) => (
          <div
            key={idx}
            className="h-[180px] animate-pulse rounded-[var(--radius-md)] border border-line-subtle bg-surface-primary"
          />
        ))}
      </div>
    );
  } else if (bankQuery.isError) {
    body = (
      <Alert
        variant="danger"
        title={t.loadError}
        action={
          <Button
            variant="outline"
            size="sm"
            leftIcon={<ArrowsClockwiseIcon className="h-4 w-4" />}
            onClick={() => void bankQuery.refetch()}
          >
            {t.retry}
          </Button>
        }
      >
        {bankQuery.error.message}
      </Alert>
    );
  } else if (items.length === 0) {
    body = (
      <Card variant="layered" padding="lg" className="text-center">
        <ExamIcon className="mx-auto mb-[var(--space-3)] h-9 w-9 text-brand-azure" aria-hidden="true" />
        <h2 className="text-lg font-bold text-ink-primary">
          {hasActiveFilters ? t.emptyTitle : t.emptyBankTitle}
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          {hasActiveFilters ? t.emptyHint : t.emptyBankHint}
        </p>
        {hasActiveFilters && (
          <div className="mt-[var(--space-4)]">
            <Button
              variant="primary"
              size="sm"
              leftIcon={<ArrowCounterClockwiseIcon className="h-4 w-4" />}
              onClick={resetFilters}
            >
              {t.showAll}
            </Button>
          </div>
        )}
      </Card>
    );
  } else {
    body = (
      <>
        <div className="grid grid-cols-1 gap-[var(--space-5)] md:grid-cols-2">
          {items.map((item) => {
            const locked = isLocked(item);
            const { course } = item;
            return (
              <Card
                key={item.lessonId}
                variant="interactive"
                padding="md"
                className="flex flex-col justify-between gap-[var(--space-4)]"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-ink-muted">
                      {isAr ? course.field.nameAr : course.field.nameFr}
                    </span>
                    <Badge variant={course.category === 'practical' ? 'info' : 'neutral'}>
                      {course.category === 'practical' ? t.practical : t.theoretical}
                    </Badge>
                    {course.category === 'practical' && course.academicYear !== null && (
                      <Badge
                        variant={locked ? 'warning' : 'neutral'}
                        icon={
                          locked ? (
                            <LockSimpleIcon className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : undefined
                        }
                      >
                        {t.yearPlus(course.academicYear)}
                      </Badge>
                    )}
                    {course.priceDzd > 0 && (
                      <Badge variant="warning">{t.paid(course.priceDzd)}</Badge>
                    )}
                  </div>
                  <h2 className="text-lg font-bold leading-snug text-ink-primary">{item.title}</h2>
                  <p className="text-sm text-ink-secondary">{course.title}</p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-subtle pt-[var(--space-4)]">
                  <span className="text-xs text-ink-muted tabular-nums">
                    {t.questions(item.questionCount)}
                  </span>
                  {locked && course.academicYear !== null ? (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled
                      leftIcon={<LockSimpleIcon className="h-4 w-4" />}
                    >
                      {t.locked(course.academicYear)}
                    </Button>
                  ) : (
                    <Button
                      variant="primary"
                      size="sm"
                      rightIcon={<ArrowRightIcon className="h-4 w-4 rtl:rotate-180" />}
                      onClick={() =>
                        navigate(
                          `/qcm/${item.lessonId}?course=${encodeURIComponent(course.id)}`
                        )
                      }
                    >
                      {t.start}
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>

        {pages > 1 && (
          <nav className="flex flex-wrap items-center justify-between gap-3">
            <Button
              variant="outline"
              size="sm"
              disabled={filters.page <= 1 || bankQuery.isFetching}
              leftIcon={<CaretLeftIcon className="h-4 w-4 rtl:rotate-180" />}
              onClick={() => setFilters((prev) => ({ ...prev, page: prev.page - 1 }))}
            >
              {t.previous}
            </Button>
            <span className="text-sm text-ink-muted tabular-nums">
              {t.pageOf(filters.page, pages)}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={filters.page >= pages || bankQuery.isFetching}
              rightIcon={<CaretRightIcon className="h-4 w-4 rtl:rotate-180" />}
              onClick={() => setFilters((prev) => ({ ...prev, page: prev.page + 1 }))}
            >
              {t.next}
            </Button>
          </nav>
        )}
      </>
    );
  }

  return (
    <StudentShell title={t.title} subtitle={t.subtitle} filterBar={filterBar}>
      <div className="flex flex-col gap-4">
        {bankQuery.isSuccess && total > 0 && (
          <p className="text-xs font-semibold text-ink-muted tabular-nums">{t.total(total)}</p>
        )}
        {body}
      </div>
    </StudentShell>
  );
};

export default QuizBankPage;
