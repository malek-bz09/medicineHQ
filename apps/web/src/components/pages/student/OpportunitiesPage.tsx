'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from '@/i18n/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowRight,
  BriefcaseMedical,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Stethoscope,
} from 'lucide-react';
import { StudentShell } from '@/components/layout';
import {
  Alert,
  Badge,
  Button,
  Card,
  Input,
  Select,
  Textarea,
} from '@/components/ui';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/shadcn/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/shadcn/dropdown-menu';
import { useAuth } from '@/hooks/useAuth';
import {
  createOpportunity,
  getOpportunities,
  getOpportunityFilterOptions,
  type Opportunity,
  type OpportunityFilters,
  type OpportunityType,
} from '@/lib/api';

const OPPORTUNITY_TYPE_LABELS: Record<OpportunityType, string> = {
  stage: 'Stage clinique',
  recherche: 'Recherche',
  mentorat: 'Tutorat & ECOS',
  congres: 'Congrès',
};

const DEFAULT_FILTERS: OpportunityFilters = {
  type: 'all',
  specialty: 'all',
  authorRole: 'all',
  search: '',
};

interface OpportunityFilterDropdownProps {
  label: string;
  activeValue?: string;
  isActive: boolean;
  options: Array<{ value: string; label: string }>;
  onSelect: (value: string) => void;
}

const OpportunityFilterDropdown: React.FC<OpportunityFilterDropdownProps> = ({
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

const postOpportunitySchema = z.object({
  title: z.string().min(6, 'Saisissez un titre clair (6 caractères minimum).'),
  type: z.enum(['stage', 'recherche', 'mentorat', 'congres']),
  organization: z.string().min(3, 'Indiquez l’établissement ou le service.'),
  location: z.string().min(2, 'Indiquez la ville ou le format.'),
  specialty: z.string().min(2, 'Indiquez la spécialité concernée.'),
  deadline: z.string().optional(),
  contactEmail: z
    .string()
    .email('Saisissez une adresse e-mail valide.')
    .optional()
    .or(z.literal('')),
  summary: z.string().min(20, 'Décrivez brièvement l’opportunité (20 caractères min.).'),
});

type PostOpportunityFormValues = z.infer<typeof postOpportunitySchema>;

export const OpportunitiesPage: React.FC = () => {
  const { user } = useAuth();
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [filters, setFilters] = useState<OpportunityFilters>(DEFAULT_FILTERS);
  const [types, setTypes] = useState<OpportunityType[]>([]);
  const [specialties, setSpecialties] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [postDialogOpen, setPostDialogOpen] = useState(false);
  const [postError, setPostError] = useState<string | null>(null);

  // Mobile horizontal scroll state + arrow indicator
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PostOpportunityFormValues>({
    resolver: zodResolver(postOpportunitySchema),
    defaultValues: {
      title: '',
      type: 'stage',
      organization: '',
      location: '',
      specialty: '',
      deadline: '',
      contactEmail: '',
      summary: '',
    },
  });

  const loadFilterOptions = useCallback(async () => {
    const opts = await getOpportunityFilterOptions();
    setTypes(opts.types);
    setSpecialties(opts.specialties);
  }, []);

  useEffect(() => {
    void loadFilterOptions();
  }, [loadFilterOptions]);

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
  }, [updateScrollArrows, types, specialties]);

  const loadOpportunities = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const list = await getOpportunities(filters);
      setOpportunities(list);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Impossible de charger les opportunités.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    void loadOpportunities();
  }, [loadOpportunities]);

  const handleCreateOpportunity = async (values: PostOpportunityFormValues) => {
    setPostError(null);
    try {
      await createOpportunity(
        {
          title: values.title,
          type: values.type,
          organization: values.organization,
          location: values.location,
          specialty: values.specialty,
          summary: values.summary,
          deadline: values.deadline,
          contactEmail: values.contactEmail || undefined,
        },
        {
          name: user ? `${user.firstName} ${user.lastName}` : 'Youssef Mansouri',
          role: user?.role === 'teacher' ? 'teacher' : 'student',
        }
      );
      reset();
      setPostDialogOpen(false);
      await Promise.all([loadOpportunities(), loadFilterOptions()]);
    } catch (err) {
      setPostError(
        err instanceof Error
          ? err.message
          : 'Impossible de publier cette opportunité.'
      );
    }
  };

  const hasActiveFilters =
    Boolean(filters.search?.trim()) ||
    filters.type !== 'all' ||
    filters.specialty !== 'all' ||
    filters.authorRole !== 'all';

  const resetFilters = () => {
    setFilters(DEFAULT_FILTERS);
  };

  const renderFilterOptions = () => (
    <>
      <OpportunityFilterDropdown
        label="Catégorie"
        activeValue={filters.type}
        isActive={Boolean(filters.type && filters.type !== 'all')}
        options={[
          { value: 'all', label: 'Toutes les catégories' },
          ...types.map((t) => ({ value: t, label: OPPORTUNITY_TYPE_LABELS[t] || t })),
        ]}
        onSelect={(value) =>
          setFilters((prev) => ({
            ...prev,
            type: value as OpportunityType | 'all',
          }))
        }
      />

      <OpportunityFilterDropdown
        label="Spécialité"
        activeValue={filters.specialty}
        isActive={Boolean(filters.specialty && filters.specialty !== 'all')}
        options={[
          { value: 'all', label: 'Toutes les spécialités' },
          ...specialties.map((s) => ({ value: s, label: s })),
        ]}
        onSelect={(value) => setFilters((prev) => ({ ...prev, specialty: value }))}
      />

      <OpportunityFilterDropdown
        label="Publié par"
        activeValue={filters.authorRole}
        isActive={Boolean(filters.authorRole && filters.authorRole !== 'all')}
        options={[
          { value: 'all', label: 'Tous les profils' },
          { value: 'teacher', label: 'Enseignant' },
          { value: 'student', label: 'Étudiant' },
        ]}
        onSelect={(value) =>
          setFilters((prev) => ({
            ...prev,
            authorRole: value as 'all' | 'teacher' | 'student',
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
      title="Opportunités académiques & cliniques"
      subtitle="Parcourez les stages hospitaliers, projets de recherche, tutorats ECOS et congrès ouverts aux étudiants."
      headerAction={
        <Button
          variant="primary"
          size="md"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={() => setPostDialogOpen(true)}
        >
          Publier une opportunité
        </Button>
      }
    >
      {/* Sticky Search & Filters Bar — Identical to Courses & QCM Bank */}
      <div className="sticky top-0 md:top-[64px] z-30 bg-surface-canvas/95 backdrop-blur-md py-[var(--space-3)] mb-[var(--space-6)] -mx-[var(--space-4)] px-[var(--space-4)] sm:-mx-[var(--space-6)] sm:px-[var(--space-6)] lg:-mx-[var(--space-8)] lg:px-[var(--space-8)] border-b border-line-subtle">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-[var(--space-3)] md:gap-[var(--space-4)]">
          {/* Search bar in front of filters */}
          <div className="w-full md:w-[230px] lg:w-[290px] xl:w-[340px] shrink-0">
            <Input
              placeholder="Rechercher par établissement, spécialité, ville..."
              value={filters.search || ''}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, search: e.target.value }))
              }
              leftIcon={<Search className="h-4 w-4" strokeWidth={1.75} />}
              aria-label="Rechercher une opportunité"
            />
          </div>

          {/* Desktop & Large Screens (md+): Same style as Courses & QCM Bank filters */}
          <div
            role="region"
            aria-label="Filtres des opportunités"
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
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-[var(--space-5)]">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-[210px] rounded-[var(--radius-md)] bg-surface-primary animate-pulse border border-line-subtle"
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
              onClick={() => void loadOpportunities()}
            >
              Réessayer
            </Button>
          }
        >
          {error}
        </Alert>
      ) : opportunities.length === 0 ? (
        <Card variant="layered" padding="lg" className="text-center">
          <BriefcaseMedical
            className="h-9 w-9 text-brand-azure mx-auto mb-[var(--space-3)]"
            strokeWidth={1.75}
          />
          <h2 className="text-lg font-bold text-ink-primary">
            Aucune opportunité dans cette catégorie
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Modifiez vos critères ou publiez la première annonce pour votre promotion.
          </p>
          <div className="mt-[var(--space-4)] flex flex-wrap items-center justify-center gap-3">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<RotateCcw className="h-4 w-4" />}
              onClick={resetFilters}
            >
              Tout afficher
            </Button>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => setPostDialogOpen(true)}
            >
              Publier une opportunité
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-[var(--space-5)]">
          {opportunities.map((opp) => (
            <Link
              key={opp.id}
              to={`/opportunities/${opp.id}`}
              className="group block h-full focus-visible:rounded-[var(--radius-md)]"
            >
              <Card
                variant="interactive"
                padding="md"
                className="h-full flex flex-col justify-between gap-[var(--space-4)]"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-[var(--space-3)]">
                    <Badge variant="info" icon={<BriefcaseMedical className="h-3 w-3" />}>
                      {OPPORTUNITY_TYPE_LABELS[opp.type]}
                    </Badge>
                    <span className="text-xs text-ink-muted">{opp.publishedAt}</span>
                  </div>

                  <h2 className="text-lg font-bold text-ink-primary leading-snug group-hover:text-brand-azure origami-transition">
                    {opp.title}
                  </h2>

                  <div className="mt-[var(--space-2)] flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
                    <span className="font-medium text-ink-secondary">{opp.organization}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Stethoscope className="h-3.5 w-3.5 text-brand-azure" />
                      {opp.specialty}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {opp.location}
                    </span>
                  </div>

                  <p className="mt-[var(--space-3)] text-sm text-ink-secondary line-clamp-3 leading-relaxed">
                    {opp.summary}
                  </p>
                </div>

                <div className="pt-[var(--space-3)] border-t border-line-subtle flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 text-ink-muted">
                    <span>
                      Par {opp.authorName} ·{' '}
                      {opp.authorRole === 'teacher' ? 'Enseignant' : 'Étudiant'}
                    </span>
                    {opp.deadline && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          Clôture : {opp.deadline}
                        </span>
                      </>
                    )}
                  </div>

                  <span className="inline-flex items-center gap-1 font-semibold text-brand-azure shrink-0">
                    <span>Détails</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}

      {/* Post Opportunity Dialog */}
      <Dialog open={postDialogOpen} onOpenChange={setPostDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Publier une opportunité</DialogTitle>
            <DialogDescription>
              Partagez un stage hospitalier, un projet de recherche, du tutorat ECOS ou un congrès avec la communauté étudiante.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={(e) => void handleSubmit(handleCreateOpportunity)(e)}
            className="flex flex-col gap-[var(--space-4)]"
            noValidate
          >
            {postError && <Alert variant="danger">{postError}</Alert>}

            <Input
              label="Titre de l’annonce"
              placeholder="Ex. Stage d’initiation à la recherche en cardiologie"
              required
              error={errors.title?.message}
              {...register('title')}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-[var(--space-4)]">
              <Select
                label="Catégorie"
                required
                options={[
                  { value: 'stage', label: 'Stage clinique' },
                  { value: 'recherche', label: 'Recherche' },
                  { value: 'mentorat', label: 'Tutorat & ECOS' },
                  { value: 'congres', label: 'Congrès' },
                ]}
                error={errors.type?.message}
                {...register('type')}
              />

              <Input
                label="Spécialité"
                placeholder="Ex. Neurologie"
                required
                error={errors.specialty?.message}
                {...register('specialty')}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-[var(--space-4)]">
              <Input
                label="Établissement / Service"
                placeholder="Ex. CHU de Lyon"
                required
                error={errors.organization?.message}
                {...register('organization')}
              />
              <Input
                label="Lieu ou format"
                placeholder="Ex. Lyon · Présentiel"
                required
                error={errors.location?.message}
                {...register('location')}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-[var(--space-4)]">
              <Input
                label="Date limite (optionnel)"
                placeholder="Ex. 20 Décembre 2026"
                error={errors.deadline?.message}
                {...register('deadline')}
              />
              <Input
                label="E-mail de contact (optionnel)"
                type="email"
                placeholder="contact@chu.fr"
                error={errors.contactEmail?.message}
                {...register('contactEmail')}
              />
            </div>

            <Textarea
              label="Description et prérequis"
              placeholder="Présentez le déroulement, le niveau d’étude requis et les modalités de candidature..."
              required
              error={errors.summary?.message}
              {...register('summary')}
            />

            <div className="pt-[var(--space-2)] flex items-center justify-end gap-[var(--space-3)]">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPostDialogOpen(false)}
              >
                Annuler
              </Button>
              <Button type="submit" variant="primary" isLoading={isSubmitting}>
                Publier l’opportunité
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </StudentShell>
  );
};

export default OpportunitiesPage;
