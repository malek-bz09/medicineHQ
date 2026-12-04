'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowCounterClockwiseIcon,
  ArrowRightIcon,
  ArrowsClockwiseIcon,
  CalendarBlankIcon,
  FirstAidKitIcon,
  MagnifyingGlassIcon,
  MapPinIcon,
  PlusIcon,
  StethoscopeIcon,
} from '@phosphor-icons/react';
import { StudentShell } from '@/components/layout';
import {
  Alert,
  Badge,
  Button,
  Card,
  FilterBar,
  FilterDropdown,
  FilterResetButton,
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

const STRINGS = {
  fr: {
    publishOpportunity: 'Publier une opportunité',
    retry: 'Réessayer',
    emptyTitle: 'Aucune opportunité dans cette catégorie',
    emptyHint: 'Modifiez vos critères ou publiez la première annonce pour votre promotion.',
    showAll: 'Tout afficher',
    by: 'Par',
    closes: 'Clôture :',
    details: 'Détails',
    dialogDescription:
      'Partagez un stage hospitalier, un projet de recherche, du tutorat ECOS ou un congrès avec la communauté étudiante.',
    cancel: 'Annuler',
    submit: 'Publier l’opportunité',
  },
  ar: {
    publishOpportunity: 'نشر فرصة',
    retry: 'إعادة المحاولة',
    emptyTitle: 'لا توجد فرص في هذه الفئة',
    emptyHint: 'عدّل معاييرك أو انشر أول إعلان لدفعتك.',
    showAll: 'عرض الكل',
    by: 'بواسطة',
    closes: 'الإغلاق:',
    details: 'التفاصيل',
    dialogDescription:
      'شارك تدريباً استشفائياً أو مشروع بحث أو تأطيراً لـ ECOS أو مؤتمراً مع مجتمع الطلبة.',
    cancel: 'إلغاء',
    submit: 'نشر الفرصة',
  },
} as const;

type PostOpportunityFormValues = z.infer<typeof postOpportunitySchema>;

export const OpportunitiesPage: React.FC = () => {
  const { user } = useAuth();
  const tx = STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [filters, setFilters] = useState<OpportunityFilters>(DEFAULT_FILTERS);
  const [types, setTypes] = useState<OpportunityType[]>([]);
  const [specialties, setSpecialties] = useState<string[]>([]);
  // The filters the last completed request was made with, and its error.
  // Loading is derived: true until a response for the current filters lands.
  const [fetchState, setFetchState] = useState<{
    filters: OpportunityFilters | null;
    error: string | null;
  }>({ filters: null, error: null });
  const [isRefetching, setIsRefetching] = useState(false);
  const isLoading = fetchState.filters !== filters || isRefetching;
  const error = isLoading ? null : fetchState.error;

  const [postDialogOpen, setPostDialogOpen] = useState(false);
  const [postError, setPostError] = useState<string | null>(null);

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

  const loadFilterOptions = useCallback(
    () =>
      getOpportunityFilterOptions().then((opts) => {
        setTypes(opts.types);
        setSpecialties(opts.specialties);
      }),
    []
  );

  useEffect(() => {
    void loadFilterOptions();
  }, [loadFilterOptions]);

  const fetchOpportunities = useCallback(
    () =>
      getOpportunities(filters)
        .then((list) => {
          setOpportunities(list);
          setFetchState({ filters, error: null });
        })
        .catch((err: unknown) => {
          setFetchState({
            filters,
            error:
              err instanceof Error
                ? err.message
                : 'Impossible de charger les opportunités.',
          });
        })
        .finally(() => {
          setIsRefetching(false);
        }),
    [filters]
  );

  const loadOpportunities = useCallback(async () => {
    setIsRefetching(true);
    await fetchOpportunities();
  }, [fetchOpportunities]);

  useEffect(() => {
    void fetchOpportunities();
  }, [fetchOpportunities]);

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
      <FilterDropdown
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

      <FilterDropdown
        label="Spécialité"
        activeValue={filters.specialty}
        isActive={Boolean(filters.specialty && filters.specialty !== 'all')}
        options={[
          { value: 'all', label: 'Toutes les spécialités' },
          ...specialties.map((s) => ({ value: s, label: s })),
        ]}
        onSelect={(value) => setFilters((prev) => ({ ...prev, specialty: value }))}
      />

      <FilterDropdown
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

      <FilterResetButton onClick={resetFilters} hasActiveFilters={hasActiveFilters} />
    </>
  );

  const opportunitiesFilterBar = (
    <FilterBar
      navLabel="Filtres des opportunités"
      search={
        <Input
          placeholder="Rechercher par établissement, spécialité, ville..."
          value={filters.search || ''}
          onChange={(e) =>
            setFilters((prev) => ({ ...prev, search: e.target.value }))
          }
          leftIcon={<MagnifyingGlassIcon className="h-4 w-4" />}
          aria-label="Rechercher une opportunité"
        />
      }
    >
      {renderFilterOptions()}
    </FilterBar>
  );

  return (
    <StudentShell
      title="Opportunités académiques & cliniques"
      subtitle="Parcourez les stages hospitaliers, projets de recherche, tutorats ECOS et congrès ouverts aux étudiants."
      filterBar={opportunitiesFilterBar}
      headerAction={
        <Button
          variant="primary"
          size="md"
          leftIcon={<PlusIcon className="h-4 w-4" />}
          onClick={() => setPostDialogOpen(true)}
        >
          {tx.publishOpportunity}
        </Button>
      }
    >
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
              leftIcon={<ArrowsClockwiseIcon className="h-4 w-4" />}
              onClick={() => void loadOpportunities()}
            >
              {tx.retry}
            </Button>
          }
        >
          {error}
        </Alert>
      ) : opportunities.length === 0 ? (
        <Card variant="layered" padding="lg" className="text-center">
          <FirstAidKitIcon
            className="h-9 w-9 text-brand-azure mx-auto mb-[var(--space-3)]"
          />
          <h2 className="text-lg font-bold text-ink-primary">
            {tx.emptyTitle}
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            {tx.emptyHint}
          </p>
          <div className="mt-[var(--space-4)] flex flex-wrap items-center justify-center gap-3">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<ArrowCounterClockwiseIcon className="h-4 w-4" />}
              onClick={resetFilters}
            >
              {tx.showAll}
            </Button>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<PlusIcon className="h-4 w-4" />}
              onClick={() => setPostDialogOpen(true)}
            >
              {tx.publishOpportunity}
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
                    <Badge variant="info" icon={<FirstAidKitIcon className="h-3 w-3" />}>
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
                      <StethoscopeIcon className="h-3.5 w-3.5 text-brand-azure" />
                      {opp.specialty}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPinIcon className="h-3.5 w-3.5" />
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
                      {tx.by} {opp.authorName} ·{' '}
                      {opp.authorRole === 'teacher' ? 'Enseignant' : 'Étudiant'}
                    </span>
                    {opp.deadline && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <CalendarBlankIcon className="h-3 w-3" />
                          {tx.closes} {opp.deadline}
                        </span>
                      </>
                    )}
                  </div>

                  <span className="inline-flex items-center gap-1 font-semibold text-brand-azure shrink-0">
                    <span>{tx.details}</span>
                    <ArrowRightIcon className="h-3.5 w-3.5" />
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
            <DialogTitle>{tx.publishOpportunity}</DialogTitle>
            <DialogDescription>
              {tx.dialogDescription}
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
                {tx.cancel}
              </Button>
              <Button type="submit" variant="primary" isLoading={isSubmitting}>
                {tx.submit}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </StudentShell>
  );
};

export default OpportunitiesPage;
