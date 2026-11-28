'use client';

import React, { useState } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from '@/i18n/navigation';
import {
  ArrowCounterClockwiseIcon,
  ArrowRightIcon,
  ArrowsClockwiseIcon,
  BookOpenIcon,
  DotsThreeIcon,
  MagnifyingGlassIcon,
  PlusIcon,
} from '@phosphor-icons/react';
import {
  StudentFilterDropdown,
  StudentFilterResetButton,
  StudentShell,
} from '@/components/layout';
import { CourseCard } from '@/components/student/CourseCard';
import { CourseDetailPage } from './CourseDetailPage';
import { Alert, Button, Card, Input, Select } from '@/components/ui';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/shadcn/popover';
import { useAuth } from '@/hooks/useAuth';
import {
  getCourseFilterOptions,
  getCourses,
  getEnrollments,
  type CourseFilters,
  type CourseType,
} from '@/lib/api';
import { USE_MOCKS } from '@/services/apiClient';

const DEFAULT_FILTERS: CourseFilters = {
  search: '',
  academicYear: 'all',
  academicModule: 'all',
  specialty: 'all',
  teacherId: 'all',
  courseType: 'all',
  pricing: 'all',
  minPrice: undefined,
  maxPrice: undefined,
};
const COURSE_CATALOGUE_QUERY_KEY = ['course-catalogue'] as const;
const COURSE_ENROLLMENTS_QUERY_KEY = ['course-enrollments'] as const;



export interface CourseCataloguePageProps {
  selectedSlug?: string;
}

export const CourseCataloguePage: React.FC<CourseCataloguePageProps> = ({
  selectedSlug: selectedSlugProp,
}) => {
  const params = useParams<{ slug?: string }>();
  const activeSlug = selectedSlugProp || params.slug;
  const hasSelection = Boolean(activeSlug);
  const { user } = useAuth();
  const navigate = useNavigate();
  const isTeacher = user?.role === 'teacher';
  const studentAcademicYear = isTeacher
    ? 'Interne / Résident'
    : user?.academicLevel || 'DFASM2 (5e année)';

  const [filters, setFilters] = useState<CourseFilters>(DEFAULT_FILTERS);
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);
  const queryClient = useQueryClient();
  const catalogueQueryKey = [...COURSE_CATALOGUE_QUERY_KEY, user?.id, filters];
  const allCoursesQueryKey = [...COURSE_CATALOGUE_QUERY_KEY, user?.id, DEFAULT_FILTERS];
  const enrollmentsQueryKey = [...COURSE_ENROLLMENTS_QUERY_KEY, user?.id];
  const coursesQuery = useQuery({
    queryKey: catalogueQueryKey,
    queryFn: () => getCourses(filters),
    placeholderData: keepPreviousData,
  });
  const enrollmentsQuery = useQuery({
    queryKey: enrollmentsQueryKey,
    queryFn: getEnrollments,
  });
  const filterOptionsQuery = useQuery({
    queryKey: ['course-filter-options', user?.id],
    queryFn: async () => {
      const allCourses = await queryClient.fetchQuery({
        queryKey: allCoursesQueryKey,
        queryFn: () => getCourses(DEFAULT_FILTERS),
      });
      return getCourseFilterOptions(allCourses);
    },
  });

  const courses = coursesQuery.data ?? [];
  const enrollments = enrollmentsQuery.data ?? [];
  const filterOptions = filterOptionsQuery.data;
  const academicYears = filterOptions?.academicYears ?? [];
  const academicModules = filterOptions?.academicModules ?? [];
  const specialties = filterOptions?.specialties ?? [];
  const teachers = filterOptions?.teachers ?? [];
  const priceBounds = filterOptions?.priceBounds ?? { min: 0, max: 100 };
  const isLoading = coursesQuery.isLoading || enrollmentsQuery.isLoading;
  const error =
    coursesQuery.error?.message ??
    enrollmentsQuery.error?.message ??
    filterOptionsQuery.error?.message ??
    null;

  const loadCatalogue = () => {
    void Promise.all([
      coursesQuery.refetch(),
      enrollmentsQuery.refetch(),
      filterOptionsQuery.refetch(),
    ]);
  };

  const activeMinPrice = filters.minPrice ?? priceBounds.min;
  const activeMaxPrice = filters.maxPrice ?? priceBounds.max;
  const priceCurrency = USE_MOCKS ? '€' : 'DZD';

  const hasActiveFilters =
    Boolean(filters.search?.trim()) ||
    filters.academicYear !== 'all' ||
    filters.academicModule !== 'all' ||
    filters.specialty !== 'all' ||
    filters.teacherId !== 'all' ||
    filters.courseType !== 'all' ||
    filters.pricing !== 'all';

  const hiddenMobileFiltersCount = [
    filters.courseType !== 'all',
    filters.teacherId !== 'all',
    filters.pricing !== 'all',
  ].filter(Boolean).length;

  const resetFilters = () => {
    setFilters(DEFAULT_FILTERS);
  };

  const catalogueFilterBar = (
    <div className="flex flex-col gap-2.5">
      {hasSelection && (
        <h2 className="text-base font-bold text-brand-navy">Courses</h2>
      )}

      {/* Search bar in front of filters */}
      <div className="w-full">
        <Input
          placeholder="Rechercher un cours, un module..."
          value={filters.search || ''}
          onChange={(e) =>
            setFilters((prev) => ({ ...prev, search: e.target.value }))
          }
          leftIcon={<MagnifyingGlassIcon className="h-4 w-4" />}
          aria-label="Rechercher dans le catalogue"
        />
      </div>

      {/* Swipeable quick filters with additional options in the More menu */}
      <div className="flex w-full min-w-0 items-center justify-between gap-2">
        <div
          role="region"
          aria-label="Filtres rapides, faites défiler horizontalement"
          tabIndex={0}
          className="no-scrollbar flex min-w-0 flex-1 items-center gap-2 overflow-x-auto whitespace-nowrap touch-pan-x"
        >
          <StudentFilterDropdown
            label="Année"
            align="start"
            activeValue={filters.academicYear}
            isActive={Boolean(
              filters.academicYear && filters.academicYear !== 'all'
            )}
            options={[
              { value: 'all', label: 'Toutes les années' },
              ...academicYears.map((y) => ({ value: y, label: y })),
            ]}
            onSelect={(value) =>
              setFilters((prev) => ({ ...prev, academicYear: value }))
            }
          />

          <StudentFilterDropdown
            label="Module médical"
            align="start"
            activeValue={filters.academicModule}
            isActive={Boolean(
              filters.academicModule && filters.academicModule !== 'all'
            )}
            options={[
              { value: 'all', label: 'Tous les modules' },
              ...academicModules.map((m) => ({ value: m, label: m })),
            ]}
            onSelect={(value) =>
              setFilters((prev) => ({ ...prev, academicModule: value }))
            }
          />

          <StudentFilterDropdown
            label="Spécialité"
            align="start"
            activeValue={filters.specialty}
            isActive={Boolean(filters.specialty && filters.specialty !== 'all')}
            options={[
              { value: 'all', label: 'Toutes les spécialités' },
              ...specialties.map((s) => ({ value: s, label: s })),
            ]}
            onSelect={(value) =>
              setFilters((prev) => ({ ...prev, specialty: value }))
            }
          />

          <Popover open={moreFiltersOpen} onOpenChange={setMoreFiltersOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label="Plus de filtres"
                className={[
                  'inline-flex shrink-0 items-center gap-1.5 py-1 px-2.5 rounded-[var(--radius-sm)] text-xs sm:text-sm whitespace-nowrap origami-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-azure',
                  hiddenMobileFiltersCount > 0
                    ? 'bg-brand-azure/10 font-bold text-brand-navy border border-brand-azure/30 shadow-xs'
                    : 'font-medium text-ink-secondary hover:text-brand-navy hover:bg-surface-secondary/80 border border-transparent',
                ].join(' ')}
              >
                <DotsThreeIcon className="h-3.5 w-3.5" />
                <span>Plus de filtres</span>
                {hiddenMobileFiltersCount > 0 && (
                  <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-azure px-1 text-[10px] font-bold text-white font-mono tabular-nums">
                    {hiddenMobileFiltersCount}
                  </span>
                )}
              </button>
            </PopoverTrigger>

            <PopoverContent align="end" sideOffset={8} className="w-[264px] p-3">
              <div className="flex flex-col gap-3">
                <Select
                  label="Enseignant"
                  value={filters.teacherId || 'all'}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, teacherId: e.target.value }))
                  }
                  options={[
                    { value: 'all', label: 'Tous les enseignants' },
                    ...teachers.map((t) => ({ value: t.id, label: t.name })),
                  ]}
                />

                <Select
                  label="Format"
                  value={filters.courseType || 'all'}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      courseType: e.target.value as CourseType | 'all',
                    }))
                  }
                  options={[
                    { value: 'all', label: 'Tous les formats' },
                    { value: 'theoretical', label: 'Théorique' },
                    { value: 'practical', label: 'Pratique' },
                  ]}
                />

                <Select
                  label="Tarif"
                  value={filters.pricing || 'all'}
                  onChange={(e) => {
                    const value = e.target.value as 'all' | 'free' | 'paid';
                    if (value === 'paid') {
                      setFilters((prev) => ({
                        ...prev,
                        pricing: 'paid',
                        minPrice: prev.minPrice ?? priceBounds.min,
                        maxPrice: prev.maxPrice ?? priceBounds.max,
                      }));
                    } else {
                      setFilters((prev) => ({
                        ...prev,
                        pricing: value,
                        minPrice: undefined,
                        maxPrice: undefined,
                      }));
                    }
                  }}
                  options={[
                    { value: 'all', label: 'Gratuit & Payant' },
                    { value: 'free', label: 'Gratuit' },
                    { value: 'paid', label: 'Payant (plage de prix)' },
                  ]}
                />

                {filters.pricing === 'paid' && (
                  <div className="p-2.5 rounded-[var(--radius-sm)] bg-surface-secondary/60 border border-line-subtle flex flex-col gap-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-medium text-ink-secondary">Fourchette</span>
                      <span className="font-bold font-[var(--font-mono)] tabular-nums text-brand-navy">
                        {activeMinPrice} {priceCurrency} – {activeMaxPrice} {priceCurrency}
                      </span>
                    </div>

                    <label className="flex items-center justify-between gap-2 text-[11px] text-ink-muted">
                      <span className="w-7 shrink-0">Min</span>
                      <input
                        type="range"
                        min={priceBounds.min}
                        max={priceBounds.max}
                        step={5}
                        value={activeMinPrice}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setFilters((prev) => ({
                            ...prev,
                            minPrice: Math.min(val, activeMaxPrice),
                          }));
                        }}
                        className="w-full accent-brand-azure cursor-pointer"
                      />
                      <span className="w-9 text-right font-mono tabular-nums text-ink-primary">
                        {activeMinPrice} {priceCurrency}
                      </span>
                    </label>

                    <label className="flex items-center justify-between gap-2 text-[11px] text-ink-muted">
                      <span className="w-7 shrink-0">Max</span>
                      <input
                        type="range"
                        min={priceBounds.min}
                        max={priceBounds.max}
                        step={5}
                        value={activeMaxPrice}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setFilters((prev) => ({
                            ...prev,
                            maxPrice: Math.max(val, activeMinPrice),
                          }));
                        }}
                        className="w-full accent-brand-azure cursor-pointer"
                      />
                      <span className="w-9 text-right font-mono tabular-nums text-ink-primary">
                        {activeMaxPrice} {priceCurrency}
                      </span>
                    </label>
                  </div>
                )}

                <div className="pt-2 border-t border-line-subtle flex items-center justify-between gap-2">
                  {hasActiveFilters ? (
                    <button
                      type="button"
                      onClick={() => {
                        resetFilters();
                        setMoreFiltersOpen(false);
                      }}
                      className="text-xs font-semibold text-brand-azure hover:underline cursor-pointer"
                    >
                      Réinitialiser
                    </button>
                  ) : (
                    <span className="text-[11px] text-ink-muted">
                      {courses.length} résultat{courses.length > 1 ? 's' : ''}
                    </span>
                  )}
                  <Button
                    variant="primary"
                    size="sm"
                    className="!min-h-[32px] !px-3 text-xs"
                    onClick={() => setMoreFiltersOpen(false)}
                  >
                    OK ({courses.length})
                  </Button>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          <StudentFilterResetButton
            onClick={resetFilters}
            hasActiveFilters={hasActiveFilters}
          />
        </div>
      </div>
    </div>
  );

  return (
    <StudentShell
      fullHeightContent={hasSelection}
      detailPanel={
        activeSlug ? (
          <CourseDetailPage embedded courseIdProp={activeSlug} />
        ) : undefined
      }
      onCloseDetail={() => navigate('/courses')}
      title={hasSelection ? undefined : 'Catalogue des cours'}
      subtitle={
        hasSelection
          ? undefined
          : 'Cours publiés par nos enseignants et administrateurs, filtrables selon votre programme.'
      }
      filterBar={catalogueFilterBar}
      headerAction={
        isTeacher ? (
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="primary"
              size="md"
              leftIcon={<PlusIcon className="h-4 w-4" />}
              onClick={() => navigate('/teach/courses?new=1')}
            >
              Créer un cours
            </Button>
            <Button
              variant="outline"
              size="md"
              rightIcon={<ArrowRightIcon className="h-4 w-4" />}
              onClick={() => navigate('/teach')}
            >
              Access dashboard
            </Button>
          </div>
        ) : undefined
      }
    >
      <div
        className={[
          'flex flex-col gap-4',
          hasSelection ? 'lg:h-full lg:min-h-0 lg:flex-1' : '',
        ].join(' ')}
      >

      {/* Course Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-[var(--space-5)]">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <div
              key={idx}
              className="h-[330px] rounded-[var(--radius-md)] bg-surface-primary animate-pulse border border-line-subtle"
            />
          ))}
        </div>
      ) : error ? (
        <Alert
          variant="danger"
          title="Chargement du catalogue impossible"
          action={
            <Button
              variant="outline"
              size="sm"
              leftIcon={<ArrowsClockwiseIcon className="h-4 w-4" />}
              onClick={() => void loadCatalogue()}
            >
              Réessayer
            </Button>
          }
        >
          {error}
        </Alert>
      ) : courses.length === 0 ? (
        <Card variant="layered" padding="lg" className="text-center">
          <BookOpenIcon
            className="h-9 w-9 text-brand-azure mx-auto mb-[var(--space-3)]"
          />
          <h2 className="text-lg font-bold text-ink-primary">
            Aucun cours ne correspond à vos critères
          </h2>
          <p className="mt-1 text-sm text-ink-muted max-w-md mx-auto">
            Essayez d’élargir votre recherche ou réinitialisez les filtres actifs pour afficher l’ensemble du catalogue.
          </p>
          <div className="mt-[var(--space-5)]">
            <Button
              variant="primary"
              size="sm"
              leftIcon={<ArrowCounterClockwiseIcon className="h-4 w-4" />}
              onClick={resetFilters}
            >
              Réinitialiser les filtres
            </Button>
          </div>
        </Card>
      ) : (
        <div
          className={
            hasSelection
              ? 'flex flex-col divide-y divide-line-subtle'
              : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-[var(--space-5)]'
          }
        >
          {courses.map((course) => {
            const enrollment = enrollments.find((e) => e.courseId === course.id) || null;
            const isSelected = course.id === activeSlug || course.slug === activeSlug;
            return (
              <CourseCard
                key={course.id}
                course={course}
                enrollment={enrollment}
                studentAcademicYear={studentAcademicYear}
                showProgress={false}
                compact={hasSelection}
                isSelected={isSelected}
                onSelect={(c) => navigate(`/courses/${c.slug}`)}
              />
            );
          })}
        </div>
      )}
      </div>
    </StudentShell>
  );
};

export default CourseCataloguePage;
