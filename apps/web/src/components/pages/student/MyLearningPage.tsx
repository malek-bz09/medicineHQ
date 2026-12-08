'use client';

import React from 'react';
import { useLocale } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from '@/i18n/navigation';
import {
  ArrowRightIcon,
  ArrowsClockwiseIcon,
  BookOpenIcon,
  CheckCircleIcon,
  ExamIcon,
  FirstAidKitIcon,
  PlayIcon,
  QuestionIcon,
} from '@phosphor-icons/react';
import { StudentShell } from '@/components/layout';
import {
  CardCornerMoleculeBackdrop,
  type CardBackdropVariant,
} from '@/components/creator/OverviewIllustrations';
import { EnrolledCourseCard } from '@/components/student/EnrolledCourseCard';
import {
  Alert,
  Badge,
  Button,
  Card,
  ScrollSlideUp,
  type ScrollSlideUpDelayStep,
} from '@/components/ui';
import { Progress } from '@/components/ui/shadcn/progress';
import { useAuth } from '@/hooks/useAuth';
import {
  getMyContinueLearning,
  getMyEnrollments,
  isEnrollmentCompleted,
  learnLessonPath,
} from '@/lib/api/myLearning';
import { queryKeys } from '@/lib/query-keys';

type ShortcutId = 'courses' | 'qcm' | 'opportunities' | 'questions';

const STRINGS = {
  fr: {
    greeting: (name: string) => `Bonjour, ${name}`,
    fallbackName: 'Étudiant',
    subtitle:
      'Ravi de vous revoir. Poursuivez votre formation médicale là où vous vous étiez arrêté.',
    quickAccess: 'Accès rapide',
    shortcuts: {
      courses: {
        label: 'Catalogue des cours',
        desc: 'Explorez tous les modules théoriques et pratiques',
      },
      qcm: { label: 'Banque QCM', desc: 'Entraînez-vous sur des dossiers progressifs' },
      opportunities: {
        label: 'Opportunités & Stages',
        desc: 'Offres hospitalières, gardes et thèses',
      },
      questions: {
        label: 'Mes questions médicales',
        desc: 'Posez vos questions et consultez les réponses',
      },
    },
    errorTitle: 'Chargement impossible',
    errorBody: 'Impossible de charger vos cours pour le moment.',
    retry: 'Réessayer',
    continueSection: 'Continuer l’apprentissage',
    continueBadge: 'Continuer l’apprentissage',
    percentDone: '% terminé',
    resume: 'Reprendre la leçon',
    viewCourse: 'Voir le cours',
    allDone: 'Tous vos cours sont terminés',
    nothingYet: 'Vous n’êtes inscrit à aucun cours pour le moment',
    browseHint: 'Parcourez le catalogue pour vous inscrire à un cours de votre cursus.',
    explore: 'Explorer les cours',
    inProgress: 'En cours',
    exploreCatalogue: 'Explorer le catalogue',
    noInProgress: 'Aucun cours en cours. Choisissez un cours dans le catalogue pour commencer.',
    completed: 'Formations terminées',
    completedCount: (n: number) => `${n} terminé(s)`,
  },
  ar: {
    greeting: (name: string) => `مرحباً، ${name}`,
    fallbackName: 'طالبنا',
    subtitle: 'مرحباً بك في مساحتك التعليمية. واصل تقدمك في دراستك الطبية.',
    quickAccess: 'الوصول السريع',
    shortcuts: {
      courses: { label: 'كتالوج الدورات', desc: 'استكشف الوحدات النظرية والتطبيقية' },
      qcm: { label: 'بنك أسئلة QCM', desc: 'تدرب على ملفات سريرية واختبر معلوماتك' },
      opportunities: {
        label: 'الفرص والتدريب',
        desc: 'عروض المستشفيات والتدريبات والأطروحات',
      },
      questions: { label: 'أسئلتي الطبية', desc: 'اطرح استفساراتك وتابع إجابات الأساتذة' },
    },
    errorTitle: 'تعذر التحميل',
    errorBody: 'تعذر تحميل دوراتك حالياً.',
    retry: 'إعادة المحاولة',
    continueSection: 'متابعة التعلم',
    continueBadge: 'متابعة التعلم',
    percentDone: '% مكتمل',
    resume: 'استئناف الدرس',
    viewCourse: 'تفاصيل المقرر',
    allDone: 'لقد أكملت جميع دوراتك بنجاح!',
    nothingYet: 'لم تسجل في أي دورة بعد',
    browseHint: 'تصفح الكتالوج للتسجيل في مقرر يطابق مرحلتك الدراسية.',
    explore: 'استكشاف المقررات',
    inProgress: 'دوراتي قيد التقدم',
    exploreCatalogue: 'تصفح كل الكتالوج',
    noInProgress: 'ليس لديك أي دورة قيد الدراسة حالياً.',
    completed: 'المقررات المكتملة',
    completedCount: (n: number) => `${n} مكتمل`,
  },
} as const;

const SHORTCUTS: {
  id: ShortcutId;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  to: string;
  backdrop: CardBackdropVariant;
}[] = [
  { id: 'courses', icon: BookOpenIcon, to: '/courses', backdrop: 'helix' },
  { id: 'qcm', icon: ExamIcon, to: '/qcm', backdrop: 'pulse' },
  { id: 'opportunities', icon: FirstAidKitIcon, to: '/opportunities', backdrop: 'rings' },
  { id: 'questions', icon: QuestionIcon, to: '/questions', backdrop: 'molecules' },
];

/** `/learn` (spec §9): Continue learning card and the viewer's enrolled courses with progress. */
export const MyLearningPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const t = STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];

  const enrollmentsQuery = useQuery({
    queryKey: queryKeys.enrollments,
    queryFn: getMyEnrollments,
  });
  const continueQuery = useQuery({
    queryKey: queryKeys.continueLearning,
    queryFn: getMyContinueLearning,
  });

  const isLoading = enrollmentsQuery.isPending || continueQuery.isPending;
  const isError = enrollmentsQuery.isError || continueQuery.isError;
  const retry = () => {
    void enrollmentsQuery.refetch();
    void continueQuery.refetch();
  };

  const enrollments = enrollmentsQuery.data ?? [];
  const inProgress = enrollments.filter((item) => !isEnrollmentCompleted(item));
  const completed = enrollments.filter(isEnrollmentCompleted);
  const resume = continueQuery.data ?? null;
  const resumeEnrollment = resume
    ? enrollments.find((item) => item.course.slug === resume.courseSlug)
    : undefined;

  return (
    <StudentShell
      stickyHeader={false}
      title={t.greeting(user?.firstName || t.fallbackName)}
      subtitle={t.subtitle}
    >
      <div className="flex flex-col gap-[var(--space-6)] sm:gap-[var(--space-8)]">
        <section aria-label={t.quickAccess}>
          <div className="grid grid-cols-1 gap-[var(--space-4)] sm:grid-cols-2 lg:grid-cols-4">
            {SHORTCUTS.map((item, idx) => {
              const Icon = item.icon;
              const strings = t.shortcuts[item.id];
              const delayStep = Math.min(idx + 1, 4) as ScrollSlideUpDelayStep;
              return (
                <ScrollSlideUp key={item.id} className="h-full w-full" delayStep={delayStep}>
                  <Link
                    to={item.to}
                    className="origami-grad-sky group relative flex h-full items-start gap-3.5 overflow-hidden rounded-[var(--radius-xl)] border border-transparent p-4 text-brand-navy shadow-[var(--shadow-soft)] origami-transition hover:-translate-y-0.5 hover:border-brand-azure/60 hover:shadow-[var(--shadow-elevated)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-azure"
                  >
                    <CardCornerMoleculeBackdrop variant={item.backdrop} tone="sky" />
                    <Icon
                      className="relative z-10 mt-0.5 h-6 w-6 shrink-0 text-brand-azure transition-transform group-hover:scale-110"
                      aria-hidden={true}
                    />
                    <div className="relative z-10 flex min-w-0 flex-col">
                      <span className="truncate text-sm font-bold text-brand-navy transition-colors group-hover:text-brand-azure">
                        {strings.label}
                      </span>
                      <span className="mt-0.5 line-clamp-1 text-xs text-brand-navy/75">
                        {strings.desc}
                      </span>
                    </div>
                  </Link>
                </ScrollSlideUp>
              );
            })}
          </div>
        </section>

        {isLoading ? (
          <div className="flex flex-col gap-[var(--space-6)]" aria-busy="true">
            <Card
              variant="default"
              padding="none"
              className="h-[180px] animate-pulse rounded-[var(--radius-xl)] shadow-[var(--shadow-soft)]"
            />
            <div className="grid grid-cols-1 gap-[var(--space-4)] md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((idx) => (
                <Card
                  key={idx}
                  variant="default"
                  padding="none"
                  className="h-[310px] animate-pulse rounded-[var(--radius-xl)] shadow-[var(--shadow-soft)]"
                />
              ))}
            </div>
          </div>
        ) : isError ? (
          <Alert
            variant="danger"
            title={t.errorTitle}
            action={
              <Button
                variant="outline"
                size="sm"
                leftIcon={<ArrowsClockwiseIcon className="h-4 w-4" />}
                onClick={retry}
              >
                {t.retry}
              </Button>
            }
          >
            {t.errorBody}
          </Alert>
        ) : (
          <div className="flex flex-col gap-[var(--space-8)] sm:gap-[var(--space-10)]">
            {(resume || inProgress.length === 0) && (
              <section aria-label={t.continueSection}>
                <ScrollSlideUp className="w-full" delayStep={0}>
                  {resume ? (
                    <Card
                      variant="default"
                      padding="none"
                      className="overflow-hidden rounded-[var(--radius-xl)] p-5 shadow-[var(--shadow-soft)] sm:p-6 lg:p-7"
                    >
                      <div className="mb-[var(--space-2)] flex flex-wrap items-center gap-2">
                        <Badge variant="info" icon={<PlayIcon className="h-3 w-3" />}>
                          {t.continueBadge}
                        </Badge>
                      </div>
                      <h2 className="text-xl font-bold leading-snug text-ink-primary sm:text-2xl">
                        {resume.courseTitle}
                      </h2>
                      <p className="mt-[var(--space-2)] truncate text-sm font-medium text-ink-secondary">
                        {resume.lessonTitle}
                      </p>

                      {resumeEnrollment && (
                        <div className="mt-[var(--space-4)] max-w-md">
                          <p className="mb-1.5 text-xs font-semibold text-ink-secondary">
                            {resumeEnrollment.progress.percent}
                            {t.percentDone}
                          </p>
                          <Progress value={resumeEnrollment.progress.percent} className="h-1.5" />
                        </div>
                      )}

                      <div className="mt-[var(--space-5)] flex flex-wrap items-center gap-[var(--space-3)]">
                        <Button
                          variant="primary"
                          size="md"
                          leftIcon={<PlayIcon className="h-4 w-4" />}
                          onClick={() =>
                            navigate(learnLessonPath(resume.courseSlug, resume.lessonId))
                          }
                        >
                          {t.resume}
                        </Button>
                        <Button
                          variant="outline"
                          size="md"
                          onClick={() =>
                            navigate(`/courses/${encodeURIComponent(resume.courseSlug)}`)
                          }
                        >
                          {t.viewCourse}
                        </Button>
                      </div>
                    </Card>
                  ) : (
                    <Card
                      variant="default"
                      padding="none"
                      className="rounded-[var(--radius-xl)] p-6 shadow-[var(--shadow-soft)] sm:p-8"
                    >
                      <div className="flex flex-col justify-between gap-[var(--space-4)] sm:flex-row sm:items-center">
                        <div>
                          <h2 className="text-lg font-bold text-ink-primary">
                            {enrollments.length > 0 ? t.allDone : t.nothingYet}
                          </h2>
                          <p className="mt-1 text-sm text-ink-secondary">{t.browseHint}</p>
                        </div>
                        <Button
                          variant="primary"
                          size="md"
                          rightIcon={<ArrowRightIcon className="h-4 w-4 rtl:rotate-180" />}
                          onClick={() => navigate('/courses')}
                        >
                          {t.explore}
                        </Button>
                      </div>
                    </Card>
                  )}
                </ScrollSlideUp>
              </section>
            )}

            {enrollments.length > 0 && (
              <section aria-labelledby="in-progress-heading">
                <div className="mb-[var(--space-4)] flex items-center justify-between gap-3">
                  <h2 id="in-progress-heading" className="text-xl font-bold text-ink-primary">
                    {t.inProgress}
                  </h2>
                  <Link
                    to="/courses"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-brand-azure hover:underline"
                  >
                    <span>{t.exploreCatalogue}</span>
                    <ArrowRightIcon className="h-3.5 w-3.5 rtl:rotate-180" />
                  </Link>
                </div>

                {inProgress.length === 0 ? (
                  <Card
                    variant="default"
                    padding="none"
                    className="rounded-[var(--radius-xl)] p-6 text-center text-sm text-ink-muted shadow-[var(--shadow-soft)]"
                  >
                    {t.noInProgress}
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 gap-[var(--space-4)] md:grid-cols-2 lg:grid-cols-3">
                    {inProgress.map((enrollment, idx) => (
                      <ScrollSlideUp
                        key={enrollment.course.id}
                        className="h-full w-full"
                        delayStep={(idx % 3) as ScrollSlideUpDelayStep}
                      >
                        <EnrolledCourseCard enrollment={enrollment} />
                      </ScrollSlideUp>
                    ))}
                  </div>
                )}
              </section>
            )}

            {completed.length > 0 && (
              <section aria-labelledby="completed-heading">
                <div className="mb-[var(--space-4)] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <CheckCircleIcon className="h-5 w-5 text-semantic-success-text" />
                    <h2 id="completed-heading" className="text-xl font-bold text-ink-primary">
                      {t.completed}
                    </h2>
                  </div>
                  <span className="text-xs font-semibold text-ink-muted">
                    {t.completedCount(completed.length)}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-[var(--space-4)] md:grid-cols-2 lg:grid-cols-3">
                  {completed.map((enrollment, idx) => (
                    <ScrollSlideUp
                      key={enrollment.course.id}
                      className="h-full w-full"
                      delayStep={(idx % 3) as ScrollSlideUpDelayStep}
                    >
                      <EnrolledCourseCard enrollment={enrollment} />
                    </ScrollSlideUp>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </StudentShell>
  );
};

export default MyLearningPage;
