'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from '@/i18n/navigation';
import {
  ArrowCounterClockwiseIcon,
  ArrowRightIcon,
  ArrowsClockwiseIcon,
  CheckCircleIcon,
  ClockIcon,
  ExamIcon,
  MagnifyingGlassIcon,
  PencilSimpleIcon,
  PlusIcon,
} from '@phosphor-icons/react';
import {
  StudentFilterDropdown,
  StudentFilterResetButton,
  StudentShell,
} from '@/components/layout';
import { QuizRunnerPage } from './QuizRunnerPage';
import { Alert, Badge, Button, Card, Input } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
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



export interface QuizBankPageProps {
  selectedQuizId?: string;
}

export const QuizBankPage: React.FC<QuizBankPageProps> = ({
  selectedQuizId: selectedQuizIdProp,
}) => {
  const params = useParams<{ id?: string }>();
  const activeQuizId = selectedQuizIdProp || params.id;
  const hasSelection = Boolean(activeQuizId);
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

  useEffect(() => {
    void getQuizFilterOptions().then((opts) => {
      setSpecialties(opts.specialties);
      setAcademicYears(opts.academicYears);
      setDifficulties(opts.difficulties);
    });
  }, []);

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
      <StudentFilterDropdown
        label="Spécialité"
        activeValue={filters.specialty}
        isActive={Boolean(filters.specialty && filters.specialty !== 'all')}
        options={[
          { value: 'all', label: 'Toutes les spécialités' },
          ...specialties.map((s) => ({ value: s, label: s })),
        ]}
        onSelect={(value) => setFilters((prev) => ({ ...prev, specialty: value }))}
      />

      <StudentFilterDropdown
        label="Année"
        activeValue={filters.academicYear}
        isActive={Boolean(filters.academicYear && filters.academicYear !== 'all')}
        options={[
          { value: 'all', label: 'Toutes les années' },
          ...academicYears.map((y) => ({ value: y, label: y })),
        ]}
        onSelect={(value) => setFilters((prev) => ({ ...prev, academicYear: value }))}
      />

      <StudentFilterDropdown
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

      <StudentFilterDropdown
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

      <StudentFilterResetButton onClick={resetFilters} hasActiveFilters={hasActiveFilters} />
    </>
  );

  const quizFilterBar = (
    <div className="flex flex-col gap-2.5">
      {hasSelection && (
        <h2 className="text-base font-bold text-brand-navy">QCM</h2>
      )}

      {/* Search */}
      <div className="w-full">
        <Input
          placeholder="Rechercher un QCM par thème, spécialité..."
          value={filters.search || ''}
          onChange={(e) =>
            setFilters((prev) => ({ ...prev, search: e.target.value }))
          }
          leftIcon={<MagnifyingGlassIcon className="h-4 w-4" />}
          aria-label="Rechercher un QCM"
        />
      </div>

      {/* Filters row — scrollable on mobile, inline on desktop */}
      <div
        role="region"
        aria-label="Filtres de la banque QCM"
        className="no-scrollbar flex items-center gap-2 overflow-x-auto whitespace-nowrap touch-pan-x"
      >
        {renderFilterOptions()}
      </div>
    </div>
  );

  return (
    <StudentShell
      fullHeightContent={hasSelection}
      detailPanel={
        activeQuizId ? (
          <QuizRunnerPage
            embedded
            quizIdProp={activeQuizId}
          />
        ) : undefined
      }
      onCloseDetail={() => navigate('/qcm')}
      title={hasSelection ? undefined : 'Banque QCM & Entraînement'}
      subtitle={
        hasSelection
          ? undefined
          : 'Séries de questions cliniques corrigées et commentées par nos enseignants.'
      }
      filterBar={quizFilterBar}
      headerAction={
        isTeacher ? (
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="primary"
              size="md"
              leftIcon={<PlusIcon className="h-4 w-4" />}
              onClick={() => navigate('/teach/quizzes?new=1')}
            >
              Créer un QCM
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
      <div className="flex flex-col gap-4">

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
              leftIcon={<ArrowsClockwiseIcon className="h-4 w-4" />}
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
          <ExamIcon
            className="h-9 w-9 text-brand-azure mx-auto mb-[var(--space-3)]"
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
              leftIcon={<ArrowCounterClockwiseIcon className="h-4 w-4" />}
              onClick={resetFilters}
            >
              Tout afficher
            </Button>
          </div>
        </Card>
      ) : (
        <div
          className={
            hasSelection
              ? 'flex flex-col divide-y divide-line-subtle'
              : 'grid grid-cols-1 md:grid-cols-2 gap-[var(--space-5)]'
          }
        >
          {quizzes.map((quiz) => {
            const isSelected = quiz.id === activeQuizId;
            if (hasSelection) {
              return (
                <button
                  key={quiz.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => navigate(`/qcm/${quiz.id}`)}
                  className={[
                    'group w-full text-left rtl:text-right p-3 rounded-[var(--radius-lg)] origami-transition cursor-pointer flex flex-col gap-1.5',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-azure',
                    isSelected
                      ? 'bg-white/30 shadow-xs'
                      : 'bg-transparent hover:bg-white/30',
                  ].join(' ')}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-ink-muted truncate">
                      {quiz.specialty} · {quiz.academicYear}
                    </span>
                    <Badge variant={DIFFICULTY_VARIANTS[quiz.difficulty]}>
                      {quiz.difficulty}
                    </Badge>
                  </div>

                  <h3
                    className={[
                      'text-xs font-bold leading-snug line-clamp-2 transition-colors',
                      isSelected ? 'text-brand-navy' : 'text-ink-primary group-hover:text-brand-azure',
                    ].join(' ')}
                  >
                    {quiz.title}
                  </h3>

                  <div className="flex items-center gap-2 text-[10px] text-ink-muted font-mono tabular-nums">
                    <span>{quiz.questionsCount} questions</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-brand-azure">
                      <ClockIcon className="h-3 w-3" />
                      {quiz.timeLimitMinutes || quiz.estimatedMinutes} min
                    </span>
                    {quiz.lastAttempt && (
                      <span className="font-semibold text-brand-azure">
                        · {quiz.lastAttempt.percentage}%
                      </span>
                    )}
                  </div>
                </button>
              );
            }

            return (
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
                    <span className="inline-flex items-center gap-1 font-semibold text-brand-navy">
                      <ClockIcon className="h-3.5 w-3.5 text-brand-azure" aria-hidden="true" />
                      {quiz.timeLimitMinutes || quiz.estimatedMinutes} min chronométré
                    </span>
                    {quiz.lastAttempt && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 font-bold text-brand-azure">
                          <CheckCircleIcon className="h-3.5 w-3.5" aria-hidden="true" />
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
                        leftIcon={<PencilSimpleIcon className="h-3.5 w-3.5" />}
                        onClick={() => navigate(`/teach/quizzes?edit=${quiz.id}`)}
                      >
                        Modifier
                      </Button>
                    )}
                    <Button
                      variant="primary"
                      size="sm"
                      rightIcon={<ArrowRightIcon className="h-4 w-4" />}
                      onClick={() => navigate(`/qcm/${quiz.id}`)}
                    >
                      {quiz.lastAttempt ? 'Refaire le QCM' : 'Lancer le QCM'}
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
      </div>
    </StudentShell>
  );
};

export default QuizBankPage;
