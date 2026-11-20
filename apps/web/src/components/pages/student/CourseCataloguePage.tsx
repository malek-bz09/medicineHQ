'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from '@/i18n/navigation';
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { StudentShell } from '@/components/layout';
import { CourseCard } from '@/components/student/CourseCard';
import { Alert, Button, Card, Input, Select } from '@/components/ui';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/shadcn/popover';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/shadcn/dropdown-menu';
import { useAuth } from '@/hooks/useAuth';
import {
  getCourseFilterOptions,
  getCourses,
  getEnrollments,
  type Course,
  type CourseFilters,
  type CourseType,
  type Enrollment,
} from '@/lib/api';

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

interface FilterDropdownTriggerProps {
  label: string;
  activeValue?: string;
  isActive: boolean;
  options: Array<{ value: string; label: string }>;
  onSelect: (value: string) => void;
  align?: 'start' | 'end';
}

const FilterDropdown: React.FC<FilterDropdownTriggerProps> = ({
  label,
  activeValue,
  isActive,
  options,
  onSelect,
  align = 'end',
}) => {
  const selectedLabel = isActive
    ? options.find((opt) => opt.value === activeValue)?.label || label
    : label;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={[
            'inline-flex items-center gap-1 py-1.5 text-xs sm:text-sm whitespace-nowrap origami-transition cursor-pointer focus-visible:outline-none',
            isActive
              ? 'font-semibold text-brand-navy'
              : 'font-medium text-ink-secondary hover:text-brand-azure',
          ].join(' ')}
        >
          <span className="truncate max-w-[110px] sm:max-w-[150px]">{selectedLabel}</span>
          <ChevronDown
            className={[
              'h-3.5 w-3.5 shrink-0 transition-transform',
              isActive ? 'text-brand-azure' : 'opacity-70',
            ].join(' ')}
            aria-hidden="true"
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} className="min-w-[210px] max-h-[300px] overflow-y-auto">
        <DropdownMenuRadioGroup
          value={activeValue || 'all'}
          onValueChange={onSelect}
        >
          {options.map((opt) => (
            <DropdownMenuRadioItem key={opt.value} value={opt.value}>
              {opt.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export const CourseCataloguePage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isTeacher = user?.role === 'teacher';
  const studentAcademicYear = isTeacher
    ? 'Interne / Résident'
    : user?.academicLevel || 'DFASM2 (5e année)';

  const [filters, setFilters] = useState<CourseFilters>(DEFAULT_FILTERS);
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);

  const [academicYears, setAcademicYears] = useState<string[]>([]);
  const [academicModules, setAcademicModules] = useState<string[]>([]);
  const [specialties, setSpecialties] = useState<string[]>([]);
  const [teachers, setTeachers] = useState<Array<{ id: string; name: string }>>([]);
  const [priceBounds, setPriceBounds] = useState<{ min: number; max: number }>({
    min: 0,
    max: 100,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);

  useEffect(() => {
    void getCourseFilterOptions().then((opts) => {
      setAcademicYears(opts.academicYears);
      setAcademicModules(opts.academicModules);
      setSpecialties(opts.specialties);
      setTeachers(opts.teachers);
      setPriceBounds(opts.priceBounds);
    });
  }, []);

  const loadCatalogue = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [courseList, enrollmentList] = await Promise.all([
        getCourses(filters),
        getEnrollments(),
      ]);
      setCourses(courseList);
      setEnrollments(enrollmentList);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Impossible de charger le catalogue des cours.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    void loadCatalogue();
  }, [loadCatalogue]);

  const activeMinPrice = filters.minPrice ?? priceBounds.min;
  const activeMaxPrice = filters.maxPrice ?? priceBounds.max;

  const hasActiveFilters =
    Boolean(filters.search?.trim()) ||
    filters.academicYear !== 'all' ||
    filters.academicModule !== 'all' ||
    filters.specialty !== 'all' ||
    filters.teacherId !== 'all' ||
    filters.courseType !== 'all' ||
    filters.pricing !== 'all';

  const hiddenMobileFiltersCount = [
    filters.academicModule !== 'all',
    filters.teacherId !== 'all',
    filters.pricing !== 'all',
  ].filter(Boolean).length;

  const resetFilters = () => {
    setFilters(DEFAULT_FILTERS);
  };

  const getTarifTriggerLabel = () => {
    if (filters.pricing === 'free') return 'Gratuit';
    if (filters.pricing === 'paid') {
      if (
        typeof filters.minPrice === 'number' ||
        typeof filters.maxPrice === 'number'
      ) {
        return `Payant · ${activeMinPrice}–${activeMaxPrice} €`;
      }
      return 'Payant';
    }
    return 'Tarif';
  };

  return (
    <StudentShell
      title="Catalogue des cours"
      subtitle="Cours publiés par nos enseignants et administrateurs, filtrables selon votre programme."
      headerAction={
        isTeacher ? (
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="primary"
              size="md"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => navigate('/teach/courses?new=1')}
            >
              Créer un cours
            </Button>
            <Button
              variant="outline"
              size="md"
              rightIcon={<ArrowRight className="h-4 w-4" />}
              onClick={() => navigate('/teach')}
            >
              Access dashboard
            </Button>
          </div>
        ) : undefined
      }
    >
      {/* Sticky Search & Filters Bar — Fixed on top when scrolling down */}
      <div className="sticky top-0 md:top-[64px] z-30 bg-surface-canvas/95 backdrop-blur-md py-[var(--space-3)] mb-[var(--space-6)] -mx-[var(--space-4)] px-[var(--space-4)] sm:-mx-[var(--space-6)] sm:px-[var(--space-6)] lg:-mx-[var(--space-8)] lg:px-[var(--space-8)] border-b border-line-subtle">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-[var(--space-3)] md:gap-[var(--space-4)]">
          {/* Search bar in front of filters */}
          <div className="w-full md:w-[200px] lg:w-[260px] xl:w-[320px] shrink-0">
            <Input
              placeholder="Rechercher un cours, un module..."
              value={filters.search || ''}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, search: e.target.value }))
              }
              leftIcon={<Search className="h-4 w-4" strokeWidth={1.75} />}
              aria-label="Rechercher dans le catalogue"
            />
          </div>

          {/* Desktop & Large Screens (md+): All 6 filters right-aligned directly on background */}
          <div
            role="region"
            aria-label="Filtres du catalogue"
            className="hidden md:flex flex-wrap items-center justify-end gap-x-[var(--space-4)] xl:gap-x-[var(--space-5)] gap-y-1.5 ml-auto"
          >
            <FilterDropdown
              label="Année"
              activeValue={filters.academicYear}
              isActive={Boolean(filters.academicYear && filters.academicYear !== 'all')}
              options={[
                { value: 'all', label: 'Toutes les années' },
                ...academicYears.map((y) => ({ value: y, label: y })),
              ]}
              onSelect={(value) =>
                setFilters((prev) => ({ ...prev, academicYear: value }))
              }
            />

            <FilterDropdown
              label="Module médical"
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

            <FilterDropdown
              label="Spécialité"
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

            <FilterDropdown
              label="Enseignant"
              activeValue={filters.teacherId}
              isActive={Boolean(filters.teacherId && filters.teacherId !== 'all')}
              options={[
                { value: 'all', label: 'Tous les enseignants' },
                ...teachers.map((t) => ({ value: t.id, label: t.name })),
              ]}
              onSelect={(value) =>
                setFilters((prev) => ({ ...prev, teacherId: value }))
              }
            />

            <FilterDropdown
              label="Format"
              activeValue={filters.courseType}
              isActive={Boolean(filters.courseType && filters.courseType !== 'all')}
              options={[
                { value: 'all', label: 'Tous les formats' },
                { value: 'theoretical', label: 'Théorique' },
                { value: 'practical', label: 'Pratique' },
              ]}
              onSelect={(value) =>
                setFilters((prev) => ({
                  ...prev,
                  courseType: value as CourseType | 'all',
                }))
              }
            />

            {/* Tarif Dropdown with Paid Price Range */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className={[
                    'inline-flex items-center gap-1 py-1.5 text-sm whitespace-nowrap origami-transition cursor-pointer focus-visible:outline-none',
                    filters.pricing && filters.pricing !== 'all'
                      ? 'font-semibold text-brand-navy'
                      : 'font-medium text-ink-secondary hover:text-brand-azure',
                  ].join(' ')}
                >
                  <span>{getTarifTriggerLabel()}</span>
                  <ChevronDown
                    className={[
                      'h-3.5 w-3.5 shrink-0 transition-transform',
                      filters.pricing && filters.pricing !== 'all'
                        ? 'text-brand-azure'
                        : 'opacity-70',
                    ].join(' ')}
                    aria-hidden="true"
                  />
                </button>
              </DropdownMenuTrigger>

              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuRadioGroup
                  value={filters.pricing || 'all'}
                  onValueChange={(value) => {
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
                        pricing: value as 'all' | 'free',
                        minPrice: undefined,
                        maxPrice: undefined,
                      }));
                    }
                  }}
                >
                  <DropdownMenuRadioItem value="all">
                    Gratuit & Payant
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="free">Gratuit</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem
                    value="paid"
                    onSelect={(e) => e.preventDefault()}
                  >
                    Payant (plage de prix)
                  </DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>

                {filters.pricing === 'paid' && (
                  <>
                    <DropdownMenuSeparator />
                    <div
                      className="px-2.5 py-2 flex flex-col gap-3"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-ink-secondary">
                          Fourchette de prix
                        </span>
                        <span className="font-bold font-[var(--font-mono)] tabular-nums text-brand-navy">
                          {activeMinPrice} € – {activeMaxPrice} €
                        </span>
                      </div>

                      <div className="flex flex-col gap-2">
                        <label className="flex items-center justify-between gap-3 text-[11px] text-ink-muted">
                          <span className="w-8 shrink-0">Min</span>
                          <input
                            type="range"
                            min={priceBounds.min}
                            max={priceBounds.max}
                            step={5}
                            value={activeMinPrice}
                            aria-label="Prix minimum en euros"
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setFilters((prev) => ({
                                ...prev,
                                minPrice: Math.min(val, activeMaxPrice),
                              }));
                            }}
                            className="w-full accent-brand-azure cursor-pointer"
                          />
                          <span className="w-10 text-right font-mono tabular-nums text-ink-primary">
                            {activeMinPrice} €
                          </span>
                        </label>

                        <label className="flex items-center justify-between gap-3 text-[11px] text-ink-muted">
                          <span className="w-8 shrink-0">Max</span>
                          <input
                            type="range"
                            min={priceBounds.min}
                            max={priceBounds.max}
                            step={5}
                            value={activeMaxPrice}
                            aria-label="Prix maximum en euros"
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setFilters((prev) => ({
                                ...prev,
                                maxPrice: Math.max(val, activeMinPrice),
                              }));
                            }}
                            className="w-full accent-brand-azure cursor-pointer"
                          />
                          <span className="w-10 text-right font-mono tabular-nums text-ink-primary">
                            {activeMaxPrice} €
                          </span>
                        </label>
                      </div>
                    </div>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                aria-label="Réinitialiser les filtres"
                className="inline-flex items-center gap-1 py-1.5 text-xs font-semibold text-brand-azure hover:underline cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Réinitialiser</span>
              </button>
            )}
          </div>

          {/* Mobile (< md): Single-line filters fitting screen + "More filters" icon */}
          <div className="flex md:hidden items-center justify-between gap-2 flex-nowrap">
            <div className="flex items-center gap-3.5 min-w-0">
              <FilterDropdown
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

              <FilterDropdown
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

              <FilterDropdown
                label="Format"
                align="end"
                activeValue={filters.courseType}
                isActive={Boolean(filters.courseType && filters.courseType !== 'all')}
                options={[
                  { value: 'all', label: 'Tous les formats' },
                  { value: 'theoretical', label: 'Théorique' },
                  { value: 'practical', label: 'Pratique' },
                ]}
                onSelect={(value) =>
                  setFilters((prev) => ({
                    ...prev,
                    courseType: value as CourseType | 'all',
                  }))
                }
              />
            </div>

            <Popover open={moreFiltersOpen} onOpenChange={setMoreFiltersOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label="Plus de filtres"
                  className={[
                    'relative inline-flex items-center gap-1.5 py-1.5 pl-2 text-xs font-medium shrink-0 cursor-pointer origami-transition',
                    hiddenMobileFiltersCount > 0
                      ? 'text-brand-navy font-semibold'
                      : 'text-ink-secondary hover:text-brand-azure',
                  ].join(' ')}
                >
                  <SlidersHorizontal className="h-4 w-4" strokeWidth={1.85} />
                  <span>Plus</span>
                  {hiddenMobileFiltersCount > 0 && (
                    <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-azure px-1 text-[10px] font-bold text-ink-inverse font-mono tabular-nums">
                      {hiddenMobileFiltersCount}
                    </span>
                  )}
                </button>
              </PopoverTrigger>

              <PopoverContent align="end" sideOffset={8} className="w-[264px] p-3">
                <div className="flex flex-col gap-3">
                  <Select
                    label="Module médical"
                    value={filters.academicModule || 'all'}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, academicModule: e.target.value }))
                    }
                    options={[
                      { value: 'all', label: 'Tous les modules' },
                      ...academicModules.map((m) => ({ value: m, label: m })),
                    ]}
                  />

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
                          {activeMinPrice} € – {activeMaxPrice} €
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
                          {activeMinPrice} €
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
                          {activeMaxPrice} €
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
          </div>
        </div>
      </div>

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
              leftIcon={<RefreshCw className="h-4 w-4" />}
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
          <BookOpen
            className="h-9 w-9 text-brand-azure mx-auto mb-[var(--space-3)]"
            strokeWidth={1.75}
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
              leftIcon={<RotateCcw className="h-4 w-4" />}
              onClick={resetFilters}
            >
              Réinitialiser les filtres
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-[var(--space-5)]">
          {courses.map((course) => {
            const enrollment = enrollments.find((e) => e.courseId === course.id) || null;
            return (
              <CourseCard
                key={course.id}
                course={course}
                enrollment={enrollment}
                studentAcademicYear={studentAcademicYear}
                showProgress={false}
              />
            );
          })}
        </div>
      )}

    </StudentShell>
  );
};

export default CourseCataloguePage;
