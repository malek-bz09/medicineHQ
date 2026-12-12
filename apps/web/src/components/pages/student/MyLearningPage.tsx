'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { Link, useNavigate } from '@/i18n/navigation';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRightIcon,
  ArrowsClockwiseIcon,
  BookOpenIcon,
  CheckCircleIcon,
  ClockIcon,
  PlayIcon,
} from '@phosphor-icons/react';
import { resolveAssetUrl } from '@/assets/media';
import { StudentShell } from '@/components/layout';
import { StudentActivityChart } from '@/components/student/StudentActivityChart';
import { Alert, Button, Card, ScrollSlideUp } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import {
  computeCourseProgress,
  getCreatorLiveSessions,
  getOpportunities,
  getMyLearningData,
  getStudentActivity,
  type LiveSession,
  type MyLearningData,
  type Opportunity,
  type StudentActivityDay,
} from '@/lib/api';

const MY_LEARNING_TITLE = 'Mon apprentissage';
const MotionCard = motion.create(Card);
const formatPercentage = (percentage: number, locale: string) =>
  new Intl.NumberFormat(locale === 'ar' ? 'ar-DZ' : 'fr-FR', {
    style: 'percent',
    maximumFractionDigits: 0,
  }).format(percentage / 100);
const formatLessonDuration = (minutes: number, locale: string) =>
  locale === 'ar' ? `${minutes} دقيقة` : `${minutes} min`;

const formatSessionDate = (date: string, time: string, locale: string) => {
  const dateTime = new Date(`${date}T${time}`);
  if (Number.isNaN(dateTime.getTime())) return `${date} · ${time}`;
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-DZ' : 'fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(dateTime);
};

const getLocalDate = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`;
};

export const MyLearningPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const locale = useLocale();
  const isAr = locale === 'ar';
  const prefersReducedMotion = useReducedMotion();

  const [data, setData] = useState<MyLearningData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [historyFilter, setHistoryFilter] = useState<'all' | 'in-progress' | 'completed'>('all');
  const [showAllCourses, setShowAllCourses] = useState(false);
  const [activity, setActivity] = useState<StudentActivityDay[]>([]);
  const [activityError, setActivityError] = useState<string | null>(null);
  const [latestOpportunity, setLatestOpportunity] = useState<Opportunity | null>(null);
  const [isOpportunityLoading, setIsOpportunityLoading] = useState(true);
  const [opportunityError, setOpportunityError] = useState<string | null>(null);
  const [upcomingSessions, setUpcomingSessions] = useState<LiveSession[]>([]);
  const [isSessionsLoading, setIsSessionsLoading] = useState(true);
  const [sessionsError, setSessionsError] = useState<string | null>(null);

  const isTeacher = user?.role === 'teacher';
  const studentId = user?.id;
  const studentFirstName = user?.firstName || (isAr ? 'طالبنا' : 'Étudiant');

  const loadMyLearning = useCallback(async () => {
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

  const loadActivity = useCallback(() => {
    if (!studentId) return;

    try {
      setActivity(getStudentActivity(studentId));
      setActivityError(null);
    } catch (err) {
      setActivityError(
        err instanceof Error
          ? err.message
          : 'Impossible de charger votre activité sur la plateforme.'
      );
    }
  }, [studentId]);

  const loadLatestOpportunity = useCallback(async () => {
    try {
      const opportunities = await getOpportunities();
      setLatestOpportunity(
        opportunities.find((opportunity) => opportunity.status === 'open') ??
          opportunities[0] ??
          null
      );
    } catch (err) {
      setOpportunityError(
        err instanceof Error
          ? err.message
          : 'Impossible de charger les dernières opportunités.'
      );
    } finally {
      setIsOpportunityLoading(false);
    }
  }, []);

  const loadUpcomingSessions = useCallback(async () => {
    try {
      const sessions = await getCreatorLiveSessions();
      const today = getLocalDate();
      setUpcomingSessions(
        sessions
          .filter(
            (session) =>
              session.status === 'live' ||
              (session.status === 'scheduled' && session.scheduledDate >= today)
          )
          .sort((a, b) =>
            `${a.scheduledDate}T${a.scheduledTime}`.localeCompare(
              `${b.scheduledDate}T${b.scheduledTime}`
            )
          )
          .slice(0, 3)
      );
    } catch (err) {
      setSessionsError(
        err instanceof Error
          ? err.message
          : 'Impossible de charger les prochaines sessions live.'
      );
    } finally {
      setIsSessionsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isTeacher) {
      navigate('/teach', { replace: true });
      return;
    }
    void Promise.resolve().then(loadMyLearning);
  }, [isTeacher, loadMyLearning, navigate]);

  useEffect(() => {
    if (!isTeacher) {
      void Promise.resolve().then(loadLatestOpportunity);
      void Promise.resolve().then(loadUpcomingSessions);
    }
  }, [isTeacher, loadLatestOpportunity, loadUpcomingSessions]);

  useEffect(() => {
    void Promise.resolve().then(loadActivity);
    const activityRefreshInterval = window.setInterval(loadActivity, 15_000);
    window.addEventListener('focus', loadActivity);
    window.addEventListener('storage', loadActivity);
    return () => {
      window.clearInterval(activityRefreshInterval);
      window.removeEventListener('focus', loadActivity);
      window.removeEventListener('storage', loadActivity);
    };
  }, [loadActivity]);

  const allLearningCourses = data
    ? [...data.inProgressCourses, ...data.completedCourses].sort((a, b) =>
        b.enrollment.enrolledAt.localeCompare(a.enrollment.enrolledAt)
      )
    : [];
  const historyCourses = allLearningCourses.filter(({ course, enrollment }) => {
    const isCompleted =
      computeCourseProgress(enrollment.completedLessonIds, course.lessonsCount)
        .percentage >= 100;
    return (
      historyFilter === 'all' ||
      (historyFilter === 'completed' ? isCompleted : !isCompleted)
    );
  });
  const visibleHistoryCourses = showAllCourses
    ? historyCourses
    : historyCourses.slice(0, 4);
  const lastPlayed = data?.lastPlayed ?? null;
  const lastPlayedProgress = lastPlayed
    ? computeCourseProgress(
        lastPlayed.enrollment.completedLessonIds,
        lastPlayed.course.lessonsCount
      )
    : null;
  const lastPlayedCover = lastPlayed
    ? resolveAssetUrl(lastPlayed.course.coverUrl)
    : null;
  const lastPlayedHref = lastPlayed
    ? `/courses/${lastPlayed.course.slug}/learn/${lastPlayed.lesson.id}`
    : null;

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
    >
      <div className="student-dashboard-content flex flex-col gap-[var(--space-5)] sm:gap-[var(--space-6)]">
        <section
          aria-label={isAr ? 'الإعلانات والجلسات المباشرة' : 'Annonces et sessions live'}
          className="grid grid-cols-1 items-stretch gap-[var(--space-4)] lg:grid-cols-[minmax(0,1fr)_minmax(340px,0.9fr)]"
        >
          <ScrollSlideUp className="h-full" innerClassName="h-full" delayStep={0}>
            <div className="group relative isolate flex min-h-[165px] items-start overflow-hidden rounded-[var(--radius-xl)] bg-brand-sky/90 p-4 text-left text-white shadow-[var(--shadow-soft)] origami-transition hover:shadow-[var(--shadow-elevated)] rtl:text-right sm:min-h-[190px] sm:p-6">
              <img
                src="/assets/images/opportunity-target.png"
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                className="pointer-events-none absolute bottom-[-26px] right-[-20px] z-0 h-36 w-36 object-contain sm:h-44 sm:w-44 rtl:right-auto rtl:left-[-20px]"
              />
              <div className="relative z-10 min-w-0 self-start pe-24 sm:pe-32">
                <span className="text-xs font-semibold uppercase tracking-[0.12em] text-white">
                  {isAr ? 'فرص جديدة' : 'À découvrir'}
                </span>
                <h2 className="mt-1.5 text-lg font-bold text-white sm:text-xl">
                  {isAr ? 'لا تفوّت الفرص الجديدة' : 'De nouvelles opportunités'}
                </h2>
                <p className="mt-1.5 line-clamp-2 text-sm text-white">
                  {latestOpportunity?.title ??
                    opportunityError ??
                    (isOpportunityLoading
                      ? isAr
                        ? 'جارٍ تحميل الفرص...'
                        : 'Chargement des opportunités...'
                      : isAr
                        ? 'لا توجد فرص منشورة حالياً'
                        : 'Aucune opportunité publiée pour le moment')}
                </p>
                <Link
                  to="/opportunities"
                  className="mt-4 inline-flex min-h-9 items-center gap-2 rounded-[var(--radius-sm)] bg-white/95 px-4 text-xs font-bold text-brand-navy shadow-[var(--shadow-soft)] origami-transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-sky"
                >
                  {isAr ? 'اكتشف' : 'Découvrir'}
                  <ArrowRightIcon className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </ScrollSlideUp>

          <MotionCard
            initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.02 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 0.72, ease: [0.16, 1, 0.3, 1], delay: 0.075 }
            }
            variant="default"
            padding="none"
            className="relative overflow-hidden rounded-[var(--radius-xl)] p-4 shadow-[var(--shadow-soft)] sm:p-6"
          >
            <img
              src="/assets/images/calendar-illustration.png"
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
              className="pointer-events-none absolute bottom-[-18px] right-[-18px] z-0 h-36 w-36 object-contain sm:h-44 sm:w-44"
            />
            <div className="relative z-10">
              <span className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
                {isAr ? 'على جدولك' : 'À votre agenda'}
              </span>
              <h2 className="mt-1.5 text-lg font-bold text-ink-primary sm:text-xl">
                {isAr ? 'الجلسات المباشرة القادمة' : 'Prochaines sessions live'}
              </h2>
                {isSessionsLoading ? (
                  <p className="mt-1.5 text-sm text-ink-secondary">
                    {isAr ? 'جارٍ تحميل الجلسات...' : 'Chargement des sessions...'}
                  </p>
                ) : sessionsError ? (
                  <p role="status" className="mt-1.5 text-sm text-semantic-danger-text">
                    {sessionsError}
                  </p>
                ) : upcomingSessions.length > 0 ? (
                  <ul className="mt-1.5 space-y-2.5">
                    {upcomingSessions.map((session) => (
                      <li
                        key={session.id}
                        className="border-t border-line-subtle pt-2.5 first:border-0 first:pt-0"
                      >
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0 flex-1">
                            <p className="line-clamp-1 text-sm font-semibold text-ink-primary">{session.title}</p>
                            <p className="mt-1 line-clamp-2 text-xs text-ink-secondary">
                              {session.description}
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
                              <span className="font-semibold text-ink-primary">{session.teacherName}</span>
                              <span>
                                {session.specialty} · {session.academicYear}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <ClockIcon className="h-3 w-3" aria-hidden="true" />
                                {formatSessionDate(
                                  session.scheduledDate,
                                  session.scheduledTime,
                                  locale
                                )}
                              </span>
                              <span>
                                {session.durationMinutes}{' '}
                                {isAr ? 'دقيقة' : 'min'}
                              </span>
                            </div>
                          </div>
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled
                            title={isAr ? 'زر تجريبي غير متاح بعد' : 'Bouton démo, bientôt disponible'}
                            className="self-start"
                          >
                            {isAr ? 'حضور (تجريبي)' : 'Participer (démo)'}
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1.5 text-sm text-ink-secondary">
                    {isAr
                      ? 'لا توجد جلسات مباشرة قادمة حالياً.'
                      : 'Aucune session live à venir pour le moment.'}
                  </p>
                )}
            </div>
          </MotionCard>
        </section>

        {isLoading ? (
          <div className="space-y-4">
            <div className="h-8 w-40 animate-pulse rounded bg-surface-tertiary" />
            <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.85fr)]">
              <div className="flex flex-col gap-4">
                <Card variant="default" padding="none" className="h-64 animate-pulse" />
                <Card variant="default" padding="none" className="h-52 animate-pulse" />
              </div>
              <Card variant="default" padding="none" className="h-full min-h-[480px] animate-pulse" />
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
                onClick={() => {
                  setIsLoading(true);
                  setError(null);
                  void loadMyLearning();
                }}
              >
                {isAr ? 'إعادة المحاولة' : 'Réessayer'}
              </Button>
            }
          >
            {error || 'Une erreur inattendue est survenue.'}
          </Alert>
        ) : (
          <section aria-labelledby="my-learning-heading" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="my-learning-heading" className="text-2xl font-bold text-ink-primary">
                {isAr ? 'تعلمي' : MY_LEARNING_TITLE}
              </h2>
              <Link
                to="/courses"
                className="inline-flex items-center gap-1 text-sm font-semibold text-brand-azure hover:underline"
              >
                <span>{isAr ? 'تصفح الدورات' : 'Explorer les cours'}</span>
                <ArrowRightIcon className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 items-stretch gap-[var(--space-4)] lg:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.85fr)]">
              <div className="flex min-w-0 flex-col gap-[var(--space-4)]">
              <ScrollSlideUp className="shrink-0" innerClassName="w-full" delayStep={1}>
                <Card
                  variant="default"
                  padding="none"
                  className="shrink-0 overflow-hidden rounded-[var(--radius-xl)] shadow-[var(--shadow-soft)]"
                >
              <div className="flex flex-col gap-3 border-b border-line-subtle p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                <div className="flex flex-wrap items-center gap-2" role="group" aria-label={isAr ? 'تصفية الدورات' : 'Filtrer les cours'}>
                  {([
                    ['all', isAr ? 'الكل' : 'Tous'],
                    ['in-progress', isAr ? 'قيد التقدم' : 'En cours'],
                    ['completed', isAr ? 'مكتمل' : 'Terminés'],
                  ] as const).map(([filter, label]) => (
                    <button
                      key={filter}
                      type="button"
                      aria-pressed={historyFilter === filter}
                      onClick={() => setHistoryFilter(filter)}
                      className={[
                        'min-h-9 rounded-[var(--radius-sm)] px-3 text-xs font-semibold origami-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-azure',
                        historyFilter === filter
                          ? 'bg-brand-navy text-white'
                          : 'bg-surface-secondary text-ink-secondary hover:bg-brand-sky/30',
                      ].join(' ')}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-medium text-ink-muted">
                    {isAr
                      ? `${historyCourses.length} دورات`
                      : `${historyCourses.length} cours`}
                  </span>
                  {historyCourses.length > 4 && (
                    <button
                      type="button"
                      aria-expanded={showAllCourses}
                      onClick={() => setShowAllCourses((expanded) => !expanded)}
                      className="text-xs font-semibold text-brand-azure hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-azure"
                    >
                      {isAr
                        ? showAllCourses
                          ? 'عرض أقل'
                          : 'عرض الكل'
                        : showAllCourses
                          ? 'Réduire'
                          : 'Voir tout'}
                    </button>
                  )}
                </div>
              </div>

              <div className="hidden grid-cols-[minmax(0,1.3fr)_minmax(180px,1.2fr)_minmax(120px,0.65fr)] gap-4 bg-surface-secondary/70 px-5 py-3 text-xs font-semibold text-ink-secondary sm:grid">
                <span>{isAr ? 'الدورة' : 'Cours'}</span>
                <span>{isAr ? 'التقدم' : 'Progression'}</span>
                <span>{isAr ? 'الحالة' : 'Statut'}</span>
              </div>

              {historyCourses.length > 0 ? (
                <ul className="divide-y divide-line-subtle">
                  {visibleHistoryCourses.map(({ course, enrollment }) => {
                    const progress = computeCourseProgress(
                      enrollment.completedLessonIds,
                      course.lessonsCount
                    );
                    const isCompleted = progress.percentage >= 100;
                    const coverUrl = resolveAssetUrl(course.coverUrl);

                    return (
                      <li
                        key={course.id}
                        className="grid grid-cols-1 items-center gap-3 px-4 py-3 sm:grid-cols-[minmax(0,1.3fr)_minmax(180px,1.2fr)_minmax(120px,0.65fr)] sm:gap-4 sm:px-5"
                      >
                        <Link
                          to={`/courses/${course.slug}`}
                          className="group flex min-w-0 items-center gap-3 focus-visible:outline-none focus-visible:underline"
                        >
                          <span className="grid h-10 w-10 shrink-0 overflow-hidden rounded-[var(--radius-sm)] border border-line-subtle bg-surface-secondary">
                            {coverUrl ? (
                              <img
                                src={coverUrl}
                                alt=""
                                loading="lazy"
                                decoding="async"
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <BookOpenIcon
                                className="m-auto h-5 w-5 text-brand-azure"
                                aria-hidden="true"
                              />
                            )}
                          </span>
                          <span className="min-w-0">
                            <span className="block line-clamp-1 text-sm font-bold text-ink-primary group-hover:text-brand-azure">
                              {course.title}
                            </span>
                            <span className="mt-1 block line-clamp-1 text-xs text-ink-muted">
                              {course.academicModule} · {course.academicYear}
                            </span>
                          </span>
                        </Link>

                        <div>
                          <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                            <span className="text-ink-secondary">
                              {isAr
                                ? `${progress.completedCount} من ${progress.totalCount} دروس`
                                : `${progress.completedCount} sur ${progress.totalCount} leçons`}
                            </span>
                            <span className="font-bold tabular-nums text-ink-primary">
                              {formatPercentage(progress.percentage, locale)}
                            </span>
                          </div>
                          <div
                            className="h-2 overflow-hidden rounded-full bg-surface-tertiary"
                            role="progressbar"
                            aria-label={
                              isAr
                                ? `تقدم ${course.title}`
                                : `Progression de ${course.title}`
                            }
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={progress.percentage}
                          >
                            <div
                              className="h-full rounded-full bg-brand-azure transition-[width] duration-500 ease-out"
                              style={{ width: `${progress.percentage}%` }}
                            />
                          </div>
                        </div>

                        <span
                          className={[
                            'inline-flex w-fit items-center gap-1.5 rounded-[var(--radius-sm)] px-2.5 py-1.5 text-xs font-semibold',
                            isCompleted
                              ? 'bg-brand-sky/40 text-brand-navy'
                              : 'bg-orange-100 text-orange-800',
                          ].join(' ')}
                        >
                          {isCompleted ? (
                            <CheckCircleIcon className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <ClockIcon className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          {isAr
                            ? isCompleted
                              ? 'مكتمل'
                              : 'قيد التقدم'
                            : isCompleted
                              ? 'Terminé'
                              : 'En cours'}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="p-5 text-sm text-ink-secondary">
                  {allLearningCourses.length === 0
                    ? isAr
                      ? 'سيظهر سجل دوراتك هنا بعد بدء التعلم.'
                      : 'Vos cours suivis apparaîtront ici dès que vous commencerez à apprendre.'
                    : isAr
                      ? 'لا توجد دورات في هذه الفئة.'
                      : 'Aucun cours dans cette catégorie.'}
                </p>
              )}
                </Card>
              </ScrollSlideUp>

              {activityError ? (
                <ScrollSlideUp delayStep={2}>
                  <Alert variant="danger" title={isAr ? 'تعذر تحميل النشاط' : 'Activité indisponible'}>
                    {activityError}
                  </Alert>
                </ScrollSlideUp>
              ) : (
                <ScrollSlideUp delayStep={2}>
                  <StudentActivityChart
                    activity={activity}
                    locale={locale}
                    className="lg:min-h-0"
                  />
                </ScrollSlideUp>
              )}
              </div>

              <ScrollSlideUp className="h-full min-w-0" innerClassName="w-full h-full" delayStep={3}>
                <Card
                  variant="default"
                  padding="none"
                  className="h-full overflow-hidden rounded-[var(--radius-xl)] shadow-[var(--shadow-soft)]"
                >
                {lastPlayed && lastPlayedProgress && lastPlayedHref ? (
                  <>
                    <Link
                      to={lastPlayedHref}
                      aria-label={
                        isAr
                          ? `استأنف ${lastPlayed.lesson.title}`
                          : `Reprendre ${lastPlayed.lesson.title}`
                      }
                      className="group relative m-3 block aspect-[1.3/1] overflow-hidden rounded-[var(--radius-lg)] bg-surface-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-azure"
                    >
                      {lastPlayedCover ? (
                        <img
                          src={lastPlayedCover}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-sky/50 via-surface-secondary to-brand-azure/20">
                          <BookOpenIcon
                            className="h-14 w-14 text-brand-navy/70"
                            aria-hidden="true"
                          />
                        </div>
                      )}
                      <div className="pointer-events-none absolute inset-0 rounded-[var(--radius-lg)] bg-gradient-to-b from-white/80 via-white/45 to-transparent backdrop-blur-[2px] [mask-image:linear-gradient(to_bottom,black_0%,black_20%,transparent_70%)]" />
                      <div className="pointer-events-none absolute left-4 right-16 top-4 text-left rtl:text-right">
                        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-brand-navy/70">
                          {isAr ? 'آخر دورة شاهدتها' : 'Dernier cours consulté'}
                        </p>
                        <p className="mt-1 text-base font-bold leading-tight text-brand-navy sm:text-lg">
                          {isAr ? 'استأنف المشاهدة' : 'Reprendre la lecture'}
                        </p>
                      </div>
                      <span className="absolute right-3 top-3 rounded-full bg-ink-primary/70 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm">
                        {formatLessonDuration(lastPlayed.lesson.durationMinutes, locale)}
                      </span>
                      <span className="absolute bottom-3 left-3 grid h-11 w-11 place-items-center rounded-full bg-white text-brand-navy shadow-[var(--shadow-elevated)] transition-transform group-hover:scale-105">
                        <PlayIcon className="ml-0.5 h-5 w-5" weight="fill" aria-hidden="true" />
                      </span>
                    </Link>

                    <div className="space-y-3 px-4 pb-4 sm:px-5 sm:pb-5">
                      <div>
                        <h4 className="line-clamp-2 text-base font-bold leading-snug text-ink-primary">
                          {lastPlayed.course.title}
                        </h4>
                        <p className="mt-1 line-clamp-2 text-sm text-ink-secondary">
                          {lastPlayed.lesson.title}
                        </p>
                        <p className="mt-1 text-xs text-ink-muted">
                          {lastPlayed.moduleTitle}
                        </p>
                      </div>

                      <div>
                        <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                          <span className="text-ink-secondary">
                            {isAr
                              ? `${lastPlayedProgress.completedCount} من ${lastPlayedProgress.totalCount} دروس`
                              : `${lastPlayedProgress.completedCount} sur ${lastPlayedProgress.totalCount} leçons`}
                          </span>
                          <span className="font-bold tabular-nums text-ink-primary">
                            {formatPercentage(lastPlayedProgress.percentage, locale)}
                          </span>
                        </div>
                        <div
                          className="h-2 overflow-hidden rounded-full bg-surface-tertiary"
                          role="progressbar"
                          aria-label={
                            isAr
                              ? `تقدم ${lastPlayed.course.title}`
                              : `Progression de ${lastPlayed.course.title}`
                          }
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={lastPlayedProgress.percentage}
                        >
                          <div
                            className="h-full rounded-full bg-brand-azure transition-[width] duration-500 ease-out"
                            style={{ width: `${lastPlayedProgress.percentage}%` }}
                          />
                        </div>
                      </div>

                      <Link
                        to={lastPlayedHref}
                        className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-[var(--radius-sm)] bg-brand-azure px-4 py-2 text-sm font-semibold text-white origami-transition hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-azure focus-visible:ring-offset-2"
                      >
                        {isAr
                          ? 'استأنف الدرس'
                          : lastPlayedProgress.percentage >= 100
                            ? 'Revoir la leçon'
                            : 'Reprendre la leçon'}
                        <ArrowRightIcon className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                      </Link>
                    </div>
                  </>
                ) : (
                  <div className="flex min-h-64 flex-col items-center justify-center p-5 text-center">
                    <PlayIcon className="h-9 w-9 text-brand-azure" aria-hidden="true" />
                    <p className="mt-3 font-semibold text-ink-primary">
                      {isAr ? 'لم تشاهد أي دورة بعد' : 'Aucun cours visionné récemment'}
                    </p>
                    <p className="mt-1 text-sm text-ink-secondary">
                      {isAr
                        ? 'ابدأ درساً وسيظهر هنا لمتابعته.'
                        : 'Commencez une leçon pour la retrouver ici.'}
                    </p>
                  </div>
                )}
                </Card>
              </ScrollSlideUp>
            </div>
          </section>
        )}
      </div>
    </StudentShell>
  );
};

export default MyLearningPage;
