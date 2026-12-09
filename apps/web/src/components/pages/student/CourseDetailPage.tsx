'use client';

import React, { useState } from 'react';
import { useLocale } from 'next-intl';
import type { CourseLockedReason } from '@mhq/contracts';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from '@/i18n/navigation';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowsClockwiseIcon,
  BookOpenIcon,
  ChatCircleTextIcon,
  CheckCircleIcon,
  ClockIcon,
  DownloadSimpleIcon,
  FileArrowDownIcon,
  LockIcon,
  PaperPlaneTiltIcon,
  PencilSimpleIcon,
  PlayIcon,
  ShieldCheckIcon,
  StarIcon,
  StethoscopeIcon,
} from '@phosphor-icons/react';
import { resolveAssetUrl } from '@/assets/media';
import { StudentShell } from '@/components/layout';
import { LESSON_TYPE_LABELS, LessonTypeIcon } from '@/components/student/LessonTypeIcon';
import { Alert, Avatar, Badge, Button, Card, Textarea } from '@/components/ui';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/shadcn/accordion';
import { Separator } from '@/components/ui/shadcn/separator';
import { useAuth } from '@/hooks/useAuth';
import {
  approveCourseAccessMock,
  askCourseQuestion,
  enrollInFreeCourse,
  getCourseById,
  getEnrollments,
  isCourseUnlockedForYear,
  replyToStudentQuestion,
  requestCourseAccess,
  type Course,
  type CourseDetailResponse,
  type CourseSupport,
  type Enrollment,
} from '@/lib/api';
import { formatCoursePriceBadge } from '@/lib/api/courseMappers';
import { queryKeys } from '@/lib/query-keys';
import { ApiError, USE_MOCKS } from '@/services/apiClient';

export interface CourseDetailPageProps {
  embedded?: boolean;
  courseIdProp?: string;
  onClose?: () => void;
}

const isVideoCourseMedia = (url: string): boolean =>
  /\.(?:mp4)(?:[?#]|$)/i.test(url);

const isUploadedDocumentLesson = (lesson: Course['modules'][number]['lessons'][number]): boolean =>
  Boolean(lesson.fileUrl && (lesson.type === 'file' || lesson.type === 'slides'));

const STRINGS = {
  fr: {
    practical: 'Pratique',
    theoretical: 'Théorique',
    modules: 'modules',
    lessons: 'leçons',
    qcm: 'QCM',
    retry: 'Réessayer',
    resume: 'Reprendre la formation',
    enrollFree: 'S’inscrire gratuitement',
    pendingApproval: 'En attente d’approbation',
    requestAccess: 'Demander l’accès',
    trainingProgramme: (modules: number, lessons: number) =>
      `Programme de la formation (${modules} modules · ${lessons} leçons)`,
    moduleTitle: (index: number, title: string) => `Module ${index} : ${title}`,
    open: 'Ouvrir',
    backToCatalogue: 'Retour au catalogue',
    editCourse: 'Modifier ce cours',
    courseCurriculum: 'Programme du cours',
    modulesCount: (count: number) => `${count} module${count > 1 ? 's' : ''}`,
    lessonsCount: (count: number) => `${count} leçon${count > 1 ? 's' : ''}`,
    min: 'min',
    supports: 'Supports de cours',
    filesCount: (count: number) => `${count} fichier${count > 1 ? 's' : ''}`,
    noSupports: 'Aucun support complémentaire n’est rattaché à ce module.',
    download: 'Télécharger',
    enrolledOnly: 'Réservé aux inscrits',
    studentQna: 'Questions & réponses des étudiants',
    sendQuestion: 'Envoyer la question',
    noQuestions: 'Aucune question n’a encore été posée sur ce cours.',
    postAnswer: 'Publier la réponse',
    awaitingAnswer: 'En attente de réponse de l’enseignant.',
    reviews: 'Avis des étudiants',
    reviewsUnit: 'avis',
    modulePrice: 'Tarif du module',
    pending: 'En attente',
    practicalReservedFor: 'Ce cours pratique est réservé aux étudiants en',
    currentYear: (year: string) => `(votre année actuelle : ${year}).`,
    notUnlockable: 'Pas encore débloquable',
    noOnlinePayment:
      'Aucun paiement en ligne n’est effectué sur MedHQ : un administrateur activera votre accès manuellement.',
    awaitingValidation: 'En attente de validation',
    simulateGranted: 'Simuler « Accès accordé » (Mock)',
    enroll: 'S’inscrire',
    immediateAccess: 'Accès immédiat à toutes les leçons et supports du cours.',
    requestHint:
      'Pas de paiement en ligne : votre demande est transmise à l’administration qui ouvre votre accès manuellement.',
    medicalModule: 'Module médical',
    year: 'Année',
    content: 'Contenu',
    totalDuration: 'Durée totale',
  },
  ar: {
    practical: 'تطبيقي',
    theoretical: 'نظري',
    modules: 'وحدات',
    lessons: 'دروس',
    qcm: 'اختبارات',
    retry: 'إعادة المحاولة',
    resume: 'متابعة التكوين',
    enrollFree: 'التسجيل مجاناً',
    pendingApproval: 'في انتظار الموافقة',
    requestAccess: 'طلب الوصول',
    trainingProgramme: (modules: number, lessons: number) =>
      `برنامج التكوين (${modules} وحدات · ${lessons} دروس)`,
    moduleTitle: (index: number, title: string) => `الوحدة ${index}: ${title}`,
    open: 'فتح',
    backToCatalogue: 'العودة إلى الكتالوج',
    editCourse: 'تعديل هذه الدورة',
    courseCurriculum: 'برنامج الدورة',
    modulesCount: (count: number) => `${count} ${count > 1 ? 'وحدات' : 'وحدة'}`,
    lessonsCount: (count: number) => `${count} ${count > 1 ? 'دروس' : 'درس'}`,
    min: 'دقيقة',
    supports: 'دعامات الدرس',
    filesCount: (count: number) => `${count} ${count > 1 ? 'ملفات' : 'ملف'}`,
    noSupports: 'لا توجد دعامات إضافية مرتبطة بهذه الوحدة.',
    download: 'تحميل',
    enrolledOnly: 'مخصص للمسجلين',
    studentQna: 'أسئلة وأجوبة الطلبة',
    sendQuestion: 'إرسال السؤال',
    noQuestions: 'لم يُطرح أي سؤال حول هذه الدورة بعد.',
    postAnswer: 'نشر الإجابة',
    awaitingAnswer: 'في انتظار إجابة الأستاذ.',
    reviews: 'آراء الطلبة',
    reviewsUnit: 'آراء',
    modulePrice: 'سعر الوحدة',
    pending: 'قيد الانتظار',
    practicalReservedFor: 'هذه الدورة التطبيقية مخصصة لطلبة',
    currentYear: (year: string) => `(سنتك الحالية: ${year}).`,
    notUnlockable: 'غير متاح بعد',
    noOnlinePayment: 'لا يتم أي دفع عبر الإنترنت على MedHQ: سيقوم مسؤول بتفعيل وصولك يدوياً.',
    awaitingValidation: 'في انتظار التأكيد',
    simulateGranted: 'محاكاة « تم منح الوصول » (Mock)',
    enroll: 'التسجيل',
    immediateAccess: 'وصول فوري إلى جميع دروس ودعامات الدورة.',
    requestHint: 'لا دفع عبر الإنترنت: يُرسل طلبك إلى الإدارة التي تفتح وصولك يدوياً.',
    medicalModule: 'الوحدة الطبية',
    year: 'السنة',
    content: 'المحتوى',
    totalDuration: 'المدة الإجمالية',
  },
} as const;

const withColon = (value: string) => `${value}:`;

const EMBEDDED_COURSE_LABELS = {
  openPdf: 'Ouvrir le PDF',
  supports: 'Supports de cours',
  noSupports: 'Aucun support complémentaire n’est rattaché à ce cours.',
  download: 'Télécharger',
  questions: 'Questions et réponses',
  noQuestions: 'Aucune question n’a encore été posée sur ce cours.',
  reviews: 'Avis des étudiants',
  noReviews: 'Aucun avis pour le moment.',
  ratingSuffix: '/5',
};

/** Paid access and locked states (spec §4 access matrix, §7 Paid courses). */
const ACCESS_STRINGS = {
  fr: {
    enroll: 'S’inscrire',
    enrolled: 'Inscription confirmée. Vous pouvez désormais suivre ce cours.',
    enrollError: 'Erreur lors de l’inscription.',
    lockedBadge: 'Verrouillé',
    PAYMENT_REQUIRED_title: 'Cours payant',
    PAYMENT_REQUIRED: 'Contacter l’administration pour débloquer',
    PAYMENT_REQUIRED_hint:
      'Pas de paiement en ligne : réglez le cours auprès de l’administration, qui ouvrira ensuite votre accès.',
    ACCOUNT_PENDING_title: 'Compte en cours de validation',
    ACCOUNT_PENDING:
      'Votre compte est en attente de validation par un administrateur. Vous pourrez vous inscrire dès sa validation.',
    ACCOUNT_REFUSED_title: 'Compte refusé',
    ACCOUNT_REFUSED:
      'Votre compte a été refusé. Consultez le commentaire de l’administrateur dans votre espace compte et renvoyez vos informations.',
    YEAR_REQUIRED_title: 'Pas encore débloquable',
    YEAR_REQUIRED: 'Ce cours pratique est réservé aux étudiants de',
    YEAR_REQUIRED_fallback: 'Ce cours pratique est réservé à une autre année d’études.',
    OTHER_title: 'Accès indisponible',
    OTHER: 'Vous ne pouvez pas suivre ce cours avec ce compte.',
    unlockButton: 'Cours verrouillé',
  },
  ar: {
    enroll: 'التسجيل',
    enrolled: 'تم تأكيد التسجيل. يمكنك الآن متابعة هذه الدورة.',
    enrollError: 'حدث خطأ أثناء التسجيل.',
    lockedBadge: 'مقفل',
    PAYMENT_REQUIRED_title: 'دورة مدفوعة',
    PAYMENT_REQUIRED: 'تواصل مع الإدارة لفتح الدورة',
    PAYMENT_REQUIRED_hint:
      'لا يوجد دفع عبر الإنترنت: ادفع ثمن الدورة لدى الإدارة، وستفتح لك الوصول بعد ذلك.',
    ACCOUNT_PENDING_title: 'الحساب قيد المراجعة',
    ACCOUNT_PENDING: 'حسابك في انتظار مراجعة أحد المسؤولين. يمكنك التسجيل بمجرد قبوله.',
    ACCOUNT_REFUSED_title: 'تم رفض الحساب',
    ACCOUNT_REFUSED:
      'تم رفض حسابك. اطلع على تعليق المسؤول في صفحة حسابك وأعد إرسال معلوماتك.',
    YEAR_REQUIRED_title: 'غير متاحة بعد',
    YEAR_REQUIRED: 'هذه الدورة التطبيقية مخصصة لطلبة',
    YEAR_REQUIRED_fallback: 'هذه الدورة التطبيقية مخصصة لسنة دراسية أخرى.',
    OTHER_title: 'الوصول غير متاح',
    OTHER: 'لا يمكنك متابعة هذه الدورة بهذا الحساب.',
    unlockButton: 'دورة مقفلة',
  },
} as const;

type AccessStrings = (typeof ACCESS_STRINGS)[keyof typeof ACCESS_STRINGS];

function lockedMessage(
  reason: CourseLockedReason,
  strings: AccessStrings,
  academicYear: string
): { title: string; text: string; hint?: string } {
  switch (reason) {
    case 'PAYMENT_REQUIRED':
      return {
        title: strings.PAYMENT_REQUIRED_title,
        text: strings.PAYMENT_REQUIRED,
        hint: strings.PAYMENT_REQUIRED_hint,
      };
    case 'ACCOUNT_PENDING':
      return { title: strings.ACCOUNT_PENDING_title, text: strings.ACCOUNT_PENDING };
    case 'ACCOUNT_REFUSED':
      return { title: strings.ACCOUNT_REFUSED_title, text: strings.ACCOUNT_REFUSED };
    case 'YEAR_REQUIRED':
      return {
        title: strings.YEAR_REQUIRED_title,
        text: academicYear
          ? `${strings.YEAR_REQUIRED} ${academicYear}.`
          : strings.YEAR_REQUIRED_fallback,
      };
    default:
      return { title: strings.OTHER_title, text: strings.OTHER };
  }
}

const COURSE_OVERVIEW_LABELS = {
  objectivesAndContents: 'Objectifs et contenu',
  includes: 'Ce que comprend le cours',
  contentNotEntered: 'Le contenu sera renseigné par l’enseignant.',
};

interface CourseOverviewProps {
  course: Course;
  courseMetadata: string;
  durationLabel: string | null;
  mediaUrl?: string;
  coverError: boolean;
  onCoverError: () => void;
  action?: React.ReactNode;
}

const CourseOverview: React.FC<CourseOverviewProps> = ({
  course,
  courseMetadata,
  durationLabel,
  mediaUrl,
  coverError,
  onCoverError,
  action,
}) => {
  const t = STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
  const summaryPoints = [
    ...course.objectives,
    ...course.modules.map((module) => module.description.trim() || module.title),
  ]
    .map((point) => point.trim())
    .filter(Boolean)
    .filter((point, index, points) => points.indexOf(point) === index)
    .slice(0, 4);

  return (
    <section className="@container rounded-[var(--radius-xl)] bg-surface-primary p-3.5 sm:p-5 @xl:p-6">
      <div className="relative aspect-video w-full overflow-hidden rounded-[var(--radius-xl)] bg-surface-deep">
        {!coverError && mediaUrl && isVideoCourseMedia(course.coverUrl) ? (
          <video
            src={mediaUrl}
            controls
            playsInline
            preload="metadata"
            aria-label={`Vidéo de présentation : ${course.title}`}
            onError={onCoverError}
            className="h-full w-full object-contain"
          />
        ) : !coverError && mediaUrl ? (
          <img
            src={mediaUrl}
            alt={course.title}
            loading="eager"
            decoding="async"
            fetchPriority="high"
            referrerPolicy="no-referrer"
            onError={onCoverError}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center origami-grad-deep text-ink-inverse">
            <StethoscopeIcon className="h-12 w-12" />
          </div>
        )}
      </div>

      <div className="mt-4 sm:mt-5 grid grid-cols-1 gap-5 @xl:gap-6 @xl:grid-cols-[minmax(0,1.45fr)_minmax(14rem,1fr)]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {courseMetadata && (
              <span className="text-xs font-medium text-ink-muted">{courseMetadata}</span>
            )}
            {course.courseType === 'practical' ? (
              <Badge variant="info" icon={<StethoscopeIcon className="h-3 w-3" />}>
                {t.practical}
              </Badge>
            ) : (
              <Badge variant="neutral" icon={<BookOpenIcon className="h-3 w-3" />}>
                {t.theoretical}
              </Badge>
            )}
          </div>

          <h1 dir="auto" className="mt-2 text-xl sm:text-2xl @xl:text-3xl font-bold leading-tight text-ink-primary">
            {course.title}
          </h1>
          {course.subtitle && course.subtitle !== course.description && (
            <p className="mt-2 text-sm sm:text-base text-ink-secondary">{course.subtitle}</p>
          )}
          {course.description && (
            <p dir="auto" className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-secondary">
              {course.description}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line-subtle pt-4">
            <Avatar
              name={course.teacherName}
              src={course.teacherAvatarUrl}
              size="md"
            />
            <div className="min-w-0">
              {course.teacherName &&
                (course.teacherId && !USE_MOCKS ? (
                  <Link
                    to={`/teachers/${encodeURIComponent(course.teacherId)}`}
                    dir="auto"
                    className="text-sm font-bold text-ink-primary hover:text-brand-azure hover:underline"
                  >
                    {course.teacherName}
                  </Link>
                ) : (
                  <p dir="auto" className="text-sm font-bold text-ink-primary">
                    {course.teacherName}
                  </p>
                ))}
              {(course.teacherTitle || course.teacherInstitution || course.specialty) && (
                <p className="text-xs text-ink-muted">
                  {[course.teacherTitle, course.teacherInstitution, course.specialty]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              )}
            </div>
            {durationLabel && (
              <span className="ms-auto inline-flex items-center gap-1.5 rounded-full bg-brand-sky/20 px-3 py-1 text-xs sm:text-sm font-bold text-brand-azure shrink-0">
                <ClockIcon className="h-4 w-4" />
                {durationLabel}
              </span>
            )}
          </div>

          {action && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line-subtle pt-4">
              {action}
            </div>
          )}
        </div>

        <aside className="border-t border-line-subtle pt-4 @xl:border-s @xl:border-t-0 @xl:ps-6 @xl:pt-0">
          <h2 className="text-sm font-bold text-ink-primary">
            {course.objectives.length > 0
              ? COURSE_OVERVIEW_LABELS.objectivesAndContents
              : COURSE_OVERVIEW_LABELS.includes}
          </h2>
          {summaryPoints.length > 0 ? (
            <ul className="mt-3 flex flex-col gap-2.5">
              {summaryPoints.map((point) => (
                <li key={point} className="flex items-start gap-2 text-sm text-ink-secondary">
                  <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand-azure" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-ink-muted">
              {COURSE_OVERVIEW_LABELS.contentNotEntered}
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-line-subtle pt-3 text-xs text-ink-muted">
            {course.modulesCount > 0 && <span>{course.modulesCount} {t.modules}</span>}
            {course.lessonsCount > 0 && <span>{course.lessonsCount} {t.lessons}</span>}
            {course.qcmCount > 0 && <span>{course.qcmCount} {t.qcm}</span>}
          </div>
        </aside>
      </div>
    </section>
  );
};

export const CourseDetailPage: React.FC<CourseDetailPageProps> = ({
  embedded = false,
  courseIdProp,
  onClose,
}) => {
  const params = useParams<{ courseId?: string; slug?: string }>();
  const courseId = courseIdProp || params.courseId || params.slug;
  const navigate = useNavigate();
  const { user } = useAuth();
  const locale = useLocale() === 'ar' ? 'ar' : 'fr';
  const accessStrings = ACCESS_STRINGS[locale];
  const t = STRINGS[locale];

  const isTeacher = user?.role === 'teacher';
  const studentAcademicYear = isTeacher
    ? 'Enseignant'
    : user?.academicLevel || 'DFASM2 (5e année)';
  const studentFullName = user
    ? `${user.firstName} ${user.lastName}`
    : isTeacher
      ? 'Enseignant MedHQ'
      : 'Étudiant MedHQ';

  const queryClient = useQueryClient();
  const courseDetailQueryKey = ['course-detail', user?.id, courseId];
  const courseEnrollmentsQueryKey = ['course-enrollments', user?.id];
  const courseQuery = useQuery({
    queryKey: courseDetailQueryKey,
    enabled: Boolean(courseId),
    queryFn: async () => {
      if (!courseId) throw new Error('Identifiant du cours manquant.');
      const enrollments = await queryClient.ensureQueryData({
        queryKey: courseEnrollmentsQueryKey,
        queryFn: getEnrollments,
      });
      return getCourseById(courseId, enrollments);
    },
    placeholderData: keepPreviousData,
  });
  const course = courseQuery.data?.course ?? null;
  const enrollment = courseQuery.data?.enrollment ?? null;
  const isLoading = courseQuery.isLoading;
  const error = courseQuery.error?.message ?? null;
  const [actionLoading, setActionLoading] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [coverError, setCoverError] = useState(false);

  // Supports download notice
  const [supportDownloaded, setSupportDownloaded] = useState<string | null>(null);

  // Q&A form + teacher inline reply
  const [questionDraft, setQuestionDraft] = useState('');
  const [qnaSubmitting, setQnaSubmitting] = useState(false);
  const [qnaError, setQnaError] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replySubmittingId, setReplySubmittingId] = useState<string | null>(null);
  const courseMediaUrl = resolveAssetUrl(course?.coverUrl);

  const loadCourse = () => {
    setCoverError(false);
    return courseQuery.refetch();
  };

  const updateEnrollment = (updated: Enrollment) => {
    queryClient.setQueryData<Enrollment[]>(
      courseEnrollmentsQueryKey,
      (current = []) => [
        ...current.filter((item) => item.courseId !== updated.courseId),
        updated,
      ]
    );
    if (!courseId) return;
    queryClient.setQueryData<CourseDetailResponse>(
      courseDetailQueryKey,
      (current) => current && { ...current, enrollment: updated }
    );
  };

  const updateCourse = (update: (current: Course) => Course) => {
    if (!courseId) return;
    queryClient.setQueryData<CourseDetailResponse>(
      courseDetailQueryKey,
      (current) => current && { ...current, course: update(current.course) }
    );
  };

  const handleEnrollFree = async () => {
    if (!course) return;
    setActionLoading(true);
    setActionFeedback(null);
    try {
      const updated = await enrollInFreeCourse(
        course.id,
        user?.id || 'usr_approved_04',
        studentAcademicYear,
        user?.role
      );
      updateEnrollment(updated);
      setActionFeedback(accessStrings.enrolled);
      // My learning and Continue learning change with every enrolment (#16).
      void queryClient.invalidateQueries({ queryKey: queryKeys.enrollments });
      void queryClient.invalidateQueries({ queryKey: queryKeys.continueLearning });
      // Enrolling opens the first lesson (spec §9 learner flow).
      const firstLessonId = course.modules[0]?.lessons[0]?.id;
      if (firstLessonId) navigate(playerPath(firstLessonId));
    } catch (err) {
      if (!USE_MOCKS && err instanceof ApiError && err.status === 403) {
        // 403 PAYMENT_REQUIRED / YEAR_REQUIRED / ACCOUNT_*: reload the detail so
        // `lockedReason` drives the locked panel instead of a raw error.
        const refreshed = await courseQuery.refetch();
        const reason = refreshed.data?.course.lockedReason;
        setActionFeedback(
          reason
            ? null
            : lockedMessage('PAYMENT_REQUIRED', accessStrings, course.academicYear).text
        );
      } else {
        setActionFeedback(err instanceof Error ? err.message : accessStrings.enrollError);
      }
    } finally {
      setActionLoading(false);
    }
  };

  const handleRequestPaidAccess = async () => {
    if (!course) return;
    setActionLoading(true);
    setActionFeedback(null);
    try {
      const updated = await requestCourseAccess(
        course.id,
        user?.id || 'usr_approved_04',
        studentAcademicYear,
        user?.role
      );
      updateEnrollment(updated);
      setActionFeedback(
        'Demande envoyée. Un administrateur activera votre accès après vérification.'
      );
    } catch (err) {
      setActionFeedback(
        err instanceof Error ? err.message : 'Impossible d’envoyer la demande.'
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleSimulateAdminApproval = async () => {
    if (!course) return;
    setActionLoading(true);
    try {
      const updated = await approveCourseAccessMock(course.id);
      updateEnrollment(updated);
      setActionFeedback('Accès accordé par l’administrateur.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDownloadSupport = (support: CourseSupport) => {
    if (!course) return;
    const text = [
      `MedHQ — Support pédagogique`,
      `Cours : ${course.title}`,
      `Document : ${support.title}`,
      `Publié par : ${support.uploadedBy}`,
      '',
      support.description,
    ].join('\n');

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${support.title.toLowerCase().replace(/[^a-z0-9]+/gi, '_')}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setSupportDownloaded(`« ${support.title} » téléchargé.`);
  };

  const handleSubmitQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!course) return;
    setQnaError(null);
    setQnaSubmitting(true);
    try {
      const created = await askCourseQuestion({
        courseId: course.id,
        authorName: studentFullName,
        authorYear: studentAcademicYear,
        question: questionDraft,
      });
      updateCourse((current) => ({ ...current, qna: [created, ...current.qna] }));
      setQuestionDraft('');
    } catch (err) {
      setQnaError(
        err instanceof Error ? err.message : 'Impossible d’envoyer votre question.'
      );
    } finally {
      setQnaSubmitting(false);
    }
  };

  // Real API: the course detail says whether this viewer may follow the course
  // (`canAccess` / `lockedReason`, D-27, D-33); the local year heuristic is mock-only.
  const apiLockedReason: CourseLockedReason | null =
    !USE_MOCKS && course?.canAccess === false ? course.lockedReason ?? 'FORBIDDEN' : null;
  const lockedInfo = apiLockedReason && course
    ? lockedMessage(apiLockedReason, accessStrings, course.academicYear)
    : null;
  const isUnlocked = !course || !USE_MOCKS
    ? true
    : isCourseUnlockedForYear(course, studentAcademicYear, user?.role);
  const isTeacherPracticalAccess = Boolean(
    USE_MOCKS && isTeacher && course?.courseType === 'practical'
  );
  const enrollmentStatus = enrollment?.status || 'not_enrolled';
  const hasAccess =
    !apiLockedReason &&
    (enrollmentStatus === 'access_granted' || isTeacherPracticalAccess) &&
    isUnlocked;
  const isPendingApproval = !isTeacherPracticalAccess && enrollmentStatus === 'pending_admin_approval';
  // Real API: a paid course the viewer can access (granted, author, admin) enrolls like a free one.
  const canEnrollDirectly = Boolean(course?.isFree || !USE_MOCKS);
  const priceLabel = course
    ? course.isFree || course.currency === 'DZD'
      ? formatCoursePriceBadge(course.priceAmount, locale)
      : `${course.priceAmount} ${course.currency}`
    : '';
  const playerPath = (lessonId: string) =>
    course ? `/learn/${course.slug}/${lessonId}` : '/courses';
  const resumeLessonId =
    enrollment?.lastLessonId ?? course?.modules[0]?.lessons[0]?.id ?? null;

  const durationHours = course ? Math.floor(course.durationMinutes / 60) : 0;
  const durationMins = course ? course.durationMinutes % 60 : 0;
  const durationLabel = course
    ? durationHours > 0
      ? `${durationHours}h ${durationMins > 0 ? `${durationMins}m` : ''}`
      : durationMins > 0
        ? `${durationMins} min`
        : null
    : null;
  const courseMetadata = course
    ? [
        course.academicModule,
        course.specialty,
        course.academicYear,
      ]
        .filter(Boolean)
        .join(' · ')
    : '';

  const handleTeacherReply = async (questionId: string) => {
    const content = replyDrafts[questionId]?.trim() || '';
    if (content.length < 4) {
      setQnaError('Votre réponse doit contenir au moins 4 caractères.');
      return;
    }
    setQnaError(null);
    setReplySubmittingId(questionId);
    try {
      const answer = await replyToStudentQuestion(questionId, content, {
        id: user?.id || 'tch_01',
        name: studentFullName,
        specialty: user?.specialty,
      });
      updateCourse((current) => ({
        ...current,
        qna: current.qna.map((item) =>
          item.id === questionId ? { ...item, answer } : item
        ),
      }));
      setReplyDrafts((prev) => ({ ...prev, [questionId]: '' }));
    } catch (err) {
      setQnaError(
        err instanceof Error ? err.message : 'Impossible d’enregistrer la réponse.'
      );
    } finally {
      setReplySubmittingId(null);
    }
  };

  if (embedded) {
    return (
      <div className="w-full">
        {isLoading ? (
          <div className="flex flex-col gap-4">
            <div className="h-[260px] rounded-[var(--radius-xl)] bg-surface-primary animate-pulse border border-line-subtle" />
            <div className="h-[160px] rounded-[var(--radius-xl)] bg-surface-primary animate-pulse border border-line-subtle" />
          </div>
        ) : error || !course ? (
          <Alert
            variant="danger"
            title="Cours introuvable"
            action={
              <Button
                variant="outline"
                size="sm"
                leftIcon={<ArrowsClockwiseIcon className="h-4 w-4" />}
                onClick={() => void loadCourse()}
              >
                {t.retry}
              </Button>
            }
          >
            {error || 'Ce cours n’existe pas.'}
          </Alert>
        ) : (
          <div className="flex flex-col gap-4 sm:gap-6">
            <CourseOverview
              course={course}
              courseMetadata={courseMetadata}
              durationLabel={durationLabel}
              mediaUrl={courseMediaUrl}
              coverError={coverError}
              onCoverError={() => setCoverError(true)}
              action={
                <>
                  <Badge variant={course.isFree ? 'success' : 'info'} className="tabular-nums">
                    {priceLabel}
                  </Badge>
                  {lockedInfo ? (
                    <Badge variant="warning" icon={<LockIcon className="h-3 w-3" />}>
                      {lockedInfo.text}
                    </Badge>
                  ) : hasAccess ? (
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={<PlayIcon className="h-4 w-4" />}
                      disabled={!course.modules[0]?.lessons[0]}
                      onClick={() => {
                        const firstLesson = course.modules[0]?.lessons[0];
                        if (firstLesson) {
                          navigate(playerPath(firstLesson.id));
                        }
                      }}
                    >
                      {t.resume}
                    </Button>
                  ) : canEnrollDirectly ? (
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={<CheckCircleIcon className="h-4 w-4" />}
                      isLoading={actionLoading}
                      onClick={() => void handleEnrollFree()}
                    >
                      {course.isFree ? t.enrollFree : accessStrings.enroll}
                    </Button>
                  ) : isPendingApproval ? (
                    <Badge variant="warning" icon={<ClockIcon className="h-3 w-3" />}>
                      {t.pendingApproval}
                    </Badge>
                  ) : (
                    <Button
                      variant="primary"
                      size="sm"
                      isLoading={actionLoading}
                      onClick={() => void handleRequestPaidAccess()}
                    >
                      {t.requestAccess}
                    </Button>
                  )}
                </>
              }
            />

            {/* Syllabus */}
            <Card variant="default" padding="md">
              <h3 className="text-sm font-bold text-ink-primary mb-3">
                {t.trainingProgramme(course.modulesCount, course.lessonsCount)}
              </h3>
              <div className="flex flex-col gap-2.5">
                {course.modules.map((mod, modIdx) => (
                  <div key={mod.id} className="rounded-[var(--radius-md)] border border-line-subtle p-3 bg-white/60">
                    <h4 className="text-xs font-bold text-brand-navy mb-2">
                      {t.moduleTitle(modIdx + 1, mod.title)}
                    </h4>
                    <div className="flex flex-col gap-1">
                      {mod.lessons.map((les) => (
                        <div
                          key={les.id}
                          className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded bg-surface-secondary/50 hover:bg-surface-secondary origami-transition"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-2">
                            <LessonTypeIcon type={les.type} className="h-3.5 w-3.5 text-brand-azure shrink-0" />
                            <span className="truncate text-ink-primary font-medium">{les.title}</span>
                          </div>
                          {hasAccess ? (
                            isUploadedDocumentLesson(les) ? (
                              <a
                                href={les.fileUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-brand-azure hover:underline text-[11px] font-semibold shrink-0 ms-2"
                              >
                                {EMBEDDED_COURSE_LABELS.openPdf}
                              </a>
                            ) : (
                              <Link
                                to={playerPath(les.id)}
                                className="text-brand-azure hover:underline text-[11px] font-semibold shrink-0 ms-2"
                              >
                                {t.open}
                              </Link>
                            )
                          ) : (
                            <LockIcon className="h-3 w-3 text-ink-muted shrink-0 ms-2" />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card variant="default" padding="md">
              <h2 className="text-base font-bold text-ink-primary mb-3">
                {EMBEDDED_COURSE_LABELS.supports}
              </h2>
              {course.supports.length === 0 ? (
                <p className="text-sm text-ink-muted">
                  {EMBEDDED_COURSE_LABELS.noSupports}
                </p>
              ) : (
                <ul className="divide-y divide-line-subtle">
                  {course.supports.map((support) => (
                    <li key={support.id} className="py-3 first:pt-0 last:pb-0 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 sm:gap-3">
                      <div className="flex min-w-0 items-center gap-2">
                        <FileArrowDownIcon className="h-4 w-4 shrink-0 text-brand-azure" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-ink-primary">{support.title}</p>
                          <p className="text-xs text-ink-muted">
                            {support.format} · {support.sizeLabel}
                          </p>
                        </div>
                      </div>
                      {hasAccess ? (
                        <Button variant="outline" size="sm" onClick={() => handleDownloadSupport(support)}>
                          {EMBEDDED_COURSE_LABELS.download}
                        </Button>
                      ) : (
                        <LockIcon className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-label="Réservé aux inscrits" />
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card variant="default" padding="md">
              <div className="mb-3 flex items-center gap-2">
                <ChatCircleTextIcon className="h-4 w-4 text-brand-azure" />
                <h2 className="text-base font-bold text-ink-primary">
                  {EMBEDDED_COURSE_LABELS.questions}
                </h2>
              </div>
              {course.qna.length === 0 ? (
                <p className="text-sm text-ink-muted">
                  {EMBEDDED_COURSE_LABELS.noQuestions}
                </p>
              ) : (
                <div className="flex flex-col gap-4">
                  {course.qna.map((item) => (
                    <div key={item.id} className="border-b border-line-subtle pb-3 last:border-0 last:pb-0">
                      <p className="text-xs font-semibold text-ink-primary">
                        {item.authorName} · {item.authorYear}
                      </p>
                      <p className="mt-1 text-sm text-ink-secondary">{item.question}</p>
                      {item.answer && (
                        <p className="mt-2 border-s-2 border-brand-azure ps-3 text-sm text-ink-secondary">
                          <span className="font-semibold text-brand-navy">
                            {withColon(item.answer.responderName)}{' '}
                          </span>
                          {item.answer.content}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {course.reviewsEnabled && (
              <Card variant="default" padding="md">
                <h2 className="text-base font-bold text-ink-primary mb-3">
                  {EMBEDDED_COURSE_LABELS.reviews}
                </h2>
                {course.reviews.length === 0 ? (
                  <p className="text-sm text-ink-muted">{EMBEDDED_COURSE_LABELS.noReviews}</p>
                ) : (
                  <div className="flex flex-col gap-4">
                    {course.reviews.map((review) => (
                      <div key={review.id} className="border-b border-line-subtle pb-3 last:border-0 last:pb-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-ink-primary">
                            {review.studentName}
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-azure">
                            <StarIcon weight="fill" className="h-3.5 w-3.5" />
                            {review.rating}{EMBEDDED_COURSE_LABELS.ratingSuffix}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-ink-secondary">{review.comment}</p>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <StudentShell
      breadcrumb={
        <Link
          to="/courses"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-azure hover:underline"
        >
          <ArrowLeftIcon className="h-3.5 w-3.5" />
          <span>{t.backToCatalogue}</span>
        </Link>
      }
      headerAction={
        isTeacher && course ? (
          <Button
            variant="outline"
            size="sm"
            leftIcon={<PencilSimpleIcon className="h-3.5 w-3.5" />}
            onClick={() => navigate(`/teach/courses?edit=${course.id}`)}
          >
            {t.editCourse}
          </Button>
        ) : undefined
      }
    >
      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-[var(--space-6)]">
          <div className="lg:col-span-8 h-[520px] rounded-[var(--radius-md)] bg-surface-primary animate-pulse border border-line-subtle" />
          <div className="lg:col-span-4 h-[320px] rounded-[var(--radius-md)] bg-surface-primary animate-pulse border border-line-subtle" />
        </div>
      ) : error || !course ? (
        <Alert
          variant="danger"
          title="Cours introuvable"
          action={
            <Button
              variant="outline"
              size="sm"
              leftIcon={<ArrowsClockwiseIcon className="h-4 w-4" />}
              onClick={() => void loadCourse()}
            >
              {t.retry}
            </Button>
          }
        >
          {error || 'Ce cours n’existe pas.'}
        </Alert>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-[var(--space-6)] items-start">
          {/* LEFT COLUMN: 1-8 from Course Details Spec */}
          <div className="min-w-0 lg:col-span-8 flex flex-col gap-5 lg:gap-[var(--space-6)]">
            <CourseOverview
              course={course}
              courseMetadata={courseMetadata}
              durationLabel={durationLabel}
              mediaUrl={courseMediaUrl}
              coverError={coverError}
              onCoverError={() => setCoverError(true)}
            />

            {/* 4. Course curriculum & 5. Modules and lessons */}
            <section aria-labelledby="curriculum-heading">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-[var(--space-3)]">
                <h2 id="curriculum-heading" className="text-lg font-bold text-ink-primary">
                  {t.courseCurriculum}
                </h2>
                <span className="text-xs font-mono tabular-nums text-ink-muted">
                  {t.modulesCount(course.modulesCount)} ·{' '}
                  {t.lessonsCount(course.lessonsCount)}
                  {durationLabel && <> · {durationLabel}</>}
                </span>
              </div>

              <Accordion
                type="multiple"
                defaultValue={course.modules.map((m) => m.id)}
                className="flex flex-col gap-[var(--space-3)]"
              >
                {course.modules.map((mod) => (
                  <AccordionItem key={mod.id} value={mod.id}>
                    <AccordionTrigger>
                      <div className="flex flex-col gap-0.5 pr-2">
                        <span className="text-sm sm:text-base font-bold text-ink-primary">
                          {mod.title}
                        </span>
                        <span className="text-xs font-normal text-ink-muted tabular-nums">
                          {t.lessonsCount(mod.lessons.length)}
                          {mod.durationMinutes > 0 && ` · ${mod.durationMinutes} min`}
                        </span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="!p-0">
                      <ul className="divide-y divide-line-subtle">
                        {mod.lessons.map((lesson) => {
                          const isCompleted =
                            enrollment?.completedLessonIds.includes(lesson.id) ?? false;
                          const lessonRow = (
                            <>
                              <div className="flex items-center gap-[var(--space-3)] min-w-0">
                                <LessonTypeIcon
                                  type={lesson.type}
                                  className="h-4 w-4 text-brand-azure shrink-0"
                                />
                                <div className="min-w-0">
                                  <p className="text-sm font-medium text-ink-primary truncate">
                                    {lesson.title}
                                  </p>
                                  <p className="text-xs text-ink-muted">
                                    {LESSON_TYPE_LABELS[lesson.type]}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-[var(--space-3)] shrink-0">
                                {isCompleted && (
                                  <CheckCircleIcon
                                    className="h-4 w-4 text-brand-azure"
                                    aria-label="Terminée"
                                  />
                                )}
                                {lesson.durationMinutes > 0 && (
                                  <span className="text-xs font-mono tabular-nums text-ink-muted">
                                    {lesson.durationMinutes} {t.min}
                                  </span>
                                )}
                              </div>
                            </>
                          );

                          return (
                            <li key={lesson.id}>
                              {hasAccess ? (
                                isUploadedDocumentLesson(lesson) ? (
                                  <a
                                    href={lesson.fileUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="flex items-center justify-between gap-[var(--space-3)] px-3 sm:px-[var(--space-5)] py-[var(--space-3)] hover:bg-surface-secondary/70 origami-transition"
                                  >
                                    {lessonRow}
                                  </a>
                                ) : (
                                  <Link
                                    to={playerPath(lesson.id)}
                                    className="flex items-center justify-between gap-[var(--space-3)] px-3 sm:px-[var(--space-5)] py-[var(--space-3)] hover:bg-surface-secondary/70 origami-transition"
                                  >
                                    {lessonRow}
                                  </Link>
                                )
                              ) : (
                                <div className="flex items-center justify-between gap-[var(--space-3)] px-3 sm:px-[var(--space-5)] py-[var(--space-3)] opacity-80">
                                  <div className="flex items-center gap-[var(--space-3)] min-w-0">
                                    <LessonTypeIcon
                                      type={lesson.type}
                                      className="h-4 w-4 text-ink-muted shrink-0"
                                    />
                                    <div className="min-w-0">
                                      <p className="text-sm font-medium text-ink-primary truncate">
                                        {lesson.title}
                                      </p>
                                      <p className="text-xs text-ink-muted">
                                        {LESSON_TYPE_LABELS[lesson.type]}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-[var(--space-3)] shrink-0">
                                    {lesson.durationMinutes > 0 && (
                                      <span className="text-xs font-mono tabular-nums text-ink-muted">
                                        {lesson.durationMinutes} {t.min}
                                      </span>
                                    )}
                                    <LockIcon
                                      className="h-3.5 w-3.5 text-ink-muted"
                                      aria-label="Verrouillée"
                                    />
                                  </div>
                                </div>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </section>

            {/* 6. Course supports */}
            <Card variant="default" padding="md">
              <div className="flex items-center justify-between gap-2 mb-[var(--space-3)]">
                <h2 className="text-lg font-bold text-ink-primary">{t.supports}</h2>
                <span className="text-xs font-mono tabular-nums text-ink-muted">
                  {t.filesCount(course.supports.length)}
                </span>
              </div>

              {supportDownloaded && (
                <Alert variant="success" className="mb-[var(--space-3)] !p-[var(--space-3)] text-xs">
                  {supportDownloaded}
                </Alert>
              )}

              {course.supports.length === 0 ? (
                <p className="text-sm text-ink-muted">
                  {t.noSupports}
                </p>
              ) : (
                <ul className="divide-y divide-line-subtle">
                  {course.supports.map((support) => (
                    <li
                      key={support.id}
                      className="py-[var(--space-3)] first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <FileArrowDownIcon className="h-5 w-5 text-brand-azure shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink-primary truncate">
                            {support.title}
                          </p>
                          <p className="text-xs text-ink-muted">
                            {support.format} · {support.sizeLabel} · {support.uploadedBy}
                          </p>
                        </div>
                      </div>

                      {hasAccess ? (
                        <Button
                          variant="outline"
                          size="sm"
                          leftIcon={<DownloadSimpleIcon className="h-3.5 w-3.5" />}
                          onClick={() => handleDownloadSupport(support)}
                        >
                          {t.download}
                        </Button>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs text-ink-muted shrink-0">
                          <LockIcon className="h-3.5 w-3.5" />
                          <span>{t.enrolledOnly}</span>
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            {/* 7. Student questions and answers */}
            <Card variant="default" padding="md">
              <div className="flex items-center gap-2 mb-[var(--space-4)]">
                <ChatCircleTextIcon className="h-5 w-5 text-brand-azure" />
                <h2 className="text-lg font-bold text-ink-primary">
                  {t.studentQna}
                </h2>
              </div>

              {hasAccess && (
                <form
                  onSubmit={(e) => void handleSubmitQuestion(e)}
                  className="mb-[var(--space-5)] flex flex-col gap-[var(--space-3)]"
                >
                  <Textarea
                    label="Poser une question à l’enseignant"
                    placeholder="Ex. Quelle conduite adopter devant un sus-ST isolé en aVR ?"
                    value={questionDraft}
                    onChange={(e) => setQuestionDraft(e.target.value)}
                    error={qnaError || undefined}
                  />
                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      isLoading={qnaSubmitting}
                      leftIcon={<PaperPlaneTiltIcon className="h-3.5 w-3.5" />}
                    >
                      {t.sendQuestion}
                    </Button>
                  </div>
                </form>
              )}

              {course.qna.length === 0 ? (
                <p className="text-sm text-ink-muted">
                  {t.noQuestions}
                </p>
              ) : (
                <div className="flex flex-col gap-[var(--space-4)]">
                  {course.qna.map((item) => (
                    <div
                      key={item.id}
                      className="p-[var(--space-4)] rounded-[var(--radius-sm)] bg-surface-secondary/50 border border-line-subtle flex flex-col gap-[var(--space-3)]"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted mb-1">
                          <span className="font-semibold text-ink-primary">
                            {item.authorName} · {item.authorYear}
                          </span>
                          <span>{item.askedAt}</span>
                        </div>
                        <p className="text-sm text-ink-primary leading-relaxed">
                          {item.question}
                        </p>
                      </div>

                      {item.answer ? (
                        <div className="ps-[var(--space-4)] border-s-2 border-brand-azure">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted mb-1">
                            <span className="font-bold text-brand-navy">
                              {item.answer.responderName} · {item.answer.responderRole}
                            </span>
                            <span>{item.answer.answeredAt}</span>
                          </div>
                          <p className="text-sm text-ink-secondary leading-relaxed">
                            {item.answer.content}
                          </p>
                        </div>
                      ) : isTeacher ? (
                        <div className="pt-[var(--space-2)] border-t border-line-subtle flex flex-col gap-2">
                          <Textarea
                            placeholder="Rédiger la réponse pédagogique..."
                            value={replyDrafts[item.id] || ''}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({
                                ...prev,
                                [item.id]: e.target.value,
                              }))
                            }
                          />
                          <div className="flex justify-end">
                            <Button
                              variant="primary"
                              size="sm"
                              isLoading={replySubmittingId === item.id}
                              leftIcon={<PaperPlaneTiltIcon className="h-3.5 w-3.5" />}
                              onClick={() => void handleTeacherReply(item.id)}
                            >
                              {t.postAnswer}
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-ink-muted">
                          {t.awaitingAnswer}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* 8. Reviews, if enabled */}
            {course.reviewsEnabled && course.reviews.length > 0 && (
              <Card variant="default" padding="md">
                <div className="flex items-center justify-between gap-2 mb-[var(--space-4)]">
                  <h2 className="text-lg font-bold text-ink-primary">
                    {t.reviews}
                  </h2>
                  <span className="text-xs font-mono tabular-nums text-ink-muted">
                    {course.reviews.length} {t.reviewsUnit}
                  </span>
                </div>

                <div className="flex flex-col gap-[var(--space-4)]">
                  {course.reviews.map((rev, idx) => (
                    <React.Fragment key={rev.id}>
                      {idx > 0 && <Separator />}
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-ink-primary">
                              {rev.studentName}
                            </span>
                            <span className="text-xs text-ink-muted">
                              {rev.studentYear}
                            </span>
                          </div>
                          <div className="flex items-center gap-0.5 text-brand-azure">
                            {Array.from({ length: rev.rating }).map((_, starIdx) => (
                              <StarIcon
                                key={starIdx}
                                weight="fill"
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            ))}
                          </div>
                        </div>
                        <p className="text-sm text-ink-secondary leading-relaxed">
                          {rev.comment}
                        </p>
                      </div>
                    </React.Fragment>
                  ))}
                </div>
              </Card>
            )}
          </div>

          {/* 9. Registration or purchase Side Card (NO progress bar on Course Details) */}
          <aside className="lg:col-span-4 lg:sticky lg:top-[84px]">
            <Card variant="folded" padding="lg" className="shadow-[var(--shadow-soft)]">
              <div className="flex items-center justify-between gap-3 mb-[var(--space-4)]">
                <div>
                  <p className="text-xs font-medium text-ink-muted">{t.modulePrice}</p>
                  <Badge
                    variant={course.isFree ? 'success' : 'info'}
                    className="mt-1.5 !text-sm sm:!text-base tabular-nums"
                  >
                    {priceLabel}
                  </Badge>
                </div>

                {hasAccess && (
                  <Badge variant="success" icon={<CheckCircleIcon className="h-3.5 w-3.5" />}>
                    {isTeacherPracticalAccess && enrollmentStatus !== 'access_granted'
                      ? 'Accès enseignant'
                      : 'Inscrit'}
                  </Badge>
                )}
                {isPendingApproval && (
                  <Badge variant="warning" icon={<ClockIcon className="h-3.5 w-3.5" />}>
                    {t.pending}
                  </Badge>
                )}
                {lockedInfo && (
                  <Badge variant="warning" icon={<LockIcon className="h-3.5 w-3.5" />}>
                    {accessStrings.lockedBadge}
                  </Badge>
                )}
              </div>

              {actionFeedback && (
                <Alert
                  variant={hasAccess ? 'success' : 'info'}
                  className="mb-[var(--space-4)] !p-[var(--space-3)] text-xs"
                >
                  {actionFeedback}
                </Alert>
              )}

              {lockedInfo ? (
                <div className="flex flex-col gap-[var(--space-3)]">
                  <Alert variant="warning" title={lockedInfo.title}>
                    <span className="text-xs leading-relaxed">{lockedInfo.text}</span>
                  </Alert>
                  <Button
                    variant="secondary"
                    size="lg"
                    fullWidth
                    disabled
                    leftIcon={<LockIcon className="h-4 w-4" />}
                  >
                    {apiLockedReason === 'PAYMENT_REQUIRED'
                      ? accessStrings.PAYMENT_REQUIRED
                      : accessStrings.unlockButton}
                  </Button>
                  {lockedInfo.hint && (
                    <p className="text-xs text-ink-muted leading-relaxed">{lockedInfo.hint}</p>
                  )}
                </div>
              ) : !isUnlocked ? (
                <div className="flex flex-col gap-[var(--space-3)]">
                  <Alert variant="info" title="Pas encore débloquable">
                    <span className="text-xs leading-relaxed">
                      {t.practicalReservedFor}{' '}
                      <strong>{course.academicYear}</strong>{' '}
                      {t.currentYear(studentAcademicYear)}
                    </span>
                  </Alert>
                  <Button
                    variant="secondary"
                    size="lg"
                    fullWidth
                    disabled
                    leftIcon={<LockIcon className="h-4 w-4" />}
                  >
                    {t.notUnlockable}
                  </Button>
                </div>
              ) : hasAccess ? (
                <div className="flex flex-col gap-[var(--space-3)]">
                  <Button
                    variant="primary"
                    size="lg"
                    fullWidth
                    leftIcon={<PlayIcon className="h-4 w-4" />}
                    disabled={!resumeLessonId}
                    onClick={() => {
                      if (resumeLessonId) navigate(playerPath(resumeLessonId));
                    }}
                  >
                    {isTeacherPracticalAccess && enrollmentStatus !== 'access_granted'
                      ? 'Ouvrir le cours pratique'
                      : 'Continuer'}
                  </Button>
                </div>
              ) : isPendingApproval ? (
                <div className="flex flex-col gap-[var(--space-3)]">
                  <Alert variant="warning" title="En attente d’approbation administrateur">
                    <span className="text-xs leading-relaxed">
                      {t.noOnlinePayment}
                    </span>
                  </Alert>

                  <Button variant="secondary" size="md" fullWidth disabled>
                    {t.awaitingValidation}
                  </Button>

                  {USE_MOCKS && (
                    <Button
                      variant="outline"
                      size="sm"
                      fullWidth
                      isLoading={actionLoading}
                      leftIcon={<ShieldCheckIcon className="h-4 w-4" />}
                      onClick={() => void handleSimulateAdminApproval()}
                    >
                      {t.simulateGranted}
                    </Button>
                  )}
                </div>
              ) : canEnrollDirectly ? (
                <div className="flex flex-col gap-[var(--space-3)]">
                  <Button
                    variant="primary"
                    size="lg"
                    fullWidth
                    isLoading={actionLoading}
                    rightIcon={<ArrowRightIcon className="h-4 w-4 rtl:rotate-180" />}
                    onClick={() => void handleEnrollFree()}
                  >
                    {t.enroll}
                  </Button>
                  <p className="text-xs text-ink-muted text-center">
                    {t.immediateAccess}
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-[var(--space-3)]">
                  <Button
                    variant="primary"
                    size="lg"
                    fullWidth
                    isLoading={actionLoading}
                    rightIcon={<ArrowRightIcon className="h-4 w-4" />}
                    onClick={() => void handleRequestPaidAccess()}
                  >
                    {t.requestAccess}
                  </Button>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    {t.requestHint}
                  </p>
                </div>
              )}

              {/* Course Metadata Summary */}
              <dl className="mt-[var(--space-5)] pt-[var(--space-4)] border-t border-line-subtle flex flex-col gap-[var(--space-2)] text-xs">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-ink-muted">{t.medicalModule}</dt>
                  <dd className="font-semibold text-ink-primary text-right">
                    {course.academicModule}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-ink-muted">{t.year}</dt>
                  <dd className="font-semibold text-ink-primary">{course.academicYear}</dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-ink-muted">{t.content}</dt>
                  <dd className="font-semibold font-[var(--font-mono)] tabular-nums text-ink-primary">
                    {t.modulesCount(course.modulesCount)} ·{' '}
                    {course.lessonsCount} {t.lessons}
                  </dd>
                </div>
                {durationLabel && (
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-ink-muted">{t.totalDuration}</dt>
                    <dd className="font-semibold font-[var(--font-mono)] tabular-nums text-ink-primary">
                      {durationLabel}
                    </dd>
                  </div>
                )}
              </dl>
            </Card>
          </aside>
        </div>
      )}
    </StudentShell>
  );
};

export default CourseDetailPage;
