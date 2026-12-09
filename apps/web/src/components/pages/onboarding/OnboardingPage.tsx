'use client';

import {
  MAX_ACADEMIC_YEAR,
  MIN_ACADEMIC_YEAR,
  onboardingBodySchema,
  type OnboardingBody,
  type SignUpRole,
} from '@mhq/contracts';
import { GraduationCapIcon, StethoscopeIcon } from '@phosphor-icons/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import React, { useState } from 'react';
import { DashboardLayout } from '@/components/layout';
import { DocumentUploadField, type UploadedDocument } from '@/components/onboarding/DocumentUploadField';
import { SearchableSelect } from '@/components/onboarding/SearchableSelect';
import {
  EMPTY_TEACHER_CREDENTIAL,
  TeacherCredentialFields,
  type TeacherCredentialValue,
} from '@/components/onboarding/TeacherCredentialFields';
import { Alert, Badge, Button, Card, Input, Select, Spinner, Textarea } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useRouter } from '@/i18n/navigation';
import { ApiClientError } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { onboardingService } from '@/services/onboardingService';

const STRINGS = {
  fr: {
    title: 'Complétez votre profil',
    subtitle: 'Quelques informations pour que notre équipe valide votre compte.',
    studentBadge: 'Profil étudiant',
    teacherBadge: 'Profil enseignant',
    university: 'Université',
    major: 'Filière',
    search: 'Rechercher…',
    choose: 'Choisir…',
    noResults: 'Aucun résultat',
    year: 'Année d’études',
    yearOption: (n: number) => `${n}ᵉ année`,
    document: 'Carte d’étudiant ou certificat de scolarité',
    specialty: 'Spécialité',
    bio: 'Présentation (facultatif)',
    submit: 'Envoyer mon dossier',
    loading: 'Chargement des listes…',
    loadError: 'Impossible de charger les universités et les filières.',
    retry: 'Réessayer',
    required: 'Ce champ est obligatoire.',
    documentRequired: 'Envoyez votre justificatif.',
    uploadRunning: 'Attendez la fin de l’envoi du fichier.',
    submitError: 'Impossible d’envoyer votre dossier pour le moment. Réessayez.',
    invalidUpload: 'Le justificatif est introuvable ou invalide. Envoyez-le à nouveau.',
    alreadyDone: 'Votre profil est déjà complété.',
    errorTitle: 'Erreur',
  },
  ar: {
    title: 'أكمل ملفك الشخصي',
    subtitle: 'بعض المعلومات ليتمكن فريقنا من التحقق من حسابك.',
    studentBadge: 'ملف طالب',
    teacherBadge: 'ملف أستاذ',
    university: 'الجامعة',
    major: 'التخصص',
    search: 'بحث…',
    choose: 'اختر…',
    noResults: 'لا توجد نتائج',
    year: 'السنة الدراسية',
    yearOption: (n: number) => `السنة ${n}`,
    document: 'بطاقة الطالب أو شهادة التسجيل',
    specialty: 'الاختصاص',
    bio: 'نبذة (اختياري)',
    submit: 'إرسال ملفي',
    loading: 'جارٍ تحميل القوائم…',
    loadError: 'تعذر تحميل الجامعات والتخصصات.',
    retry: 'إعادة المحاولة',
    required: 'هذا الحقل مطلوب.',
    documentRequired: 'أرسل الوثيقة المطلوبة.',
    uploadRunning: 'انتظر انتهاء إرسال الملف.',
    submitError: 'تعذر إرسال ملفك حاليًا. أعد المحاولة.',
    invalidUpload: 'الوثيقة غير موجودة أو غير صالحة. أرسلها مرة أخرى.',
    alreadyDone: 'ملفك مكتمل بالفعل.',
    errorTitle: 'خطأ',
  },
} as const;

type Strings = (typeof STRINGS)[keyof typeof STRINGS];
type FieldErrors = Partial<
  Record<'university' | 'major' | 'year' | 'document' | 'specialty' | 'credential', string>
>;

export interface OnboardingPageProps {
  role: SignUpRole;
}

/** `/onboarding`: role-specific form → `POST /me/onboarding` (spec §4, §9). */
export const OnboardingPage: React.FC<OnboardingPageProps> = ({ role }) => {
  const locale = useLocale();
  const t = locale === 'ar' ? STRINGS.ar : STRINGS.fr;
  const isTeacher = role === 'teacher';

  return (
    <DashboardLayout title={t.title} subtitle={t.subtitle}>
      <div className="mx-auto flex max-w-2xl flex-col gap-[var(--space-6)]">
        <Card variant="folded" padding="lg">
          <div className="mb-[var(--space-5)] flex items-center gap-2">
            {isTeacher ? (
              <StethoscopeIcon className="h-5 w-5 text-brand-azure" aria-hidden="true" />
            ) : (
              <GraduationCapIcon className="h-5 w-5 text-brand-azure" aria-hidden="true" />
            )}
            <Badge variant="info">{isTeacher ? t.teacherBadge : t.studentBadge}</Badge>
          </div>
          {isTeacher ? <TeacherForm t={t} /> : <StudentForm t={t} />}
        </Card>
      </div>
    </DashboardLayout>
  );
};

/** After a successful submit: fresh /me everywhere, then the role's home with the pending banner. */
function useOnSubmitted(role: SignUpRole) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { refreshUser } = useAuth();
  return async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.me });
    await refreshUser();
    router.replace(role === 'teacher' ? '/teach' : '/learn');
    router.refresh();
  };
}

function useSubmit(t: Strings, role: SignUpRole) {
  const router = useRouter();
  const onSubmitted = useOnSubmitted(role);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const submit = async (body: OnboardingBody) => {
    setServerError(null);
    setIsSubmitting(true);
    try {
      await onboardingService.submitOnboarding(body);
      await onSubmitted();
    } catch (error) {
      if (error instanceof ApiClientError && error.code === 'INVALID_STATE') {
        // Already onboarded (e.g. a second tab): the server page sends them on.
        setServerError(t.alreadyDone);
        router.refresh();
      } else if (error instanceof ApiClientError && error.code === 'INVALID_UPLOAD') {
        setServerError(t.invalidUpload);
      } else {
        setServerError(t.submitError);
      }
      setIsSubmitting(false);
    }
  };

  return { submit, isSubmitting, serverError };
}

function StudentForm({ t }: { t: Strings }) {
  const locale = useLocale();
  const universities = useQuery({
    queryKey: queryKeys.universities,
    queryFn: onboardingService.listUniversities,
  });
  const majors = useQuery({ queryKey: queryKeys.majors, queryFn: onboardingService.listMajors });

  const [universityId, setUniversityId] = useState('');
  const [majorId, setMajorId] = useState('');
  const [year, setYear] = useState('');
  const [document, setDocument] = useState<UploadedDocument | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const { submit, isSubmitting, serverError } = useSubmit(t, 'student');

  if (universities.isPending || majors.isPending) {
    return (
      <div className="flex items-center justify-center gap-2 py-[var(--space-8)] text-sm text-ink-muted">
        <Spinner size="sm" label={t.loading} />
        <span>{t.loading}</span>
      </div>
    );
  }

  if (universities.isError || majors.isError) {
    return (
      <Alert
        variant="danger"
        title={t.errorTitle}
        action={
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void universities.refetch();
              void majors.refetch();
            }}
          >
            {t.retry}
          </Button>
        }
      >
        {t.loadError}
      </Alert>
    );
  }

  const nameOf = (item: { nameFr: string; nameAr: string }) =>
    locale === 'ar' ? item.nameAr : item.nameFr;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: FieldErrors = {};
    if (!universityId) nextErrors.university = t.required;
    if (!majorId) nextErrors.major = t.required;
    if (!year) nextErrors.year = t.required;
    if (isUploading) nextErrors.document = t.uploadRunning;
    else if (!document) nextErrors.document = t.documentRequired;
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || !document) return;

    const parsed = onboardingBodySchema.safeParse({
      role: 'student',
      universityId,
      majorId,
      academicYear: Number(year),
      documentKey: document.key,
    });
    if (!parsed.success) {
      setErrors({ university: t.required });
      return;
    }
    void submit(parsed.data);
  };

  const years = Array.from(
    { length: MAX_ACADEMIC_YEAR - MIN_ACADEMIC_YEAR + 1 },
    (_, index) => MIN_ACADEMIC_YEAR + index,
  );

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-[var(--space-5)]">
      {serverError && (
        <Alert variant="danger" title={t.errorTitle}>
          {serverError}
        </Alert>
      )}
      <SearchableSelect
        label={t.university}
        searchPlaceholder={t.search}
        placeholder={t.choose}
        noResults={t.noResults}
        options={universities.data.map((item) => ({ value: item.id, label: nameOf(item) }))}
        value={universityId}
        onChange={setUniversityId}
        error={errors.university}
        disabled={isSubmitting}
      />
      <SearchableSelect
        label={t.major}
        searchPlaceholder={t.search}
        placeholder={t.choose}
        noResults={t.noResults}
        options={majors.data.map((item) => ({ value: item.id, label: nameOf(item) }))}
        value={majorId}
        onChange={setMajorId}
        error={errors.major}
        disabled={isSubmitting}
      />
      <Select
        label={t.year}
        required
        value={year}
        onChange={(event) => setYear(event.target.value)}
        placeholder={t.choose}
        options={years.map((n) => ({ value: String(n), label: t.yearOption(n) }))}
        error={errors.year}
        disabled={isSubmitting}
      />
      <DocumentUploadField
        label={t.document}
        value={document}
        onChange={setDocument}
        onBusyChange={setIsUploading}
        error={errors.document}
        disabled={isSubmitting}
      />
      <div className="flex justify-end border-t border-line-subtle pt-[var(--space-4)]">
        <Button type="submit" variant="primary" size="lg" isLoading={isSubmitting}>
          {t.submit}
        </Button>
      </div>
    </form>
  );
}

function TeacherForm({ t }: { t: Strings }) {
  const [specialty, setSpecialty] = useState('');
  const [bio, setBio] = useState('');
  const [credential, setCredential] = useState<TeacherCredentialValue>(EMPTY_TEACHER_CREDENTIAL);
  const [isUploading, setIsUploading] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const { submit, isSubmitting, serverError } = useSubmit(t, 'teacher');

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: FieldErrors = {};
    if (!specialty.trim()) nextErrors.specialty = t.required;
    if (credential.type === 'diploma' && isUploading) {
      nextErrors.credential = t.uploadRunning;
    } else if (credential.type === 'diploma' && !credential.diploma) {
      nextErrors.credential = t.documentRequired;
    }
    if (credential.type === 'professional_number' && !credential.professionalNumber.trim()) {
      nextErrors.credential = t.required;
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const parsed = onboardingBodySchema.safeParse({
      role: 'teacher',
      specialty,
      bio: bio.trim() ? bio : null,
      credential:
        credential.type === 'diploma'
          ? { type: 'diploma', diplomaKey: credential.diploma?.key }
          : { type: 'professional_number', professionalNumber: credential.professionalNumber },
    });
    if (!parsed.success) {
      setErrors({ specialty: t.required });
      return;
    }
    void submit(parsed.data);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-[var(--space-5)]">
      {serverError && (
        <Alert variant="danger" title={t.errorTitle}>
          {serverError}
        </Alert>
      )}
      <Input
        label={t.specialty}
        required
        value={specialty}
        maxLength={200}
        dir="auto"
        onChange={(event) => setSpecialty(event.target.value)}
        error={errors.specialty}
        disabled={isSubmitting}
      />
      <Textarea
        label={t.bio}
        value={bio}
        rows={3}
        maxLength={2000}
        dir="auto"
        onChange={(event) => setBio(event.target.value)}
        disabled={isSubmitting}
      />
      <TeacherCredentialFields
        value={credential}
        onChange={setCredential}
        onBusyChange={setIsUploading}
        error={errors.credential}
        disabled={isSubmitting}
      />
      <div className="flex justify-end border-t border-line-subtle pt-[var(--space-4)]">
        <Button type="submit" variant="primary" size="lg" isLoading={isSubmitting}>
          {t.submit}
        </Button>
      </div>
    </form>
  );
}

export default OnboardingPage;
