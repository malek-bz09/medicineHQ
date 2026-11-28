'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { Link, useNavigate } from '@/i18n/navigation';
import {
  ArrowRightIcon,
  ArrowsClockwiseIcon,
  BookOpenIcon,
  CheckCircleIcon,
  ExamIcon,
  FirstAidKitIcon,
  GraduationCapIcon,
  PlayIcon,
  PlusIcon,
  QuestionIcon,
} from '@phosphor-icons/react';
import { resolveAssetUrl } from '@/assets/media';
import { StudentShell } from '@/components/layout';
import { CourseCard } from '@/components/student/CourseCard';
import { LESSON_TYPE_LABELS, LessonTypeIcon } from '@/components/student/LessonTypeIcon';
import { Alert, Badge, Button, Card } from '@/components/ui';
import { Progress } from '@/components/ui/shadcn/progress';
import { useAuth } from '@/hooks/useAuth';
import {
  computeCourseProgress,
  getMyLearningData,
  type MyLearningData,
} from '@/lib/api';

export const MyLearningPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const locale = useLocale();
  const isAr = locale === 'ar';

  const [data, setData] = useState<MyLearningData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isTeacher = user?.role === 'teacher';
  const studentAcademicYear = isTeacher
    ? 'Interne / Résident'
    : user?.academicLevel || 'DFASM2 (5e année)';
  const studentFirstName = user?.firstName || (isAr ? 'طالبنا' : 'Étudiant');

  const loadMyLearning = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await getMyLearningData();
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Impossible de charger vos cours pour le moment.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMyLearning();
  }, [loadMyLearning]);

  const continueProgress = data?.continueLearning
    ? computeCourseProgress(
        data.continueLearning.enrollment.completedLessonIds,
        data.continueLearning.course.lessonsCount
      )
    : null;

  const quickShortcuts = [
    {
      id: 'courses',
      labelFr: 'Catalogue des cours',
      labelAr: 'كتالوج الدورات',
      descFr: 'Explorez tous les modules théoriques et pratiques',
      descAr: 'استكشف الوحدات النظرية والسريرية',
      icon: BookOpenIcon,
      to: '/courses',
      color: 'text-brand-azure',
    },
    {
      id: 'qcm',
      labelFr: 'Banque QCM',
      labelAr: 'بنك أسئلة QCM',
      descFr: 'Entraînez-vous sur des dossiers progressifs',
      descAr: 'تدرب على ملفات سريرية واختبر معلوماتك',
      icon: ExamIcon,
      to: '/qcm',
      color: 'text-emerald-600',
    },
    {
      id: 'opportunities',
      labelFr: 'Opportunités & Stages',
      labelAr: 'الفرص والتدريب',
      descFr: 'Offres hospitalières, gardes et thèses',
      descAr: 'عروض المستشفيات والتدريبات والأطروحات',
      icon: FirstAidKitIcon,
      to: '/opportunities',
      color: 'text-indigo-600',
    },
    {
      id: 'questions',
      labelFr: 'Mes questions médicales',
      labelAr: 'أسئلتي الطبية',
      descFr: 'Posez vos questions et consultez les réponses',
      descAr: 'اطرح استفساراتك وتابع إجابات الأساتذة',
      icon: QuestionIcon,
      to: '/questions',
      color: 'text-amber-600',
    },
  ];

  return (
    <StudentShell
      stickyHeader={false}
      title={
        isAr
          ? `مرحباً، د. ${studentFirstName}`
          : `Bonjour, ${studentFirstName}`
      }
      subtitle={
        isAr
          ? 'مرحباً بك في مساحتك التعليمية. واصل تقدمك في دراستك الطبية.'
          : 'Ravi de vous revoir. Poursuivez votre formation médicale là où vous vous étiez arrêté.'
      }
      headerAction={
        isTeacher ? (
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="outline"
              size="md"
              leftIcon={<PlusIcon className="h-4 w-4" />}
              onClick={() => navigate('/teach/courses?new=1')}
            >
              Créer un cours
            </Button>
            <Button
              variant="primary"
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
      <div className="flex flex-col gap-[var(--space-6)] sm:gap-[var(--space-8)]">
        {/* Quick Access Shortcuts Grid */}
        <section aria-label={isAr ? 'الوصول السريع' : 'Accès rapide'}>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {quickShortcuts.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.id}
                  to={item.to}
                  className="glass-panel group rounded-[var(--radius-xl)] p-4 origami-transition hover:shadow-[var(--shadow-elevated)] hover:-translate-y-0.5 flex items-start gap-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-azure"
                >
                  <div
                    className={`shrink-0 flex items-center justify-center pt-0.5 ${item.color} group-hover:scale-110 transition-transform`}
                  >
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm font-bold text-ink-primary group-hover:text-brand-azure truncate transition-colors">
                      {isAr ? item.labelAr : item.labelFr}
                    </span>
                    <span className="text-xs text-ink-muted line-clamp-1 mt-0.5">
                      {isAr ? item.descAr : item.descFr}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {isLoading ? (
          <div className="flex flex-col gap-[var(--space-6)]">
            <div className="glass-panel h-[220px] rounded-[var(--radius-xl)] animate-pulse" />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-[var(--space-5)]">
              {[1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="glass-panel h-[310px] rounded-[var(--radius-xl)] animate-pulse"
                />
              ))}
            </div>
          </div>
        ) : error || !data ? (
          <Alert
            variant="danger"
            title="Chargement impossible"
            action={
              <Button
                variant="outline"
                size="sm"
                leftIcon={<ArrowsClockwiseIcon className="h-4 w-4" />}
                onClick={() => void loadMyLearning()}
              >
                Réessayer
              </Button>
            }
          >
            {error || 'Une erreur inattendue est survenue.'}
          </Alert>
        ) : (
          <div className="flex flex-col gap-[var(--space-8)] sm:gap-[var(--space-10)]">
            {/* 1. Large Continue Learning Card */}
            <section aria-label="Continuer l’apprentissage">
              {data.continueLearning && continueProgress ? (
                <div className="glass-panel rounded-[var(--radius-xl)] p-5 sm:p-6 lg:p-7 shadow-[var(--shadow-soft)] overflow-hidden">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-[var(--space-6)] items-center">
                    <div className="lg:col-span-4 aspect-[16/9] rounded-[var(--radius-md)] overflow-hidden bg-surface-secondary border border-line-subtle">
                      <img
                        src={resolveAssetUrl(data.continueLearning.course.coverUrl)}
                        alt={data.continueLearning.course.title}
                        loading="eager"
                        decoding="async"
                        fetchPriority="high"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </div>

                    <div className="lg:col-span-8 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-[var(--space-2)]">
                        <Badge variant="info" icon={<PlayIcon className="h-3 w-3" />}>
                          {isAr ? 'متابعة التعلم' : 'Continuer l’apprentissage'}
                        </Badge>
                        <span className="text-xs font-medium text-ink-muted">
                          {data.continueLearning.course.academicModule} ·{' '}
                          {data.continueLearning.course.academicYear}
                        </span>
                      </div>

                      <h2 className="text-xl sm:text-2xl font-bold text-ink-primary leading-snug">
                        {data.continueLearning.course.title}
                      </h2>

                      <div className="mt-[var(--space-2)] flex items-center gap-2 text-sm text-ink-secondary">
                        <LessonTypeIcon
                          type={data.continueLearning.lesson.type}
                          className="h-4 w-4 text-brand-azure shrink-0"
                        />
                        <span className="truncate font-medium text-ink-primary">
                          {data.continueLearning.lesson.title}
                        </span>
                        <span className="text-xs text-ink-muted shrink-0">
                          ({LESSON_TYPE_LABELS[data.continueLearning.lesson.type]})
                        </span>
                      </div>

                      {/* Thin Progress Bar */}
                      <div className="mt-[var(--space-4)] max-w-md">
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="font-semibold text-ink-secondary">
                            {continueProgress.percentage}% {isAr ? 'مكتمل' : 'terminé'}
                          </span>
                        </div>
                        <Progress value={continueProgress.percentage} className="h-1.5" />
                      </div>

                      <div className="mt-[var(--space-5)] flex flex-wrap items-center gap-[var(--space-3)]">
                        <Button
                          variant="primary"
                          size="md"
                          leftIcon={<PlayIcon className="h-4 w-4" />}
                          onClick={() =>
                            navigate(
                              `/courses/${data.continueLearning!.course.slug}/learn/${data.continueLearning!.lesson.id}`
                            )
                          }
                        >
                          {isAr ? 'استئناف الدرس' : 'Reprendre la leçon'}
                        </Button>
                        <Button
                          variant="outline"
                          size="md"
                          onClick={() =>
                            navigate(`/courses/${data.continueLearning!.course.slug}`)
                          }
                        >
                          {isAr ? 'تفاصيل المقرر' : 'Voir le cours'}
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="glass-panel rounded-[var(--radius-xl)] p-6 sm:p-8">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[var(--space-4)]">
                    <div>
                      <h2 className="text-lg font-bold text-ink-primary">
                        {data.completedCourses.length > 0
                          ? isAr
                            ? 'لقد أكملت جميع دوراتك الحالية بنجاح!'
                            : 'Tous vos cours en cours sont terminés'
                          : isAr
                            ? 'لا توجد دورات قيد المتابعة حالياً'
                            : 'Aucun cours en cours pour le moment'}
                      </h2>
                      <p className="mt-1 text-sm text-ink-secondary">
                        {isAr
                          ? 'تصفح الكتالوج للتسجيل في مقرر جديد يطابق مرحلتك الدراسية.'
                          : 'Parcourez le catalogue pour vous inscrire à un nouveau cours de votre cursus.'}
                      </p>
                    </div>
                    <Button
                      variant="primary"
                      size="md"
                      rightIcon={<ArrowRightIcon className="h-4 w-4" />}
                      onClick={() => navigate('/courses')}
                    >
                      {isAr ? 'استكشاف المقررات' : 'Explorer les cours'}
                    </Button>
                  </div>
                </div>
              )}
            </section>

            {/* 2. Enrolled Courses In Progress */}
            <section aria-labelledby="in-progress-heading">
              <div className="flex items-center justify-between gap-3 mb-[var(--space-4)]">
                <h2 id="in-progress-heading" className="text-xl font-bold text-ink-primary">
                  {isAr ? 'دوراتي قيد التقدم' : 'En cours'}
                </h2>
                <Link
                  to="/courses"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-azure hover:underline"
                >
                  <span>{isAr ? 'تصفح كل الكتالوج' : 'Explorer le catalogue'}</span>
                  <ArrowRightIcon className="h-3.5 w-3.5" />
                </Link>
              </div>

              {data.inProgressCourses.length === 0 ? (
                <div className="glass-panel rounded-[var(--radius-xl)] p-6 text-center text-sm text-ink-muted">
                  {isAr
                    ? 'ليس لديك أي دورة قيد الدراسة حالياً.'
                    : 'Aucun cours en cours. Choisissez un cours dans le catalogue pour commencer.'}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-[var(--space-5)]">
                  {data.inProgressCourses.map(({ course, enrollment }) => (
                    <CourseCard
                      key={course.id}
                      course={course}
                      enrollment={enrollment}
                      studentAcademicYear={studentAcademicYear}
                      showProgress={true}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* 3. Completed Courses */}
            {data.completedCourses.length > 0 && (
              <section aria-labelledby="completed-heading">
                <div className="flex items-center justify-between gap-3 mb-[var(--space-4)]">
                  <div className="flex items-center gap-2">
                    <CheckCircleIcon className="h-5 w-5 text-semantic-success-text" />
                    <h2 id="completed-heading" className="text-xl font-bold text-ink-primary">
                      {isAr ? 'المقررات المكتملة' : 'Formations terminées'}
                    </h2>
                  </div>
                  <span className="text-xs font-semibold text-ink-muted">
                    {data.completedCourses.length} {isAr ? 'مكتمل' : 'terminé(s)'}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-[var(--space-5)]">
                  {data.completedCourses.map(({ course, enrollment }) => (
                    <CourseCard
                      key={course.id}
                      course={course}
                      enrollment={enrollment}
                      studentAcademicYear={studentAcademicYear}
                      showProgress={true}
                    />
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
