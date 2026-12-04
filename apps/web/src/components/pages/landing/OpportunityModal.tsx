'use client';

import React from 'react';
import { useLocale } from 'next-intl';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Alert, Button, Input, Modal, Select, Textarea } from '@/components/ui';
import { landingService } from '@/services/landingService';
import { MEDICAL_SPECIALTIES } from '@/services/mocks/mockData';
import type { Opportunity } from '@/types';

const opportunitySchema = z.object({
  title: z
    .string()
    .min(6, 'Le titre doit contenir au moins 6 caractères.')
    .max(120, 'Le titre ne doit pas dépasser 120 caractères.'),
  type: z.enum(['stage', 'recherche', 'mentorat', 'congres'], {
    message: 'Veuillez sélectionner un type d’opportunité.',
  }),
  organization: z
    .string()
    .min(3, 'Veuillez indiquer l’établissement ou le service.'),
  location: z.string().min(2, 'Veuillez indiquer la ville ou le format.'),
  specialty: z.string().min(2, 'Veuillez choisir une spécialité.'),
  authorName: z.string().min(2, 'Veuillez indiquer votre nom.'),
  authorRole: z.enum(['teacher', 'student']),
  summary: z
    .string()
    .min(20, 'Décrivez l’opportunité en au moins 20 caractères.')
    .max(400, 'La description est limitée à 400 caractères.'),
});

type OpportunityFormValues = z.infer<typeof opportunitySchema>;

interface OpportunityModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultAuthorName?: string;
  defaultAuthorRole?: 'teacher' | 'student';
  onCreated: (created: Opportunity) => void;
}

const STRINGS = {
  fr: { cancel: 'Annuler', publish: 'Publier l’opportunité' },
  ar: { cancel: 'إلغاء', publish: 'نشر الفرصة' },
} as const;

export const OpportunityModal: React.FC<OpportunityModalProps> = ({
  isOpen,
  onClose,
  defaultAuthorName = '',
  defaultAuthorRole = 'teacher',
  onCreated,
}) => {
  const s = STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<OpportunityFormValues>({
    resolver: zodResolver(opportunitySchema),
    defaultValues: {
      title: '',
      type: 'stage',
      organization: '',
      location: '',
      specialty: MEDICAL_SPECIALTIES[0],
      authorName: defaultAuthorName,
      authorRole: defaultAuthorRole,
      summary: '',
    },
  });

  const onSubmit = async (values: OpportunityFormValues) => {
    setSubmitError(null);
    try {
      const created = await landingService.createOpportunity(
        {
          title: values.title,
          type: values.type,
          organization: values.organization,
          location: values.location,
          specialty: values.specialty,
          summary: values.summary,
        },
        values.authorName,
        values.authorRole
      );
      reset();
      onCreated(created);
      onClose();
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Impossible de publier cette opportunité pour le moment.'
      );
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Publier une opportunité académique"
      description="Proposez un stage clinique, un projet de recherche ou un tutorat aux membres de MedHQ."
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>
            {s.cancel}
          </Button>
          <Button
            type="submit"
            form="opportunity-create-form"
            variant="primary"
            isLoading={isSubmitting}
          >
            {s.publish}
          </Button>
        </>
      }
    >
      <form
        id="opportunity-create-form"
        onSubmit={(e) => void handleSubmit(onSubmit)(e)}
        className="flex flex-col gap-[var(--space-4)]"
        noValidate
      >
        {submitError && (
          <Alert variant="danger" title="Erreur de publication">
            {submitError}
          </Alert>
        )}

        <Input
          label="Intitulé de l’opportunité"
          placeholder="Ex. Stage d’initiation en recherche cardiologique"
          required
          error={errors.title?.message}
          {...register('title')}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-[var(--space-4)]">
          <Select
            label="Type"
            required
            error={errors.type?.message}
            options={[
              { value: 'stage', label: 'Stage hospitalier / clinique' },
              { value: 'recherche', label: 'Projet de recherche' },
              { value: 'mentorat', label: 'Tutorat / ECOS' },
              { value: 'congres', label: 'Congrès / Séminaire' },
            ]}
            {...register('type')}
          />
          <Select
            label="Spécialité"
            required
            error={errors.specialty?.message}
            options={MEDICAL_SPECIALTIES.map((spec) => ({
              value: spec,
              label: spec,
            }))}
            {...register('specialty')}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-[var(--space-4)]">
          <Input
            label="Établissement / Service"
            placeholder="Ex. CHU Lyon Sud · Cardiologie"
            required
            error={errors.organization?.message}
            {...register('organization')}
          />
          <Input
            label="Lieu / Modalité"
            placeholder="Ex. Lyon · Présentiel"
            required
            error={errors.location?.message}
            {...register('location')}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-[var(--space-4)]">
          <Input
            label="Publié par"
            placeholder="Ex. Dr. Claire Dubois"
            required
            error={errors.authorName?.message}
            {...register('authorName')}
          />
          <Select
            label="Statut de l’auteur"
            required
            error={errors.authorRole?.message}
            options={[
              { value: 'teacher', label: 'Enseignant / Praticien' },
              { value: 'student', label: 'Étudiant en médecine' },
            ]}
            {...register('authorRole')}
          />
        </div>

        <Textarea
          label="Description concise"
          placeholder="Précisez les objectifs pédagogiques, le niveau requis et les modalités de candidature..."
          required
          rows={3}
          error={errors.summary?.message}
          {...register('summary')}
        />
      </form>
    </Modal>
  );
};

export default OpportunityModal;
