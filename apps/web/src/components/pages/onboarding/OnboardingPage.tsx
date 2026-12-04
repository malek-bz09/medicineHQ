'use client';

import React, { useState } from 'react';
import { useLocale } from 'next-intl';
import { useNavigate } from '@/i18n/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  GraduationCapIcon,
  SealCheckIcon,
  UserCircleIcon,
} from '@phosphor-icons/react';
import { DashboardLayout } from '@/components/layout';
import {
  Alert,
  Badge,
  Button,
  Card,
  FileUpload,
  Input,
  Select,
  Textarea,
} from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { ApiError } from '@/services/apiClient';
import {
  ACADEMIC_LEVELS_STUDENT,
  ACADEMIC_LEVELS_TEACHER,
  MEDICAL_SPECIALTIES,
  MEDICAL_UNIVERSITIES,
} from '@/services/mocks/mockData';
import { onboardingService } from '@/services/onboardingService';
import type { UploadedDocumentMeta } from '@/types';

const onboardingSchema = z.object({
  firstName: z.string().min(2, 'Le prénom est requis (2 caractères minimum).'),
  lastName: z.string().min(2, 'Le nom est requis (2 caractères minimum).'),
  phone: z
    .string()
    .min(8, 'Veuillez saisir un numéro de téléphone valide.')
    .max(20, 'Numéro trop long.'),
  city: z.string().min(2, 'Veuillez indiquer votre ville.'),
  university: z.string().min(2, 'Veuillez sélectionner votre université.'),
  faculty: z.string().min(3, 'Veuillez préciser votre faculté ou CHU de rattachement.'),
  academicLevel: z.string().min(2, 'Veuillez sélectionner votre niveau ou titre.'),
  specialty: z.string().min(2, 'Veuillez sélectionner une spécialité.'),
  registrationNumber: z
    .string()
    .min(3, 'Veuillez saisir votre numéro étudiant, RPPS ou matricule.'),
  motivation: z.string().max(400, 'Maximum 400 caractères.').optional(),
});

type OnboardingFormValues = z.infer<typeof onboardingSchema>;

const STEPS = [
  { id: 1, title: 'Informations personnelles', icon: UserCircleIcon },
  { id: 2, title: 'Université & Spécialité', icon: GraduationCapIcon },
  { id: 3, title: 'Justificatifs officiels', icon: SealCheckIcon },
] as const;

const STRINGS = {
  fr: {
    stepLabel: (id: number) => `Étape ${id}/3`,
    resubmit:
      'Mettez à jour vos informations et déposez un justificatif lisible et à jour pour que notre équipe réexamine votre demande.',
    step1Title: '01. Informations personnelles',
    step1Subtitle: 'Ces informations figurent sur votre attestation de profil MedHQ.',
    continueUniversity: 'Continuer vers l’université',
    step2Title: '02. Rattachement universitaire & spécialité',
    step2Subtitle: 'Permet d’adapter les modules de cours et de vérifier votre établissement.',
    back: 'Retour',
    continueDocuments: 'Continuer vers les justificatifs',
    step3Title: '03. Justificatifs & Vérification',
    summaryTitle: 'Récapitulatif de votre demande',
    identity: 'Identité :',
    university: 'Université :',
    level: 'Niveau / Titre :',
    specialty: 'Spécialité :',
    submit: 'Soumettre mon dossier',
  },
  ar: {
    stepLabel: (id: number) => `الخطوة ${id}/3`,
    resubmit:
      'حدّث معلوماتك وأرفق وثيقة ثبوتية واضحة ومحدّثة حتى يعيد فريقنا دراسة طلبك.',
    step1Title: '01. المعلومات الشخصية',
    step1Subtitle: 'تظهر هذه المعلومات في شهادة ملفك الشخصي على MedHQ.',
    continueUniversity: 'المتابعة نحو الجامعة',
    step2Title: '02. الانتماء الجامعي والتخصص',
    step2Subtitle: 'يسمح بتكييف وحدات الدروس والتحقق من مؤسستك.',
    back: 'رجوع',
    continueDocuments: 'المتابعة نحو الوثائق الثبوتية',
    step3Title: '03. الوثائق الثبوتية والتحقق',
    summaryTitle: 'ملخص طلبك',
    identity: 'الهوية:',
    university: 'الجامعة:',
    level: 'المستوى / الصفة:',
    specialty: 'التخصص:',
    submit: 'إرسال ملفي',
  },
} as const;

export const OnboardingPage: React.FC = () => {
  const s = STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [documents, setDocuments] = useState<UploadedDocumentMeta[]>([]);
  const [docError, setDocError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const isTeacher = user?.role === 'teacher';
  const levelOptions = isTeacher ? ACADEMIC_LEVELS_TEACHER : ACADEMIC_LEVELS_STUDENT;

  const {
    register,
    handleSubmit,
    trigger,
    getValues,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<OnboardingFormValues>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      firstName: user?.firstName || '',
      lastName: user?.lastName || '',
      phone: '',
      city: '',
      university: user?.university || MEDICAL_UNIVERSITIES[0],
      faculty: '',
      academicLevel: user?.academicLevel || levelOptions[0],
      specialty: user?.specialty || MEDICAL_SPECIALTIES[0],
      registrationNumber: '',
      motivation: '',
    },
  });

  const handleNextStep = async () => {
    setServerError(null);
    if (step === 1) {
      const valid = await trigger(['firstName', 'lastName', 'phone', 'city']);
      if (valid) setStep(2);
    } else if (step === 2) {
      const valid = await trigger([
        'university',
        'faculty',
        'academicLevel',
        'specialty',
        'registrationNumber',
        'motivation',
      ]);
      if (valid) setStep(3);
    }
  };

  const handleFilesSelected = async (files: File[]) => {
    setDocError(null);
    setIsUploading(true);
    try {
      const category = isTeacher ? 'teaching_credential' : 'student_card';
      const uploaded = await Promise.all(
        files.map((file) => onboardingService.uploadDocument(file, category))
      );
      setDocuments((prev) => [...prev, ...uploaded]);
    } catch (err) {
      setDocError(
        err instanceof Error
          ? err.message
          : 'Erreur lors du téléversement du document.'
      );
    } finally {
      setIsUploading(false);
    }
  };

  const onSubmit = async (values: OnboardingFormValues) => {
    setServerError(null);
    setDocError(null);

    if (documents.length === 0) {
      setDocError(
        isTeacher
          ? 'Veuillez joindre un justificatif de votre statut d’enseignant ou praticien.'
          : 'Veuillez joindre votre carte étudiante ou certificat de scolarité en cours.'
      );
      return;
    }

    try {
      const res = await onboardingService.submitOnboarding({
        firstName: values.firstName,
        lastName: values.lastName,
        phone: values.phone,
        city: values.city,
        university: values.university,
        faculty: values.faculty,
        academicLevel: values.academicLevel,
        specialty: values.specialty,
        registrationNumber: values.registrationNumber,
        motivation: values.motivation,
        documents,
      });

      updateUser(res.user);
      navigate('/onboarding/pending', { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fieldErrors) {
          Object.entries(err.fieldErrors).forEach(([field, msg]) => {
            if (field === 'documents') {
              setDocError(msg);
            } else {
              setError(field as keyof OnboardingFormValues, {
                type: 'server',
                message: msg,
              });
            }
          });
        }
        setServerError(err.message);
      } else {
        setServerError('Impossible de soumettre votre dossier pour le moment.');
      }
    }
  };

  const summary = getValues();

  return (
    <DashboardLayout
      title="Finalisation de votre profil universitaire"
      subtitle="Complétez ces 3 étapes pour faire valider votre accès académique sur MedHQ."
    >
      <div className="max-w-3xl mx-auto flex flex-col gap-[var(--space-6)]">
        {/* Stepper Progress Bar */}
        <Card variant="default" padding="sm">
          <ol className="grid grid-cols-1 sm:grid-cols-3 gap-[var(--space-3)]" aria-label="Étapes d’inscription">
            {STEPS.map((item) => {
              const Icon = item.icon;
              const isCompleted = step > item.id;
              const isCurrent = step === item.id;

              return (
                <li
                  key={item.id}
                  className={[
                    'flex items-center gap-[var(--space-3)] p-[var(--space-3)] rounded-[var(--radius-sm)] border origami-transition',
                    isCurrent
                      ? 'bg-surface-secondary border-brand-azure'
                      : isCompleted
                        ? 'bg-surface-canvas border-line-subtle'
                        : 'bg-surface-primary border-transparent opacity-70',
                  ].join(' ')}
                >
                  <span
                    className={[
                      'inline-flex items-center justify-center shrink-0',
                      isCurrent || isCompleted ? 'text-brand-azure' : 'text-ink-muted',
                    ].join(' ')}
                  >
                    {isCompleted ? (
                      <CheckIcon className="h-5 w-5" aria-hidden="true" />
                    ) : (
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-ink-muted tabular-nums">
                      {s.stepLabel(item.id)}
                    </p>
                    <p className="text-sm font-semibold text-ink-primary truncate">
                      {item.title}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </Card>

        {/* Form Card */}
        <Card variant="folded" padding="lg">
          {user?.status === 'refused' && (
            <Alert variant="warning" title="Nouvelle soumission de dossier" className="mb-[var(--space-5)]">
              {s.resubmit}
            </Alert>
          )}

          {serverError && (
            <Alert variant="danger" title="Erreur de soumission" className="mb-[var(--space-5)]">
              {serverError}
            </Alert>
          )}

          <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} noValidate>
            {/* STEP 1: PERSONAL INFO */}
            {step === 1 && (
              <div className="flex flex-col gap-[var(--space-5)]">
                <div className="flex items-center justify-between gap-2 pb-[var(--space-3)] border-b border-line-subtle">
                  <div>
                    <h2 className="text-xl font-bold text-ink-primary">
                      {s.step1Title}
                    </h2>
                    <p className="text-sm text-ink-muted">
                      {s.step1Subtitle}
                    </p>
                  </div>
                  <Badge variant="info">
                    {isTeacher ? 'Profil Enseignant' : 'Profil Étudiant'}
                  </Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-[var(--space-4)]">
                  <Input
                    label="Prénom"
                    required
                    error={errors.firstName?.message}
                    {...register('firstName')}
                  />
                  <Input
                    label="Nom"
                    required
                    error={errors.lastName?.message}
                    {...register('lastName')}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-[var(--space-4)]">
                  <Input
                    label="Téléphone"
                    type="tel"
                    placeholder="+33 6 12 34 56 78"
                    required
                    error={errors.phone?.message}
                    {...register('phone')}
                  />
                  <Input
                    label="Ville"
                    placeholder="Ex. Lyon, Paris, Rabat..."
                    required
                    error={errors.city?.message}
                    {...register('city')}
                  />
                </div>

                <div className="pt-[var(--space-4)] border-t border-line-subtle flex justify-end">
                  <Button
                    type="button"
                    variant="primary"
                    size="md"
                    rightIcon={<ArrowRightIcon className="h-4 w-4" />}
                    onClick={() => void handleNextStep()}
                  >
                    {s.continueUniversity}
                  </Button>
                </div>
              </div>
            )}

            {/* STEP 2: UNIVERSITY & SPECIALTY */}
            {step === 2 && (
              <div className="flex flex-col gap-[var(--space-5)]">
                <div className="pb-[var(--space-3)] border-b border-line-subtle">
                  <h2 className="text-xl font-bold text-ink-primary">
                    {s.step2Title}
                  </h2>
                  <p className="text-sm text-ink-muted">
                    {s.step2Subtitle}
                  </p>
                </div>

                <Select
                  label="Université"
                  required
                  error={errors.university?.message}
                  options={MEDICAL_UNIVERSITIES.map((u) => ({ value: u, label: u }))}
                  {...register('university')}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-[var(--space-4)]">
                  <Input
                    label="Faculté / CHU de rattachement"
                    placeholder="Ex. UFR Médecine Lyon Est"
                    required
                    error={errors.faculty?.message}
                    {...register('faculty')}
                  />
                  <Select
                    label={isTeacher ? 'Grade / Fonction académique' : 'Année / Niveau d’études'}
                    required
                    error={errors.academicLevel?.message}
                    options={levelOptions.map((lvl) => ({ value: lvl, label: lvl }))}
                    {...register('academicLevel')}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-[var(--space-4)]">
                  <Select
                    label={isTeacher ? 'Spécialité enseignée' : 'Spécialité d’intérêt principal'}
                    required
                    error={errors.specialty?.message}
                    options={MEDICAL_SPECIALTIES.map((spec) => ({ value: spec, label: spec }))}
                    {...register('specialty')}
                  />
                  <Input
                    label={isTeacher ? 'Numéro RPPS / Matricule CHU' : 'Numéro carte étudiante'}
                    placeholder={isTeacher ? 'Ex. 10104589214' : 'Ex. ETU-2026-4812'}
                    required
                    error={errors.registrationNumber?.message}
                    {...register('registrationNumber')}
                  />
                </div>

                <Textarea
                  label={
                    isTeacher
                      ? 'Présentation de votre parcours d’enseignement (optionnel)'
                      : 'Objectifs d’apprentissage sur MedHQ (optionnel)'
                  }
                  placeholder="Partagez brièvement vos matières ou objectifs pour la communauté..."
                  rows={3}
                  error={errors.motivation?.message}
                  {...register('motivation')}
                />

                <div className="pt-[var(--space-4)] border-t border-line-subtle flex items-center justify-between gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    leftIcon={<ArrowLeftIcon className="h-4 w-4" />}
                    onClick={() => setStep(1)}
                  >
                    {s.back}
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    rightIcon={<ArrowRightIcon className="h-4 w-4" />}
                    onClick={() => void handleNextStep()}
                  >
                    {s.continueDocuments}
                  </Button>
                </div>
              </div>
            )}

            {/* STEP 3: DOCUMENT UPLOAD & SUMMARY */}
            {step === 3 && (
              <div className="flex flex-col gap-[var(--space-5)]">
                <div className="pb-[var(--space-3)] border-b border-line-subtle">
                  <h2 className="text-xl font-bold text-ink-primary">
                    {s.step3Title}
                  </h2>
                  <p className="text-sm text-ink-muted">
                    {isTeacher
                      ? 'Déposez une attestation d’enseignement universitaire, carte professionnelle ou arrêté de nomination.'
                      : 'Déposez votre carte étudiante de l’année en cours ou un certificat de scolarité lisible.'}
                  </p>
                </div>

                <FileUpload
                  label="Documents justificatifs"
                  required
                  files={documents}
                  isUploading={isUploading}
                  error={docError || undefined}
                  helperText="Vos documents sont consultés uniquement par l’équipe d’administration MedHQ."
                  onFilesSelected={handleFilesSelected}
                  onRemoveFile={(id) =>
                    setDocuments((prev) => prev.filter((doc) => doc.id !== id))
                  }
                />

                {/* Clean Summary Layer */}
                <Card variant="layered" padding="md">
                  <p className="text-xs font-semibold text-ink-muted mb-[var(--space-2)]">
                    {s.summaryTitle}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-[var(--space-3)] text-sm">
                    <div>
                      <span className="text-ink-muted">{s.identity}</span>{' '}
                      <span className="font-semibold text-ink-primary">
                        {summary.firstName} {summary.lastName}
                      </span>
                    </div>
                    <div>
                      <span className="text-ink-muted">{s.university}</span>{' '}
                      <span className="font-semibold text-ink-primary">{summary.university}</span>
                    </div>
                    <div>
                      <span className="text-ink-muted">{s.level}</span>{' '}
                      <span className="font-semibold text-ink-primary">
                        {summary.academicLevel}
                      </span>
                    </div>
                    <div>
                      <span className="text-ink-muted">{s.specialty}</span>{' '}
                      <span className="font-semibold text-ink-primary">{summary.specialty}</span>
                    </div>
                  </div>
                </Card>

                <div className="pt-[var(--space-4)] border-t border-line-subtle flex flex-wrap items-center justify-between gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    leftIcon={<ArrowLeftIcon className="h-4 w-4" />}
                    onClick={() => setStep(2)}
                    disabled={isSubmitting}
                  >
                    {s.back}
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    isLoading={isSubmitting}
                    disabled={isUploading}
                  >
                    {s.submit}
                  </Button>
                </div>
              </div>
            )}
          </form>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default OnboardingPage;
