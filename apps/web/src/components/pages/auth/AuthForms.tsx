'use client';

import React, { useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { Link, useNavigate } from '@/i18n/navigation';
import { useForm, type FieldErrors } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowRightIcon,
  ClockIcon,
  EnvelopeSimpleIcon,
  EyeIcon,
  EyeSlashIcon,
  GraduationCapIcon,
  LockIcon,
  StethoscopeIcon,
} from '@phosphor-icons/react';
import {
  SignupStatusCard,
  SignupStatusOverlay,
  mapAccountStatusToSignupState,
} from '@/components/onboarding/SignupStatusScreen';
import {
  Alert,
  Badge,
  Button,
  Card,
  Checkbox,
  FileUpload,
  Input,
  Select,
  Tabs,
} from '@/components/ui';
import type { UploadedFileItem } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { ApiError, USE_MOCKS } from '@/services/apiClient';
import { authService, getDestinationForAccountStatus } from '@/services/authService';
import {
  ACADEMIC_LEVELS_STUDENT,
  MEDICAL_MAJORS,
  MEDICAL_UNIVERSITIES,
} from '@/services/mocks/mockData';
import type { UploadedDocumentMeta, User } from '@/types';

/* ============================================================================
 * PENDING REGISTRATION CONFIRMATION CARD
 * ============================================================================ */

const REQUIRED_MARK = '*';

const STRINGS = {
  fr: {
    pendingTitle: 'Inscription en attente de validation',
    pendingBadge: 'En attente',
    createAccount: 'Créer un compte',
    registerAs: 'Je m’inscris en tant que',
    studentSectionTitle: 'Cursus universitaire & justificatif étudiant',
    studentSectionSubtitle:
      'Renseignez votre parcours et joignez votre carte d’étudiant pour validation.',
    teacherSectionTitle: 'Spécialité & justificatif d’exercice (Enseignant)',
    teacherSectionSubtitle:
      'Indiquez votre spécialité médicale puis fournissez votre diplôme ou votre numéro de série professionnel.',
    submitRegistration: 'Soumettre mon inscription',
    haveAccount: 'Vous avez déjà un compte ?',
    signIn: 'Se connecter',
    openResetLink: 'Ouvrir le lien de réinitialisation (Mock)',
    sendResetLink: 'Envoyer le lien de réinitialisation',
    backToLogin: 'Retour à la connexion',
  },
  ar: {
    pendingTitle: 'التسجيل في انتظار المصادقة',
    pendingBadge: 'قيد الانتظار',
    createAccount: 'إنشاء حساب',
    registerAs: 'أسجّل بصفتي',
    studentSectionTitle: 'المسار الجامعي والوثيقة الثبوتية للطالب',
    studentSectionSubtitle: 'أدخل مسارك الدراسي وأرفق بطاقة الطالب الخاصة بك للمصادقة.',
    teacherSectionTitle: 'التخصص ووثيقة إثبات المزاولة (أستاذ)',
    teacherSectionSubtitle:
      'حدّد تخصصك الطبي ثم قدّم شهادتك أو رقمك التسلسلي المهني.',
    submitRegistration: 'إرسال طلب التسجيل',
    haveAccount: 'لديك حساب بالفعل؟',
    signIn: 'تسجيل الدخول',
    openResetLink: 'فتح رابط إعادة التعيين (تجريبي)',
    sendResetLink: 'إرسال رابط إعادة التعيين',
    backToLogin: 'العودة إلى تسجيل الدخول',
  },
} as const;

export interface RegistrationPendingCardProps {
  user: User;
  onClose?: () => void;
  onGoToSignIn?: () => void;
}

export const RegistrationPendingCard: React.FC<RegistrationPendingCardProps> = ({ user }) => {
  return (
    <div className="flex justify-center py-2">
      <SignupStatusCard state={mapAccountStatusToSignupState(user.status)} />
    </div>
  );
};

/* ============================================================================
 * SIGN IN FORM
 * ============================================================================ */

const signInSchema = z.object({
  email: z.string().email('Veuillez saisir une adresse e-mail valide.'),
  password: z.string().min(1, 'Veuillez saisir votre mot de passe.'),
});

type SignInFormValues = z.infer<typeof signInSchema>;

export interface SignInFormProps {
  onSuccess?: () => void;
  onForgotPassword?: () => void;
  onSwitchToSignUp?: () => void;
}

export const SignInForm: React.FC<SignInFormProps> = ({
  onSuccess,
  onForgotPassword,
  onSwitchToSignUp,
}) => {
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const locale = useLocale();
  const isAr = locale === 'ar';
  const s = STRINGS[isAr ? 'ar' : 'fr'];
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [pendingApprovalNotice, setPendingApprovalNotice] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignInFormValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: SignInFormValues) => {
    setServerError(null);
    setPendingApprovalNotice(null);
    try {
      const res = await authService.signIn(values);
      if (res.user.status === 'pending') {
        setPendingApprovalNotice(
          'Votre inscription a bien été enregistrée, mais elle est en attente de validation par un administrateur. Vous ne pouvez pas encore vous connecter.',
        );
        return;
      }
      setSession(res.user, res.token);
      onSuccess?.();
      navigate(
        getDestinationForAccountStatus(res.user.status, res.user.role),
        { replace: true },
      );
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 403) {
          setPendingApprovalNotice(err.message);
          return;
        }
        if (err.fieldErrors) {
          Object.entries(err.fieldErrors).forEach(([field, msg]) => {
            setError(field as keyof SignInFormValues, { type: 'server', message: msg });
          });
        }
        setServerError(err.message);
      } else {
        setServerError('Impossible de vous connecter pour le moment.');
      }
    }
  };

  return (
    <form
      onSubmit={(e) => void handleSubmit(onSubmit)(e)}
      className="flex flex-col gap-[var(--space-4)]"
      noValidate
    >
      {pendingApprovalNotice && (
        <Card variant="layered" padding="md">
          <div className="flex items-start gap-[var(--space-3)]">
            <ClockIcon
              className="h-5 w-5 text-brand-azure shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="flex flex-col gap-[var(--space-2)]">
              <div className="flex flex-wrap items-center gap-[var(--space-2)]">
                <p className="text-sm font-bold text-ink-primary">
                  {s.pendingTitle}
                </p>
                <Badge variant="warning">{s.pendingBadge}</Badge>
              </div>
              <p className="text-xs text-ink-secondary leading-relaxed">{pendingApprovalNotice}</p>
            </div>
          </div>
        </Card>
      )}

      {serverError && (
        <Alert variant="danger" title="Échec de connexion">
          {serverError}
        </Alert>
      )}

      <Input
        label={isAr ? 'البريد الإلكتروني' : 'Adresse e-mail'}
        type="email"
        placeholder={isAr ? 'name@example.com' : 'prenom.nom@faculte-medecine.edu'}
        autoComplete="email"
        required
        leftIcon={<EnvelopeSimpleIcon className="h-4 w-4" />}
        error={errors.email?.message}
        {...register('email')}
      />

      <div className="flex flex-col gap-[var(--space-1)]">
        <Input
          label={isAr ? 'كلمة المرور' : 'Mot de passe'}
          type={showPassword ? 'text' : 'password'}
          placeholder={isAr ? 'أدخل كلمة المرور' : 'Votre mot de passe'}
          autoComplete="current-password"
          required
          leftIcon={<LockIcon className="h-4 w-4" />}
          error={errors.password?.message}
          rightSlot={
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="!min-h-[32px] !px-2 text-ink-muted"
              aria-label={
                showPassword
                  ? isAr
                    ? 'إخفاء كلمة المرور'
                    : 'Masquer le mot de passe'
                  : isAr
                    ? 'إظهار كلمة المرور'
                    : 'Afficher le mot de passe'
              }
              onClick={() => setShowPassword((prev) => !prev)}
            >
              {showPassword ? (
                <EyeSlashIcon className="h-4 w-4" />
              ) : (
                <EyeIcon className="h-4 w-4" />
              )}
            </Button>
          }
          {...register('password')}
        />
        <div className="flex justify-end">
          {onForgotPassword ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="!min-h-[28px] !px-1 text-xs font-medium text-brand-azure hover:!bg-transparent hover:underline"
              onClick={onForgotPassword}
            >
              {isAr ? 'نسيت كلمة المرور؟' : 'Mot de passe oublié ?'}
            </Button>
          ) : (
            <Link
              to="/forgot-password"
              className="text-xs font-medium text-brand-azure hover:underline"
            >
              {isAr ? 'نسيت كلمة المرور؟' : 'Mot de passe oublié ?'}
            </Link>
          )}
        </div>
      </div>

      <Button
        type="submit"
        variant="primary"
        size="lg"
        fullWidth
        isLoading={isSubmitting}
        className="mt-[var(--space-1)]"
      >
        {isAr ? 'تسجيل الدخول' : 'Se connecter'}
      </Button>

      {onSwitchToSignUp && (
        <p className="text-center text-sm text-ink-muted pt-[var(--space-2)]">
          {isAr ? 'جديد في MedHQ؟ ' : 'Nouveau sur MedHQ ? '}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="!min-h-[28px] !px-1 font-semibold text-brand-azure hover:!bg-transparent hover:underline"
            onClick={onSwitchToSignUp}
          >
            {s.createAccount}
          </Button>
        </p>
      )}
    </form>
  );
};

/* ============================================================================
 * SIGN UP FORM
 * ============================================================================ */

const signUpSchema = z
  .object({
    role: z.enum(['student', 'teacher']),
    firstName: z.string().min(2, 'Le prénom doit contenir au moins 2 caractères.'),
    lastName: z.string().min(2, 'Le nom doit contenir au moins 2 caractères.'),
    email: z
      .string()
      .email('Veuillez saisir une adresse e-mail universitaire ou professionnelle valide.'),
    password: z
      .string()
      .min(8, 'Le mot de passe doit contenir au moins 8 caractères.')
      .regex(/[A-Z]/, 'Incluez au moins une lettre majuscule.')
      .regex(/[0-9]/, 'Incluez au moins un chiffre.'),
    // Student fields
    university: z.string().optional(),
    major: z.string().optional(),
    academicYear: z.string().optional(),
    // Teacher fields
    specialty: z.string().optional(),
    professionalSerialNumber: z.string().optional(),
    acceptTerms: z.boolean().refine((val) => val === true, {
      message: 'Vous devez accepter les conditions d’utilisation pour créer un compte.',
    }),
  })
  .superRefine((data, ctx) => {
    if (data.role === 'student') {
      if (!data.university || data.university.trim().length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['university'],
          message: 'Veuillez sélectionner votre université.',
        });
      }
      if (!data.major || data.major.trim().length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['major'],
          message: 'Veuillez sélectionner votre filière.',
        });
      }
      if (!data.academicYear || data.academicYear.trim().length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['academicYear'],
          message: 'Veuillez sélectionner votre année universitaire.',
        });
      }
    } else if (data.role === 'teacher') {
      if (!data.specialty || data.specialty.trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['specialty'],
          message: 'Veuillez saisir votre spécialité médicale.',
        });
      }
    }
  });

type SignUpFormValues = z.infer<typeof signUpSchema>;

export interface SignUpFormProps {
  initialRole?: 'student' | 'teacher';
  onRegistered?: (user: User) => void;
  onClose?: () => void;
  onSwitchToSignIn?: () => void;
}

function buildDocumentMeta(
  file: File,
  category: UploadedDocumentMeta['category'],
): UploadedDocumentMeta {
  return {
    id: `doc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: file.name,
    size: file.size,
    mimeType: file.type || 'application/octet-stream',
    category,
    uploadedAt: new Date().toISOString(),
  };
}

export const SignUpForm: React.FC<SignUpFormProps> = ({
  initialRole = 'student',
  onRegistered,
  onClose,
  onSwitchToSignIn,
}) => {
  const s = STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
  const formRef = useRef<HTMLFormElement>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitFeedbackError, setSubmitFeedbackError] = useState<string | null>(null);
  const [studentCardDoc, setStudentCardDoc] = useState<UploadedDocumentMeta | null>(null);
  const [diplomaDoc, setDiplomaDoc] = useState<UploadedDocumentMeta | null>(null);
  const [docError, setDocError] = useState<string | null>(null);
  const [submittedUser, setSubmittedUser] = useState<User | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<SignUpFormValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      role: initialRole,
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      university: '',
      major: '',
      academicYear: '',
      specialty: '',
      professionalSerialNumber: '',
      acceptTerms: false,
    },
  });

  const selectedRole = watch('role');

  const scrollToFirstError = () => {
    requestAnimationFrame(() => {
      const target = formRef.current?.querySelector(
        '[aria-invalid="true"], [role="alert"]',
      ) as HTMLElement | null;
      target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  };

  const handleRoleSwitch = (nextRole: 'student' | 'teacher') => {
    setValue('role', nextRole, { shouldValidate: false });
    clearErrors();
    setDocError(null);
    setServerError(null);
    setSubmitFeedbackError(null);
  };

  const handleStudentCardSelected = (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setStudentCardDoc(buildDocumentMeta(file, 'student_card'));
    setDocError(null);
    setSubmitFeedbackError(null);
  };

  const handleDiplomaSelected = (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setDiplomaDoc(buildDocumentMeta(file, 'teaching_credential'));
    setDocError(null);
    setSubmitFeedbackError(null);
    clearErrors('professionalSerialNumber');
  };

  const onInvalid = (formErrors: FieldErrors<SignUpFormValues>) => {
    const firstErr = Object.values(formErrors).find((item): item is { message?: string } =>
      Boolean(item && typeof item === 'object' && 'message' in item),
    );
    setSubmitFeedbackError(firstErr?.message || 'Veuillez compléter tous les champs obligatoires.');
    scrollToFirstError();
  };

  const onSubmit = async (values: SignUpFormValues) => {
    setServerError(null);
    setSubmitFeedbackError(null);
    setDocError(null);

    if (values.role === 'student' && !studentCardDoc) {
      const msg = 'Veuillez téléverser votre carte d’étudiant pour finaliser votre inscription.';
      setDocError(msg);
      setSubmitFeedbackError(msg);
      scrollToFirstError();
      return;
    }

    if (values.role === 'teacher') {
      const hasSerial = Boolean(
        values.professionalSerialNumber && values.professionalSerialNumber.trim().length >= 3,
      );
      if (!hasSerial && !diplomaDoc) {
        const msg = 'Renseignez votre numéro de série professionnel OU téléversez votre diplôme.';
        setError('professionalSerialNumber', { type: 'manual', message: msg });
        setDocError(msg);
        setSubmitFeedbackError(msg);
        scrollToFirstError();
        return;
      }
    }

    try {
      const res = await authService.signUp({
        role: values.role,
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email,
        password: values.password,
        acceptTerms: values.acceptTerms,
        university: values.role === 'student' ? values.university : undefined,
        major: values.role === 'student' ? values.major : undefined,
        academicYear: values.role === 'student' ? values.academicYear : undefined,
        studentCard: values.role === 'student' ? (studentCardDoc ?? undefined) : undefined,
        specialty: values.role === 'teacher' ? values.specialty : undefined,
        professionalSerialNumber:
          values.role === 'teacher' ? values.professionalSerialNumber : undefined,
        diploma: values.role === 'teacher' ? (diplomaDoc ?? undefined) : undefined,
      });

      if (onRegistered) {
        onRegistered(res.user);
      } else {
        setSubmittedUser(res.user);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fieldErrors) {
          Object.entries(err.fieldErrors).forEach(([field, msg]) => {
            setError(field as keyof SignUpFormValues, { type: 'server', message: msg });
          });
        }
        setServerError(err.message);
        setSubmitFeedbackError(err.message);
      } else {
        const fallback = 'Une erreur inattendue est survenue lors de l’inscription.';
        setServerError(fallback);
        setSubmitFeedbackError(fallback);
      }
      scrollToFirstError();
    }
  };

  if (submittedUser) {
    return (
      <SignupStatusOverlay
        state={mapAccountStatusToSignupState(submittedUser.status)}
        onDismiss={() => {
          setSubmittedUser(null);
          onClose?.();
        }}
      />
    );
  }

  const studentFiles: UploadedFileItem[] = studentCardDoc
    ? [{ id: studentCardDoc.id, name: studentCardDoc.name, size: studentCardDoc.size }]
    : [];

  const diplomaFiles: UploadedFileItem[] = diplomaDoc
    ? [{ id: diplomaDoc.id, name: diplomaDoc.name, size: diplomaDoc.size }]
    : [];

  return (
    <form
      ref={formRef}
      onSubmit={(e) => void handleSubmit(onSubmit, onInvalid)(e)}
      className="flex flex-col gap-[var(--space-5)]"
      noValidate
    >
      {serverError && (
        <Alert variant="danger" title="Inscription impossible">
          {serverError}
        </Alert>
      )}

      <div className="flex flex-col gap-[var(--space-2)]">
        <span className="text-sm font-medium text-ink-primary">
          {s.registerAs} <span className="text-brand-azure">{REQUIRED_MARK}</span>
        </span>
        <Tabs
          activeId={selectedRole}
          onChange={(id) => handleRoleSwitch(id as 'student' | 'teacher')}
          className="w-full grid grid-cols-2"
          items={[
            {
              id: 'student',
              label: 'Étudiant(e)',
              icon: <GraduationCapIcon className="h-4 w-4" />,
            },
            {
              id: 'teacher',
              label: 'Enseignant(e)',
              icon: <StethoscopeIcon className="h-4 w-4" />,
            },
          ]}
        />
        <p className="text-xs text-ink-muted">
          {selectedRole === 'teacher'
            ? 'Votre profil enseignant sera vérifié par un administrateur avant de pouvoir vous connecter.'
            : 'Votre carte d’étudiant sera vérifiée par un administrateur avant de pouvoir vous connecter.'}
        </p>
      </div>

      {/* Identity & Credentials */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-[var(--space-4)]">
        <Input
          label="Prénom"
          placeholder="Ex. Amina"
          autoComplete="given-name"
          required
          error={errors.firstName?.message}
          {...register('firstName')}
        />
        <Input
          label="Nom"
          placeholder="Ex. Benali"
          autoComplete="family-name"
          required
          error={errors.lastName?.message}
          {...register('lastName')}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-[var(--space-4)]">
        <Input
          label="Adresse e-mail"
          type="email"
          placeholder="prenom.nom@faculte-medecine.edu"
          autoComplete="email"
          required
          helperText="Adresse universitaire ou professionnelle recommandée."
          error={errors.email?.message}
          {...register('email')}
        />

        <Input
          label="Mot de passe"
          type={showPassword ? 'text' : 'password'}
          placeholder="8 car. min., 1 majuscule, 1 chiffre"
          autoComplete="new-password"
          required
          error={errors.password?.message}
          rightSlot={
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="!min-h-[32px] !px-2 text-ink-muted"
              aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
              onClick={() => setShowPassword((prev) => !prev)}
            >
              {showPassword ? (
                <EyeSlashIcon className="h-4 w-4" />
              ) : (
                <EyeIcon className="h-4 w-4" />
              )}
            </Button>
          }
          {...register('password')}
        />
      </div>

      {/* Role-Specific Verification Section */}
      {selectedRole === 'student' ? (
        <Card variant="layered" padding="md" className="flex flex-col gap-[var(--space-4)]">
          <div>
            <h3 className="text-sm font-bold text-ink-primary">
              {s.studentSectionTitle}
            </h3>
            <p className="text-xs text-ink-muted mt-0.5">
              {s.studentSectionSubtitle}
            </p>
          </div>

          <Select
            label="Université / Faculté"
            placeholder="Sélectionnez votre université"
            required
            options={MEDICAL_UNIVERSITIES.map((u) => ({ value: u, label: u }))}
            error={errors.university?.message}
            {...register('university')}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-[var(--space-4)]">
            <Select
              label="Filière / Majeure"
              placeholder="Sélectionnez votre filière"
              required
              options={MEDICAL_MAJORS.map((m) => ({ value: m, label: m }))}
              error={errors.major?.message}
              {...register('major')}
            />
            <Select
              label="Année universitaire"
              placeholder="Sélectionnez votre année"
              required
              options={ACADEMIC_LEVELS_STUDENT.map((lvl) => ({ value: lvl, label: lvl }))}
              error={errors.academicYear?.message}
              {...register('academicYear')}
            />
          </div>

          <FileUpload
            label="Carte d’étudiant"
            required
            multiple={false}
            files={studentFiles}
            onFilesSelected={handleStudentCardSelected}
            onRemoveFile={() => setStudentCardDoc(null)}
            error={docError ?? undefined}
            helperText="Photo ou scan lisible de votre carte d’étudiant pour l’année en cours."
          />
        </Card>
      ) : (
        <Card variant="layered" padding="md" className="flex flex-col gap-[var(--space-4)]">
          <div>
            <h3 className="text-sm font-bold text-ink-primary">
              {s.teacherSectionTitle}
            </h3>
            <p className="text-xs text-ink-muted mt-0.5">
              {s.teacherSectionSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-[var(--space-4)]">
            <Input
              label="Spécialité médicale"
              placeholder="Ex. Cardiologie, Neurologie, Anatomie..."
              required
              error={errors.specialty?.message}
              {...register('specialty')}
            />

            <Input
              label="Numéro de série professionnel"
              placeholder="Ex. N° RPPS, N° d’ordre ou matricule"
              helperText="Obligatoire si vous ne téléversez pas de diplôme."
              error={errors.professionalSerialNumber?.message}
              {...register('professionalSerialNumber')}
            />
          </div>

          <FileUpload
            label="Diplôme ou attestation d’enseignement"
            multiple={false}
            files={diplomaFiles}
            onFilesSelected={handleDiplomaSelected}
            onRemoveFile={() => setDiplomaDoc(null)}
            error={docError ?? undefined}
            helperText="Téléversez votre diplôme / attestation si vous n’avez pas renseigné votre numéro de série professionnel."
          />
        </Card>
      )}

      <Checkbox
        label="J’accepte les conditions d’utilisation et la charte académique MedHQ"
        description="Vos informations et justificatifs restent strictement confidentiels et servent uniquement à l’approbation par l’administrateur."
        error={errors.acceptTerms?.message}
        {...register('acceptTerms')}
      />

      {submitFeedbackError && (
        <p
          role="alert"
          className="text-xs font-medium text-[var(--color-semantic-danger-text)] bg-[var(--color-semantic-danger-bg)]/60 border border-[var(--color-semantic-danger-border)] rounded-[var(--radius-sm)] px-3 py-2"
        >
          {submitFeedbackError}
        </p>
      )}

      <Button type="submit" variant="primary" size="lg" fullWidth isLoading={isSubmitting}>
        {s.submitRegistration}
      </Button>

      {onSwitchToSignIn && (
        <p className="text-center text-sm text-ink-muted pt-[var(--space-1)]">
          {s.haveAccount}{' '}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="!min-h-[28px] !px-1 font-semibold text-brand-azure hover:!bg-transparent hover:underline"
            onClick={onSwitchToSignIn}
          >
            {s.signIn}
          </Button>
        </p>
      )}
    </form>
  );
};

/* ============================================================================
 * FORGOT PASSWORD FORM
 * ============================================================================ */

const forgotSchema = z.object({
  email: z.string().email('Veuillez saisir une adresse e-mail valide.'),
});

type ForgotFormValues = z.infer<typeof forgotSchema>;

export interface ForgotPasswordFormProps {
  onSuccessLinkNavigate?: () => void;
  onSwitchToSignIn?: () => void;
}

export const ForgotPasswordForm: React.FC<ForgotPasswordFormProps> = ({
  onSuccessLinkNavigate,
  onSwitchToSignIn,
}) => {
  const s = STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ForgotFormValues>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (values: ForgotFormValues) => {
    setServerError(null);
    setSuccessMessage(null);
    try {
      const res = await authService.forgotPassword(values);
      setSuccessMessage(res.message);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fieldErrors) {
          Object.entries(err.fieldErrors).forEach(([field, msg]) => {
            setError(field as keyof ForgotFormValues, { type: 'server', message: msg });
          });
        }
        setServerError(err.message);
      } else {
        setServerError('Erreur lors de la demande de réinitialisation.');
      }
    }
  };

  return (
    <form
      onSubmit={(e) => void handleSubmit(onSubmit)(e)}
      className="flex flex-col gap-[var(--space-5)]"
      noValidate
    >
      {serverError && (
        <Alert variant="danger" title="Demande impossible">
          {serverError}
        </Alert>
      )}

      {successMessage && (
        <Alert variant="success" title="E-mail envoyé">
          <p>{successMessage}</p>
          {USE_MOCKS && (
            <p className="mt-2">
              <Link
                to="/reset-password?token=demo-reset-token"
                onClick={onSuccessLinkNavigate}
                className="inline-flex items-center gap-1 font-semibold text-brand-azure hover:underline"
              >
                <span>{s.openResetLink}</span>
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </Link>
            </p>
          )}
        </Alert>
      )}

      <Input
        label="Adresse e-mail"
        type="email"
        placeholder="prenom.nom@faculte-medecine.edu"
        autoComplete="email"
        required
        leftIcon={<EnvelopeSimpleIcon className="h-4 w-4" />}
        error={errors.email?.message}
        {...register('email')}
      />

      <Button type="submit" variant="primary" size="lg" fullWidth isLoading={isSubmitting}>
        {s.sendResetLink}
      </Button>

      {onSwitchToSignIn && (
        <p className="text-center text-sm text-ink-muted">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="!min-h-[28px] !px-1 font-semibold text-brand-azure hover:!bg-transparent hover:underline"
            onClick={onSwitchToSignIn}
          >
            {s.backToLogin}
          </Button>
        </p>
      )}
    </form>
  );
};
