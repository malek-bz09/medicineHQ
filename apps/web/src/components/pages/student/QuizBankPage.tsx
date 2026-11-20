'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from '@/i18n/navigation';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
} from 'lucide-react';
import { StudentShell } from '@/components/layout';
import { Alert, Badge, Button, Card, Input } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/shadcn/dropdown-menu';
import {
  getQuizFilterOptions,
  getQuizzes,
  type Quiz,
  type QuizFilters,
} from '@/lib/api';

const DIFFICULTY_VARIANTS: Record<Quiz['difficulty'], 'neutral' | 'info' | 'warning'> = {
  Fondamental: 'neutral',
  Intermédiaire: 'info',
  'Clinique avancé': 'warning',
};

const DEFAULT_FILTERS: QuizFilters = {
  search: '',
  specialty: 'all',
  academicYear: 'all',
  difficulty: 'all',
  attemptStatus: 'all',
};

interface FilterDropdownProps {
  label: string;
  activeValue?: string;
  isActive: boolean;
  options: Array<{ value: string; label: string }>;
  onSelect: (value: string) => void;
}

const QuizFilterDropdown: React.FC<FilterDropdownProps> = ({
  label,
  activeValue,
  isActive,
  options,
  onSelect,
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
            'inline-flex items-center gap-1 py-1.5 text-xs sm:text-sm whitespace-nowrap shrink-0 origami-transition cursor-pointer focus-visible:outline-none',
            isActive
              ? 'font-semibold text-brand-navy'
              : 'font-medium text-ink-secondary hover:text-brand-azure',
          ].join(' ')}
        >
          <span className="truncate max-w-[150px]">{selectedLabel}</span>
          <ChevronDown
            className={[
              'h-3.5 w-3.5 shrink-0 transition-transform',
              isActive ? 'text-brand-azure' : 'opacity-70',
            ].join(' ')}
            aria-hidden="true"
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[200px] max-h-[300px] overflow-y-auto">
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

export const QuizBankPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isTeacher = user?.role === 'teacher';

  const [filters, setFilters] = useState<QuizFilters>(DEFAULT_FILTERS);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [specialties, setSpecialties] = useState<string[]>([]);
  const [academicYears, setAcademicYears] = useState<string[]>([]);
  const [difficulties, setDifficulties] = useState<Quiz['difficulty'][]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Mobile horizontal scroll state + arrow indicator
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  useEffect(() => {
    void getQuizFilterOptions().then((opts) => {
      setSpecialties(opts.specialties);
      setAcademicYears(opts.academicYears);
      setDifficulties(opts.difficulties);
    });
  }, []);

  const updateScrollArrows = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateScrollArrows();
    window.addEventListener('resize', updateScrollArrows);
    return () => window.removeEventListener('resize', updateScrollArrows);
  }, [updateScrollArrows, specialties, academicYears]);

  const loadQuizzes = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const list = await getQuizzes(filters);
      setQuizzes(list);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Impossible de charger la banque de QCM.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    void loadQuizzes();
  }, [loadQuizzes]);

  const hasActiveFilters =
    Boolean(filters.search?.trim()) ||
    filters.specialty !== 'all' ||
    filters.academicYear !== 'all' ||
    filters.difficulty !== 'all' ||
    filters.attemptStatus !== 'all';

  const resetFilters = () => {
    setFilters(DEFAULT_FILTERS);
  };

  const renderFilterOptions = () => (
    <>
      <QuizFilterDropdown
        label="Spécialité"
        activeValue={filters.specialty}
        isActive={Boolean(filters.specialty && filters.specialty !== 'all')}
        options={[
          { value: 'all', label: 'Toutes les spécialités' },
          ...specialties.map((s) => ({ value: s, label: s })),
        ]}
        onSelect={(value) => setFilters((prev) => ({ ...prev, specialty: value }))}
      />

      <QuizFilterDropdown
        label="Année"
        activeValue={filters.academicYear}
        isActive={Boolean(filters.academicYear && filters.academicYear !== 'all')}
        options={[
          { value: 'all', label: 'Toutes les années' },
          ...academicYears.map((y) => ({ value: y, label: y })),
        ]}
        onSelect={(value) => setFilters((prev) => ({ ...prev, academicYear: value }))}
      />

      <QuizFilterDropdown
        label="Difficulté"
        activeValue={filters.difficulty}
        isActive={Boolean(filters.difficulty && filters.difficulty !== 'all')}
        options={[
          { value: 'all', label: 'Toutes difficultés' },
          ...difficulties.map((d) => ({ value: d, label: d })),
        ]}
        onSelect={(value) =>
          setFilters((prev) => ({
            ...prev,
            difficulty: value as Quiz['difficulty'] | 'all',
          }))
        }
      />

      <QuizFilterDropdown
        label="Statut"
        activeValue={filters.attemptStatus}
        isActive={Boolean(filters.attemptStatus && filters.attemptStatus !== 'all')}
        options={[
          { value: 'all', label: 'Tous les QCM' },
          { value: 'todo', label: 'À faire' },
          { value: 'completed', label: 'Déjà effectué' },
        ]}
        onSelect={(value) =>
          setFilters((prev) => ({
            ...prev,
            attemptStatus: value as 'all' | 'completed' | 'todo',
          }))
        }
      />

      {hasActiveFilters && (
        <button
          type="button"
          onClick={resetFilters}
          className="inline-flex items-center gap-1 py-1.5 text-xs font-semibold text-brand-azure hover:underline whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Réinitialiser</span>
        </button>
      )}
    </>
  );

  return (
    <StudentShell
      title="Banque QCM & Entraînement"
      subtitle="Séries de questions cliniques corrigées et commentées par nos enseignants."
      headerAction={
        isTeacher ? (
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="primary"
              size="md"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => navigate('/teach/quizzes?new=1')}
            >
              Créer un QCM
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
      {/* Sticky Search & Filters Bar — Identical to Courses on all large screens */}
      <div className="sticky top-0 md:top-[64px] z-30 bg-surface-canvas/95 backdrop-blur-md py-[var(--space-3)] mb-[var(--space-6)] -mx-[var(--space-4)] px-[var(--space-4)] sm:-mx-[var(--space-6)] sm:px-[var(--space-6)] lg:-mx-[var(--space-8)] lg:px-[var(--space-8)] border-b border-line-subtle">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-[var(--space-3)] md:gap-[var(--space-4)]">
          {/* Search bar in front of filters */}
          <div className="w-full md:w-[230px] lg:w-[290px] xl:w-[340px] shrink-0">
            <Input
              placeholder="Rechercher un QCM par thème, spécialité..."
              value={filters.search || ''}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, search: e.target.value }))
              }
              leftIcon={<Search className="h-4 w-4" strokeWidth={1.75} />}
              aria-label="Rechercher un QCM"
            />
          </div>

          {/* Desktop & Large Screens (md+): Same style as Courses filters */}
          <div
            role="region"
            aria-label="Filtres de la banque QCM"
            className="hidden md:flex flex-wrap items-center justify-end gap-x-[var(--space-4)] xl:gap-x-[var(--space-5)] gap-y-1.5 ml-auto"
          >
            {renderFilterOptions()}
          </div>

          {/* Mobile (< md): Horizontally scrollable options with scroll arrow reminder */}
          <div className="relative md:hidden flex items-center">
            {canScrollLeft && (
              <button
                type="button"
                aria-label="Faire défiler les filtres vers la gauche"
                onClick={() =>
                  scrollContainerRef.current?.scrollBy({ left: -120, behavior: 'smooth' })
                }
                className="absolute left-0 z-10 inline-flex items-center justify-center h-7 w-6 bg-gradient-to-r from-surface-canvas via-surface-canvas/90 to-transparent text-brand-azure cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" strokeWidth={2} />
              </button>
            )}

            <div
              ref={scrollContainerRef}
              onScroll={updateScrollArrows}
              className="flex items-center gap-5 overflow-x-auto no-scrollbar w-full pr-8 pl-1"
            >
              {renderFilterOptions()}
            </div>

            {canScrollRight && (
              <button
                type="button"
                aria-label="Faire défiler les filtres vers la droite"
                onClick={() =>
                  scrollContainerRef.current?.scrollBy({ left: 120, behavior: 'smooth' })
                }
                className="absolute right-0 z-10 inline-flex items-center justify-end h-7 w-8 bg-gradient-to-l from-surface-canvas via-surface-canvas/90 to-transparent text-brand-azure cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" strokeWidth={2} />
              </button>
            )}
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-[var(--space-5)]">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-[220px] rounded-[var(--radius-md)] bg-surface-primary animate-pulse border border-line-subtle"
            />
          ))}
        </div>
      ) : error ? (
        <Alert
          variant="danger"
          title="Erreur de chargement"
          action={
            <Button
              variant="outline"
              size="sm"
              leftIcon={<RefreshCw className="h-4 w-4" />}
              onClick={() => void loadQuizzes()}
            >
              Réessayer
            </Button>
          }
        >
          {error}
        </Alert>
      ) : quizzes.length === 0 ? (
        <Card variant="layered" padding="lg" className="text-center">
          <ClipboardCheck
            className="h-9 w-9 text-brand-azure mx-auto mb-[var(--space-3)]"
            strokeWidth={1.75}
          />
          <h2 className="text-lg font-bold text-ink-primary">
            Aucun QCM ne correspond à votre recherche
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Réinitialisez les filtres pour afficher toutes les séries disponibles.
          </p>
          <div className="mt-[var(--space-4)]">
            <Button
              variant="primary"
              size="sm"
              leftIcon={<RotateCcw className="h-4 w-4" />}
              onClick={resetFilters}
            >
              Tout afficher
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-[var(--space-5)]">
          {quizzes.map((quiz) => (
            <Card
              key={quiz.id}
              variant="interactive"
              padding="md"
              className="flex flex-col justify-between gap-[var(--space-4)]"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-[var(--space-3)]">
                  <span className="text-xs font-medium text-ink-muted">
                    {quiz.specialty} · {quiz.academicYear}
                  </span>
                  <Badge variant={DIFFICULTY_VARIANTS[quiz.difficulty]}>
                    {quiz.difficulty}
                  </Badge>
                </div>

                <h2 className="text-lg font-bold text-ink-primary leading-snug">
                  {quiz.title}
                </h2>
                <p className="mt-[var(--space-2)] text-sm text-ink-secondary leading-relaxed">
                  {quiz.description}
                </p>
              </div>

              <div className="pt-[var(--space-4)] border-t border-line-subtle flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-[var(--space-3)] text-xs text-ink-muted font-mono tabular-nums">
                  <span>{quiz.questionsCount} questions</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {quiz.estimatedMinutes} min
                  </span>
                  {quiz.lastAttempt && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-bold text-brand-azure">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Dernier score : {quiz.lastAttempt.percentage}%
                      </span>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {isTeacher && (
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<Pencil className="h-3.5 w-3.5" />}
                      onClick={() => navigate(`/teach/quizzes?edit=${quiz.id}`)}
                    >
                      Modifier
                    </Button>
                  )}
                  <Button
                    variant="primary"
                    size="sm"
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                    onClick={() => navigate(`/qcm/${quiz.id}`)}
                  >
                    {quiz.lastAttempt ? 'Refaire le QCM' : 'Lancer le QCM'}
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </StudentShell>
  );
};

export default QuizBankPage;
