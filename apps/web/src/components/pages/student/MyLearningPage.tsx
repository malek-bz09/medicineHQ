'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from '@/i18n/navigation';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Play,
  Plus,
  RefreshCw,
} from 'lucide-react';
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

  const [data, setData] = useState<MyLearningData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isTeacher = user?.role === 'teacher';
  const studentAcademicYear = isTeacher
    ? 'Interne / Résident'
    : user?.academicLevel || 'DFASM2 (5e année)';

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

  return (
    <StudentShell
      title="Mes cours"
      subtitle="Reprenez votre dernière leçon et suivez la progression de vos formations."
      headerAction={
        isTeacher ? (
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="outline"
              size="md"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => navigate('/teach/courses?new=1')}
            >
              Créer un cours
            </Button>
            <Button
              variant="primary"
              size="md"
              rightIcon={<ArrowRight className="h-4 w-4" />}
              onClick={() => navigate('/teach')}
            >
              Access dashboard
            </Button>
          </div>
        ) : undefined
      }
    >
      {isLoading ? (
        <div className="flex flex-col gap-[var(--space-6)]">
          <div className="h-[220px] rounded-[var(--radius-md)] bg-surface-primary animate-pulse border border-line-subtle" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-[var(--space-5)]">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-[310px] rounded-[var(--radius-md)] bg-surface-primary animate-pulse border border-line-subtle"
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
              leftIcon={<RefreshCw className="h-4 w-4" />}
              onClick={() => void loadMyLearning()}
            >
              Réessayer
            </Button>
          }
        >
          {error || 'Une erreur inattendue est survenue.'}
        </Alert>
      ) : (
        <div className="flex flex-col gap-[var(--space-10)]">
          {/* 1. Large Continue Learning Card */}
          <section aria-label="Continuer l’apprentissage">
            {data.continueLearning && continueProgress ? (
              <Card
                variant="folded"
                padding="lg"
                className="shadow-[var(--shadow-soft)] overflow-hidden"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-[var(--space-6)] items-center">
                  <div className="lg:col-span-4 aspect-[16/9] rounded-[var(--radius-sm)] overflow-hidden bg-surface-secondary border border-line-subtle">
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
                      <Badge variant="info" icon={<Play className="h-3 w-3" />}>
                        Continuer l’apprentissage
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
                          {continueProgress.percentage}% terminé
                        </span>
                      </div>
                      <Progress value={continueProgress.percentage} className="h-1.5" />
                    </div>

                    <div className="mt-[var(--space-5)] flex flex-wrap items-center gap-[var(--space-3)]">
                      <Button
                        variant="primary"
                        size="md"
                        leftIcon={<Play className="h-4 w-4" />}
                        onClick={() =>
                          navigate(
                            `/courses/${data.continueLearning!.course.id}/learn/${data.continueLearning!.lesson.id}`
                          )
                        }
                      >
                        Reprendre la leçon
                      </Button>
                      <Button
                        variant="outline"
                        size="md"
                        onClick={() =>
                          navigate(`/courses/${data.continueLearning!.course.id}`)
                        }
                      >
                        Voir le cours
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            ) : (
              <Card variant="layered" padding="lg">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[var(--space-4)]">
                  <div>
                    <h2 className="text-lg font-bold text-ink-primary">
                      {data.completedCourses.length > 0
                        ? 'Tous vos cours en cours sont terminés'
                        : 'Aucun cours en cours pour le moment'}
                    </h2>
                    <p className="mt-1 text-sm text-ink-secondary">
                      Parcourez le catalogue pour vous inscrire à un nouveau cours de votre cursus.
                    </p>
                  </div>
                  <Button
                    variant="primary"
                    size="md"
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                    onClick={() => navigate('/courses')}
                  >
                    Explorer les cours
                  </Button>
                </div>
              </Card>
            )}
          </section>

          {/* 2. Enrolled Courses In Progress */}
          <section aria-labelledby="in-progress-heading">
            <div className="flex items-center justify-between gap-3 mb-[var(--space-4)]">
              <h2 id="in-progress-heading" className="text-xl font-bold text-ink-primary">
                En cours
              </h2>
              <Link
                to="/courses"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-azure hover:underline"
              >
                <span>Parcourir le catalogue</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {data.inProgressCourses.length === 0 ? (
              <Card variant="layered" padding="md">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3 text-sm text-ink-secondary">
                    <BookOpen className="h-5 w-5 text-brand-azure shrink-0" />
                    <span>Vous n’avez aucun cours en cours de lecture.</span>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => navigate('/courses')}>
                    Trouver un cours
                  </Button>
                </div>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-[var(--space-5)]">
                {data.inProgressCourses.map(({ course, enrollment }) => (
                  <CourseCard
                    key={course.id}
                    course={course}
                    enrollment={enrollment}
                    studentAcademicYear={studentAcademicYear}
                    showProgress
                  />
                ))}
              </div>
            )}
          </section>

          {/* 3. Pending Admin Approvals (if any) */}
          {data.pendingCourses.length > 0 && (
            <section aria-labelledby="pending-courses-heading">
              <div className="mb-[var(--space-4)]">
                <h2 id="pending-courses-heading" className="text-xl font-bold text-ink-primary">
                  En attente d’approbation
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-[var(--space-5)]">
                {data.pendingCourses.map(({ course, enrollment }) => (
                  <CourseCard
                    key={course.id}
                    course={course}
                    enrollment={enrollment}
                    studentAcademicYear={studentAcademicYear}
                    showProgress={false}
                  />
                ))}
              </div>
            </section>
          )}

          {/* 4. Completed Section (100% progress) */}
          <section aria-labelledby="completed-heading">
            <div className="flex items-center gap-2 mb-[var(--space-4)]">
              <CheckCircle2 className="h-5 w-5 text-brand-azure" strokeWidth={1.85} />
              <h2 id="completed-heading" className="text-xl font-bold text-ink-primary">
                Terminés
              </h2>
            </div>

            {data.completedCourses.length === 0 ? (
              <Card variant="layered" padding="md">
                <p className="text-sm text-ink-muted">
                  Les cours dont vous aurez validé 100 % des leçons apparaîtront automatiquement ici.
                </p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-[var(--space-5)]">
                {data.completedCourses.map(({ course, enrollment }) => (
                  <CourseCard
                    key={course.id}
                    course={course}
                    enrollment={enrollment}
                    studentAcademicYear={studentAcademicYear}
                    showProgress
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </StudentShell>
  );
};

export default MyLearningPage;
