'use client';

import React, { useMemo, useState } from 'react';
import { useLocale } from 'next-intl';
import { Link, useNavigate } from '@/i18n/navigation';
import {
  ArrowRightIcon,
  BookOpenIcon,
  BroadcastIcon,
  CalendarBlankIcon,
  CaretRightIcon,
  ChatCircleTextIcon,
  CheckCircleIcon,
  ExamIcon,
  PlusIcon,
  StarIcon,
  UsersIcon,
  WalletIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react';
import { Badge, Button, Card, ScrollSlideUp, type ScrollSlideUpDelayStep } from '@/components/ui';
import {
  computeCreatorAnalytics,
  type Course,
  type CreatorOverviewData,
  type Quiz,
} from '@/lib/api';
import {
  AnimatedSplineAreaChart,
  AnimatedSteppedDonutChart,
  type DonutSegment,
  type SplineSeriesPoint,
} from './OverviewAnalyticsCharts';

const STRINGS = {
  fr: {
    greeting: 'Bonjour, {name} !',
    spaceActive: 'Votre espace créateur MedHQ est actif',
    bullet1: 'Publiez des cours théoriques, formations pratiques, manuels et banques de QCM.',
    bullet2: 'Animez vos sessions live et répondez directement aux questions de vos étudiants.',
    bullet3: 'Suivez vos ventes nettes (85 % reversés) et demandez vos virements à tout moment.',
    newCourse: 'Nouveau cours',
    createQuiz: 'Créer un QCM',
    pendingQuestionsTitle: 'Questions étudiants en attente',
    pendingQuestionsSubtitle: 'Répondez directement pour enrichir la fiche publique de vos cours.',
    seeAll: 'Tout voir',
    allAnsweredTitle: 'Toutes les questions ont reçu une réponse',
    allAnsweredSubtitle: 'Les nouvelles interrogations de vos étudiants apparaîtront ici.',
    answer: 'Répondre',
    upcomingLivesTitle: 'Prochaines sessions Live',
    upcomingLivesSubtitle: 'Ateliers interactifs et webinaires',
    manage: 'Gérer',
    noSession: 'Aucune session planifiée',
    scheduleLive: 'Planifier un live',
    live: 'En direct',
    scheduled: 'Planifié',
    registeredLine: '{registered} / {max} inscrits · {duration} min',
    donutTitle: 'Répartition pédagogique',
    donutSubtitle: 'Complétion, scores QCM & satisfaction',
    tabCompletion: 'Parcours',
    tabQcm: 'QCM',
    tabReviews: 'Avis',
    emptyQcm: 'Les résultats QCM s’afficheront dès la première tentative enregistrée.',
    emptyReviews: 'Les avis étudiants s’afficheront dès les premières évaluations.',
    emptyCompletion: 'Les données de progression s’afficheront dès vos premières inscriptions.',
    attemptOne: '{count} tentative · Taux de réessai :',
    attemptMany: '{count} tentatives · Taux de réessai :',
    percent: '{value} %',
    quotedReview: '· « {comment} »',
    activeEnrollments: 'Inscriptions actives : {count}',
    zeroReviews: '0 avis',
    splineTitle: 'Courbe de rétention & Scores',
    splineSubtitleDropoff: 'Suivi leçon par leçon et identification du point de décrochage',
    splineSubtitleQcm: 'Évolution chronologique des scores et du taux de réessai QCM',
    tabLessons: 'Parcours leçons',
    tabQcmScores: 'Scores QCM',
    dropoffAt: 'Décrochage à la leçon {order} ·',
    fullProgress: 'Progression complète (100 %) sans décrochage',
    noProgress: 'Aucune progression active sur ce cours.',
    avgScore: 'Score moyen :',
    retake: '· Réessai :',
    seeCourses: 'Voir les cours',
    quizStudio: 'Studio QCM',
    recentCoursesTitle: 'Vos cours récents',
    recentCoursesSubtitle: 'Accès direct à l’éditeur de modules, leçons et supports téléchargeables.',
    filterAll: 'Tous',
    filterTheoretical: 'Théoriques',
    filterPractical: 'Pratiques',
    allCourses: 'Tous les cours',
    thTitle: 'Intitulé du cours',
    thFormat: 'Format · Année',
    thProgram: 'Programme',
    thPrice: 'Tarif',
    thAction: 'Action',
    practical: 'Pratique',
    theoretical: 'Théorique',
    programLine: '{modules} mod. · {lessons} leçons',
    free: 'Gratuit',
    edit: 'Éditer',
  },
  ar: {
    greeting: 'مرحبًا، {name}!',
    spaceActive: 'فضاء المنشئ الخاص بك على MedHQ مفعّل',
    bullet1: 'انشر دروسًا نظرية وتكوينات تطبيقية وكتيّبات وبنوك أسئلة متعددة الخيارات.',
    bullet2: 'نشّط جلساتك المباشرة وأجب مباشرة عن أسئلة طلابك.',
    bullet3: 'تابع مبيعاتك الصافية (85 % مستحقة لك) واطلب تحويلاتك في أي وقت.',
    newCourse: 'درس جديد',
    createQuiz: 'إنشاء اختبار',
    pendingQuestionsTitle: 'أسئلة الطلاب المعلّقة',
    pendingQuestionsSubtitle: 'أجب مباشرة لإثراء الصفحة العامة لدروسك.',
    seeAll: 'عرض الكل',
    allAnsweredTitle: 'تمت الإجابة عن جميع الأسئلة',
    allAnsweredSubtitle: 'ستظهر هنا الأسئلة الجديدة لطلابك.',
    answer: 'أجب',
    upcomingLivesTitle: 'الجلسات المباشرة القادمة',
    upcomingLivesSubtitle: 'ورشات تفاعلية وندوات عبر الإنترنت',
    manage: 'إدارة',
    noSession: 'لا توجد جلسة مبرمجة',
    scheduleLive: 'برمجة جلسة مباشرة',
    live: 'مباشر',
    scheduled: 'مبرمجة',
    registeredLine: '{registered} / {max} مسجّلين · {duration} د',
    donutTitle: 'التوزيع البيداغوجي',
    donutSubtitle: 'الإكمال ونتائج الاختبارات والرضا',
    tabCompletion: 'المسار',
    tabQcm: 'الاختبارات',
    tabReviews: 'التقييمات',
    emptyQcm: 'ستظهر نتائج الاختبارات بعد أول محاولة مسجّلة.',
    emptyReviews: 'ستظهر تقييمات الطلاب بعد أولى التقييمات.',
    emptyCompletion: 'ستظهر بيانات التقدّم بعد أولى التسجيلات.',
    attemptOne: '{count} محاولة · نسبة إعادة المحاولة:',
    attemptMany: '{count} محاولات · نسبة إعادة المحاولة:',
    percent: '{value} %',
    quotedReview: '· « {comment} »',
    activeEnrollments: 'التسجيلات النشطة: {count}',
    zeroReviews: '0 تقييم',
    splineTitle: 'منحنى الاحتفاظ والنتائج',
    splineSubtitleDropoff: 'متابعة درسًا بدرس وتحديد نقطة الانقطاع',
    splineSubtitleQcm: 'التطور الزمني للنتائج ولنسبة إعادة محاولة الاختبارات',
    tabLessons: 'مسار الدروس',
    tabQcmScores: 'نتائج الاختبارات',
    dropoffAt: 'انقطاع عند الدرس {order} ·',
    fullProgress: 'تقدّم كامل (100 %) دون انقطاع',
    noProgress: 'لا يوجد تقدّم نشط في هذا الدرس.',
    avgScore: 'متوسط النتيجة:',
    retake: '· إعادة المحاولة:',
    seeCourses: 'عرض الدروس',
    quizStudio: 'استوديو الاختبارات',
    recentCoursesTitle: 'دروسك الأخيرة',
    recentCoursesSubtitle: 'وصول مباشر إلى محرّر الوحدات والدروس والموارد القابلة للتنزيل.',
    filterAll: 'الكل',
    filterTheoretical: 'نظرية',
    filterPractical: 'تطبيقية',
    allCourses: 'كل الدروس',
    thTitle: 'عنوان الدرس',
    thFormat: 'الصيغة · السنة',
    thProgram: 'البرنامج',
    thPrice: 'السعر',
    thAction: 'إجراء',
    practical: 'تطبيقي',
    theoretical: 'نظري',
    programLine: '{modules} وحدة · {lessons} دروس',
    free: 'مجاني',
    edit: 'تعديل',
  },
} as const;

type StringKey = keyof (typeof STRINGS)['fr'];

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ''));
}

export interface CreatorOverviewSectionProps {
  data: CreatorOverviewData;
  teacherFirstName: string;
  courses?: Course[];
  quizzes?: Quiz[];
}

export const CreatorOverviewSection: React.FC<CreatorOverviewSectionProps> = ({
  data,
  teacherFirstName,
  courses,
  quizzes,
}) => {
  const navigate = useNavigate();
  const locale = useLocale() === 'ar' ? 'ar' : 'fr';
  const t = (key: StringKey) => STRINGS[locale][key];
  const [courseFilter, setCourseFilter] = useState<'all' | 'theoretical' | 'practical'>('all');
  const [donutMode, setDonutMode] = useState<'completion' | 'qcm' | 'reviews'>('completion');
  const [splineMode, setSplineMode] = useState<'dropoff' | 'qcm'>('dropoff');
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);

  const analytics = useMemo(
    () =>
      data.analytics ??
      computeCreatorAnalytics(
        courses ?? data.recentCourses,
        quizzes ?? [],
        [],
        []
      ),
    [data.analytics, courses, data.recentCourses, quizzes]
  );

  const donutConfig = useMemo<{
    segments: DonutSegment[];
    centerValue: string;
    centerLabel: string;
    emptyLabel: string;
  }>(() => {
    if (donutMode === 'qcm') {
      const avg = analytics.quizzes.averageScorePercent;
      if (analytics.quizzes.totalAttemptsCount === 0 || avg === null) {
        return {
          segments: [],
          centerValue: '—',
          centerLabel: 'Score QCM',
          emptyLabel: '0 tentative',
        };
      }
      const remaining = Math.max(0, 100 - avg);
      return {
        segments: [
          {
            id: 'qcm-correct',
            label: 'Bonnes réponses',
            value: avg,
            displayValue: `${avg} %`,
            color: '#2563EB',
            emphasized: true,
          },
          {
            id: 'qcm-review',
            label: 'À consolider',
            value: remaining,
            displayValue: `${remaining} %`,
            color: '#142B4D',
          },
        ],
        centerValue: `${avg} %`,
        centerLabel: 'Score QCM',
        emptyLabel: '0 tentative',
      };
    }

    if (donutMode === 'reviews') {
      const totalRev = analytics.satisfaction.totalReviewsCount;
      const avgRating = analytics.satisfaction.averageRating;
      if (totalRev === 0 || avgRating === null) {
        return {
          segments: [],
          centerValue: '—',
          centerLabel: 'Satisfaction',
          emptyLabel: 'Aucun avis',
        };
      }
      const five = analytics.satisfaction.breakdown[0]?.count ?? 0;
      const four = analytics.satisfaction.breakdown[1]?.count ?? 0;
      const low = analytics.satisfaction.breakdown[2]?.count ?? 0;
      return {
        segments: [
          {
            id: 'rev-5',
            label: '5 étoiles',
            value: five,
            displayValue: `${five} avis`,
            color: '#2563EB',
            emphasized: true,
          },
          {
            id: 'rev-4',
            label: '4 étoiles',
            value: four,
            displayValue: `${four} avis`,
            color: '#81C1D9',
          },
          {
            id: 'rev-low',
            label: '≤ 3 étoiles',
            value: low,
            displayValue: `${low} avis`,
            color: '#142B4D',
          },
        ],
        centerValue: `${avgRating.toFixed(1)} ★`,
        centerLabel: `${totalRev} avis`,
        emptyLabel: 'Aucun avis',
      };
    }

    // Default: 'completion' — completed lessons vs remaining lessons on active enrollments
    const completedLessons = analytics.completion.totalLessonsCompletedCount;
    const expectedLessons = analytics.completion.totalLessonsExpectedCount;
    const remainingLessons = Math.max(0, expectedLessons - completedLessons);
    const pendingCourses = analytics.completion.pendingEnrollmentsCount;

    if (expectedLessons === 0 && pendingCourses === 0) {
      return {
        segments: [],
        centerValue: '—',
        centerLabel: 'Complétion',
        emptyLabel: 'Aucune donnée',
      };
    }

    const avgPct = analytics.completion.averageCompletionPercent ?? 0;
    return {
      segments: [
        {
          id: 'done-lessons',
          label: 'Leçons validées',
          value: completedLessons,
          displayValue: `${completedLessons} leç.`,
          color: '#2563EB',
          emphasized: true,
        },
        {
          id: 'remaining-lessons',
          label: 'Leçons restantes',
          value: remainingLessons,
          displayValue: `${remainingLessons} leç.`,
          color: '#81C1D9',
        },
        {
          id: 'pending-enrollments',
          label: 'En attente accès',
          value: pendingCourses,
          displayValue: `${pendingCourses} dem.`,
          color: '#142B4D',
        },
      ],
      centerValue: `${avgPct} %`,
      centerLabel: 'Complétion',
      emptyLabel: 'Aucune donnée',
    };
  }, [analytics, donutMode]);

  const activeCourseStat = useMemo(() => {
    const coursesList = analytics.completion.courses;
    if (coursesList.length === 0) return null;
    if (selectedCourseId) {
      const matched = coursesList.find((c) => c.courseId === selectedCourseId);
      if (matched) return matched;
    }
    return coursesList[0];
  }, [analytics.completion.courses, selectedCourseId]);

  const splineConfig = useMemo<{
    points: SplineSeriesPoint[];
    primaryLabel: string;
    secondaryLabel: string;
    defaultActiveIndex: number;
    emptyTitle: string;
    emptySubtitle: string;
  }>(() => {
    if (splineMode === 'qcm') {
      const timeline = analytics.quizzes.timeline;
      return {
        points: timeline.map((pt) => ({
          id: pt.id,
          xLabel: pt.label,
          fullTitle: pt.quizTitle,
          primaryValue: pt.scorePercent,
          secondaryValue: pt.retakeRatePercent,
          calloutBadge: `Réessai ${pt.retakeRatePercent} %`,
        })),
        primaryLabel: 'Score obtenu (%)',
        secondaryLabel: 'Taux de réessai (%)',
        defaultActiveIndex: Math.max(0, timeline.length - 1),
        emptyTitle: 'Aucune tentative QCM enregistrée',
        emptySubtitle:
          'Cette courbe animée affichera vos scores et le taux de réessai dès la première évaluation soumise.',
      };
    }

    if (!activeCourseStat || activeCourseStat.enrolledCount === 0) {
      return {
        points: [],
        primaryLabel: 'Rétention apprenants (%)',
        secondaryLabel: 'Avancement programme (%)',
        defaultActiveIndex: 0,
        emptyTitle: 'En attente de progression sur ce cours',
        emptySubtitle:
          'La courbe de rétention et le point de décrochage s’afficheront dès qu’un apprenant démarrera les leçons.',
      };
    }

    const dropIdx =
      activeCourseStat.dropOffLessonOrder !== null
        ? activeCourseStat.dropOffLessonOrder - 1
        : Math.max(0, activeCourseStat.lessonRetentionSeries.length - 1);

    return {
      points: activeCourseStat.lessonRetentionSeries.map((pt) => ({
        id: pt.lessonId,
        xLabel: `L${pt.order}`,
        fullTitle: pt.title,
        primaryValue: pt.retentionPercent,
        secondaryValue: pt.cumulativeProgramPercent,
        calloutBadge:
          activeCourseStat.dropOffLessonOrder === pt.order
            ? 'Point de décrochage'
            : `${pt.durationMinutes} min`,
      })),
      primaryLabel: 'Rétention apprenants (%)',
      secondaryLabel: 'Avancement programme (%)',
      defaultActiveIndex: dropIdx,
      emptyTitle: 'Aucune leçon publiée',
      emptySubtitle: 'Ajoutez des leçons à ce cours pour suivre la rétention étape par étape.',
    };
  }, [activeCourseStat, analytics.quizzes.timeline, splineMode]);

  const kpis: {
    label: string;
    value: string;
    subLabel: string;
    subValue: string;
    icon: React.ComponentType<{ className?: string }>;
    to: string;
  }[] = [
    {
      label: 'Cours publiés',
      value: `${data.publishedCoursesCount}`,
      subLabel: 'Brouillons',
      subValue: `${data.draftCoursesCount}`,
      icon: BookOpenIcon,
      to: '/teach/courses',
    },
    {
      label: 'Apprenants inscrits',
      value: `${data.totalLearnersCount}`,
      subLabel: 'Séries QCM actives',
      subValue: `${data.quizzesCount}`,
      icon: UsersIcon,
      to: '/teach/quizzes',
    },
    {
      label: 'Questions en attente',
      value: `${data.unansweredQuestionsCount}`,
      subLabel: 'Lives planifiés',
      subValue: `${data.upcomingLiveSessionsCount}`,
      icon: ChatCircleTextIcon,
      to: '/teach/questions',
    },
    {
      label: 'Revenu du mois',
      value: `${data.monthRevenue.toLocaleString('fr-FR')} €`,
      subLabel: 'Solde disponible',
      subValue: `${data.availableBalance.toLocaleString('fr-FR')} €`,
      icon: WalletIcon,
      to: '/teach/revenue',
    },
  ];

  const filteredRecentCourses = useMemo(() => {
    if (courseFilter === 'all') return data.recentCourses;
    return data.recentCourses.filter((c) => c.courseType === courseFilter);
  }, [courseFilter, data.recentCourses]);

  return (
    <div className="flex flex-col w-full min-w-0 gap-[var(--space-4)]">
      {/* Welcome Title & Summary Directly on Panel Background */}
      <section className="dashboard-enter relative -mx-[var(--space-4)] -mt-[var(--space-3)] md:-mt-[var(--space-4)] px-[var(--space-4)] pt-[var(--space-4)] pb-[var(--space-3)] overflow-hidden">
        <div className="relative z-10 flex flex-col gap-[var(--space-4)] md:pe-40">
          <div className="max-w-2xl">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-brand-navy leading-[1.12]">
              {fill(t('greeting'), { name: teacherFirstName })}
            </h1>

            <Link
              to="/teach/courses"
              className="mt-2 inline-flex items-center gap-1.5 text-sm sm:text-base font-medium text-brand-azure hover:text-brand-navy origami-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-azure rounded-[var(--radius-xs)]"
            >
              <span>{t('spaceActive')}</span>
              <CaretRightIcon className="h-4 w-4 rtl:rotate-180" weight="bold" aria-hidden="true" />
            </Link>

            <ul className="mt-4 space-y-2 text-sm text-ink-secondary max-w-xl">
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 rounded-full bg-brand-azure shrink-0" aria-hidden="true" />
                <span>{t('bullet1')}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 rounded-full bg-brand-azure shrink-0" aria-hidden="true" />
                <span>{t('bullet2')}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 rounded-full bg-brand-azure shrink-0" aria-hidden="true" />
                <span>{t('bullet3')}</span>
              </li>
            </ul>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button
              variant="primary"
              size="md"
              leftIcon={<PlusIcon className="h-4 w-4" />}
              onClick={() => navigate('/teach/courses?new=1')}
            >
              {t('newCourse')}
            </Button>
            <Button
              variant="outline"
              size="md"
              className="!bg-white/40 hover:!bg-white/60 backdrop-blur-md border border-brand-navy/15"
              leftIcon={<ExamIcon className="h-4 w-4 text-brand-azure" />}
              onClick={() => navigate('/teach/quizzes?new=1')}
            >
              {t('createQuiz')}
            </Button>
          </div>
        </div>
      </section>

      {/* 4-Column Quick-Access KPI Strip — Blue Frosted Glass with Same 2xl Blur */}
      <div className="grid w-full min-w-0 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-[var(--space-4)]">
        {kpis.map((item, idx) => {
          const Icon = item.icon;
          const delayStep = Math.min(idx + 1, 4) as ScrollSlideUpDelayStep;
          return (
            <ScrollSlideUp key={item.label} className="w-full h-full" delayStep={delayStep}>
              <Link
                to={item.to}
                className="group block w-full min-w-0 h-full focus-visible:rounded-[var(--radius-md)]"
              >
                <Card
                  variant="glass-blue"
                  padding="md"
                  className="relative overflow-hidden w-full min-w-0 h-full flex flex-col justify-between gap-3"
                >
                  <div className="relative z-10 flex items-end justify-between gap-3">
                    <div className="min-w-0">
                      <span className="block text-xs font-semibold text-brand-navy/80 truncate">
                        {item.label}
                      </span>
                      <Icon className="mt-2 h-5 w-5 text-brand-azure group-hover:scale-110 transition-transform" />
                    </div>
                    <p className="text-2xl sm:text-3xl font-extrabold font-[var(--font-mono)] tabular-nums text-brand-navy leading-none">
                      {item.value}
                    </p>
                  </div>

                  <div className="relative z-10 pt-2.5 border-t border-brand-navy/12 flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-brand-navy/80">{item.subLabel}</span>
                    <span className="font-bold font-[var(--font-mono)] tabular-nums text-brand-navy">
                      {item.subValue}
                    </span>
                  </div>
                </Card>
              </Link>
            </ScrollSlideUp>
          );
        })}
      </div>

      {/* Two-Column Activity: Pending Student Questions + Upcoming Live Sessions */}
      <div className="grid w-full min-w-0 grid-cols-1 lg:grid-cols-12 gap-[var(--space-4)] items-stretch">
        <ScrollSlideUp className="lg:col-span-7 flex w-full" delayStep={0}>
          <Card
            variant="glass"
            padding="md"
            className="relative overflow-hidden w-full min-w-0"
          >
          <div className="relative z-10 min-w-0">
            <div className="flex items-center justify-between gap-3 mb-[var(--space-4)]">
              <div>
                <h3 className="text-lg font-bold text-ink-primary">
                  {t('pendingQuestionsTitle')}
                </h3>
                <p className="text-xs text-ink-muted">
                  {t('pendingQuestionsSubtitle')}
                </p>
              </div>
              <Link
                to="/teach/questions"
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-azure hover:underline shrink-0"
              >
                <span>{t('seeAll')}</span>
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </Link>
            </div>

            {data.pendingQuestions.length === 0 ? (
              <div className="p-[var(--space-5)] rounded-[var(--radius-sm)] bg-white/40 border border-brand-navy/10 text-center">
                <p className="text-sm font-semibold text-ink-primary">
                  {t('allAnsweredTitle')}
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  {t('allAnsweredSubtitle')}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-brand-navy/10">
                {data.pendingQuestions.map((q) => (
                  <li key={q.id} className="py-[var(--space-3)] first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2 text-xs text-ink-muted mb-1">
                      <span className="font-semibold text-ink-primary">
                        {q.authorName} · {q.authorYear}
                      </span>
                      <span className="font-mono tabular-nums">{q.askedAt}</span>
                    </div>
                    <p className="text-xs font-medium text-brand-azure mb-1">{q.courseTitle}</p>
                    <p className="text-sm text-ink-secondary line-clamp-2">{q.question}</p>
                    <div className="mt-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="!min-h-[34px] !px-3 text-xs !bg-white/40 hover:!bg-white/60"
                        onClick={() => navigate('/teach/questions')}
                      >
                        {t('answer')}
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          </Card>
        </ScrollSlideUp>

        <ScrollSlideUp className="lg:col-span-5 flex w-full" delayStep={2}>
          <Card
            variant="glass"
            padding="md"
            className="relative overflow-hidden w-full min-w-0"
          >
          <div className="relative z-10 min-w-0">
            <div className="flex items-center justify-between gap-3 mb-[var(--space-4)]">
              <div>
                <h3 className="text-lg font-bold text-ink-primary">{t('upcomingLivesTitle')}</h3>
                <p className="text-xs text-ink-muted">{t('upcomingLivesSubtitle')}</p>
              </div>
              <Link
                to="/teach/live-sessions"
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-azure hover:underline shrink-0"
              >
                <span>{t('manage')}</span>
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </Link>
            </div>

            {data.upcomingSessions.length === 0 ? (
              <div className="p-[var(--space-5)] rounded-[var(--radius-sm)] bg-white/40 border border-brand-navy/10 text-center">
                <p className="text-sm font-semibold text-ink-primary">{t('noSession')}</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3 !bg-white/40 hover:!bg-white/60"
                  leftIcon={<BroadcastIcon className="h-4 w-4" />}
                  onClick={() => navigate('/teach/live-sessions')}
                >
                  {t('scheduleLive')}
                </Button>
              </div>
            ) : (
              <ul className="flex flex-col gap-[var(--space-3)]">
                {data.upcomingSessions.map((session) => (
                  <li
                    key={session.id}
                    className="p-[var(--space-3)] rounded-[var(--radius-sm)] bg-white/40 border border-brand-navy/10"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="inline-flex items-center gap-1.5 text-xs font-mono tabular-nums text-brand-navy font-semibold">
                        <CalendarBlankIcon className="h-3.5 w-3.5 text-brand-azure" />
                        {session.scheduledDate} · {session.scheduledTime}
                      </span>
                      <Badge variant={session.status === 'live' ? 'success' : 'info'}>
                        {session.status === 'live' ? t('live') : t('scheduled')}
                      </Badge>
                    </div>
                    <p className="text-sm font-bold text-ink-primary line-clamp-2">
                      {session.title}
                    </p>
                    <p className="mt-1 text-xs text-ink-muted font-mono tabular-nums">
                      {fill(t('registeredLine'), {
                        registered: session.registeredCount,
                        max: session.maxParticipants,
                        duration: session.durationMinutes,
                      })}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
          </Card>
        </ScrollSlideUp>
      </div>

      {/* Two-Column Animated Visual Graphs: Stepped Donut (Left) + Dual-Spline Area (Right) */}
      <div className="grid w-full min-w-0 grid-cols-1 lg:grid-cols-12 gap-[var(--space-4)] items-stretch">
        {/* Card 1 (lg:col-span-5): Animated Segmented Donut Chart */}
        <ScrollSlideUp className="lg:col-span-5 flex w-full" delayStep={0}>
          <Card
            variant="glass"
            padding="md"
            className="relative overflow-hidden w-full min-w-0 flex flex-col justify-between"
          >
          <div className="relative z-10 min-w-0 flex flex-col gap-[var(--space-3)] h-full justify-between">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-lg font-bold text-ink-primary">
                  {t('donutTitle')}
                </h3>
                <p className="text-xs text-ink-muted">
                  {t('donutSubtitle')}
                </p>
              </div>

              <div className="inline-flex items-center gap-0.5 p-0.5 rounded-[var(--radius-sm)] bg-white/40 border border-brand-navy/10">
                {(
                  [
                    { id: 'completion', label: t('tabCompletion') },
                    { id: 'qcm', label: t('tabQcm') },
                    { id: 'reviews', label: t('tabReviews') },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDonutMode(tab.id)}
                    className={[
                      'px-2.5 min-h-[26px] rounded-[var(--radius-xs)] text-[11px] font-semibold whitespace-nowrap origami-transition cursor-pointer',
                      donutMode === tab.id
                        ? 'bg-brand-navy text-ink-inverse shadow-[var(--shadow-layer)]'
                        : 'text-ink-secondary hover:text-brand-navy',
                    ].join(' ')}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <AnimatedSteppedDonutChart
              segments={donutConfig.segments}
              centerValue={donutConfig.centerValue}
              centerLabel={donutConfig.centerLabel}
              emptyLabel={donutConfig.emptyLabel}
            />

            {/* Legend & Contextual Footer */}
            <div className="flex flex-col gap-2 pt-2 border-t border-brand-navy/10">
              {donutConfig.segments.length > 0 ? (
                <ul className="grid grid-cols-1 gap-1.5">
                  {donutConfig.segments.map((seg) => (
                    <li
                      key={seg.id}
                      className="flex items-center justify-between gap-2 text-xs min-w-0"
                    >
                      <span className="inline-flex items-center gap-2 text-ink-secondary truncate">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: seg.color }}
                          aria-hidden="true"
                        />
                        <span className="truncate">{seg.label}</span>
                      </span>
                      <span className="font-bold font-[var(--font-mono)] tabular-nums text-brand-navy shrink-0">
                        {seg.displayValue}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-ink-muted text-center py-1">
                  {donutMode === 'qcm'
                    ? t('emptyQcm')
                    : donutMode === 'reviews'
                      ? t('emptyReviews')
                      : t('emptyCompletion')}
                </p>
              )}

              {donutMode === 'qcm' && analytics.quizzes.totalAttemptsCount > 0 && (
                <p className="text-[11px] text-ink-muted font-mono tabular-nums pt-1 border-t border-brand-navy/10">
                  {fill(
                    analytics.quizzes.totalAttemptsCount > 1 ? t('attemptMany') : t('attemptOne'),
                    { count: analytics.quizzes.totalAttemptsCount }
                  )}{' '}
                  <span className="font-bold text-brand-navy">
                    {fill(t('percent'), { value: analytics.quizzes.retakeRatePercent ?? 0 })}
                  </span>
                </p>
              )}

              {donutMode === 'reviews' && analytics.satisfaction.recentReviews.length > 0 && (
                <div className="pt-1 border-t border-brand-navy/10">
                  <p className="text-[11px] text-ink-secondary line-clamp-2">
                    <span className="font-semibold text-brand-navy">
                      {analytics.satisfaction.recentReviews[0].studentName}
                    </span>{' '}
                    {fill(t('quotedReview'), {
                      comment: analytics.satisfaction.recentReviews[0].comment,
                    })}
                  </p>
                </div>
              )}

              {donutMode === 'completion' && (
                <p className="inline-flex items-center justify-between gap-2 text-[11px] text-ink-muted font-mono tabular-nums pt-1 border-t border-brand-navy/10">
                  <span>
                    {fill(t('activeEnrollments'), {
                      count: analytics.completion.activeEnrollmentsCount,
                    })}
                  </span>
                  <span className="inline-flex items-center gap-1 text-brand-navy font-semibold">
                    <StarIcon className="h-3 w-3 text-brand-azure" weight="fill" aria-hidden="true" />
                    {analytics.satisfaction.averageRating !== null
                      ? `${analytics.satisfaction.averageRating.toFixed(1)}/5 (${analytics.satisfaction.totalReviewsCount})`
                      : t('zeroReviews')}
                  </span>
                </p>
              )}
            </div>
          </div>
          </Card>
        </ScrollSlideUp>

        {/* Card 2 (lg:col-span-7): Animated Dual-Spline Area Chart */}
        <ScrollSlideUp className="lg:col-span-7 flex w-full" delayStep={2}>
          <Card
            variant="glass"
            padding="md"
            className="relative overflow-hidden w-full min-w-0 flex flex-col justify-between"
          >
          <div className="relative z-10 min-w-0 flex flex-col gap-[var(--space-3)] h-full justify-between">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-lg font-bold text-ink-primary">
                  {t('splineTitle')}
                </h3>
                <p className="text-xs text-ink-muted">
                  {splineMode === 'dropoff'
                    ? t('splineSubtitleDropoff')
                    : t('splineSubtitleQcm')}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {splineMode === 'dropoff' && analytics.completion.courses.length > 1 && (
                  <select
                    aria-label="Choisir un cours"
                    value={activeCourseStat?.courseId ?? ''}
                    onChange={(e) => setSelectedCourseId(e.target.value)}
                    className="h-[28px] max-w-[175px] truncate rounded-[var(--radius-xs)] bg-white/40 border border-brand-navy/10 px-2 text-[11px] font-semibold text-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-azure cursor-pointer"
                  >
                    {analytics.completion.courses.map((c) => (
                      <option key={c.courseId} value={c.courseId}>
                        {c.courseTitle}
                      </option>
                    ))}
                  </select>
                )}

                <div className="inline-flex items-center gap-0.5 p-0.5 rounded-[var(--radius-sm)] bg-white/40 border border-brand-navy/10">
                  {(
                    [
                      { id: 'dropoff', label: t('tabLessons') },
                      { id: 'qcm', label: t('tabQcmScores') },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setSplineMode(tab.id)}
                      className={[
                        'px-2.5 min-h-[26px] rounded-[var(--radius-xs)] text-[11px] font-semibold whitespace-nowrap origami-transition cursor-pointer',
                        splineMode === tab.id
                          ? 'bg-brand-navy text-ink-inverse shadow-[var(--shadow-layer)]'
                          : 'text-ink-secondary hover:text-brand-navy',
                      ].join(' ')}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <AnimatedSplineAreaChart
              points={splineConfig.points}
              primaryLabel={splineConfig.primaryLabel}
              secondaryLabel={splineConfig.secondaryLabel}
              defaultActiveIndex={splineConfig.defaultActiveIndex}
              emptyTitle={splineConfig.emptyTitle}
              emptySubtitle={splineConfig.emptySubtitle}
            />

            {/* Actionable Bottom Insight Bar */}
            <div className="pt-2 border-t border-brand-navy/10 flex flex-wrap items-center justify-between gap-2 text-xs">
              {splineMode === 'dropoff' ? (
                activeCourseStat && activeCourseStat.enrolledCount > 0 ? (
                  activeCourseStat.dropOffLessonTitle ? (
                    <p className="inline-flex items-center gap-1.5 text-amber-700 font-medium min-w-0">
                      <WarningCircleIcon className="h-3.5 w-3.5 shrink-0" weight="bold" />
                      <span className="truncate">
                        {fill(t('dropoffAt'), { order: activeCourseStat.dropOffLessonOrder ?? '' })}{' '}
                        <span className="font-semibold">
                          {activeCourseStat.dropOffLessonTitle}
                        </span>
                      </span>
                    </p>
                  ) : (
                    <p className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                      <CheckCircleIcon className="h-3.5 w-3.5 shrink-0" weight="bold" />
                      <span>{t('fullProgress')}</span>
                    </p>
                  )
                ) : (
                  <p className="text-ink-muted">{t('noProgress')}</p>
                )
              ) : (
                <p className="text-ink-secondary font-mono tabular-nums">
                  {t('avgScore')}{' '}
                  <span className="font-bold text-brand-navy">
                    {analytics.quizzes.averageScorePercent !== null
                      ? `${analytics.quizzes.averageScorePercent} %`
                      : '—'}
                  </span>{' '}
                  {t('retake')}{' '}
                  <span className="font-bold text-brand-navy">
                    {analytics.quizzes.retakeRatePercent !== null
                      ? `${analytics.quizzes.retakeRatePercent} %`
                      : '—'}
                  </span>
                </p>
              )}

              <Link
                to={splineMode === 'dropoff' ? '/teach/courses' : '/teach/quizzes'}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-azure hover:underline shrink-0"
              >
                <span>{splineMode === 'dropoff' ? t('seeCourses') : t('quizStudio')}</span>
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
          </Card>
        </ScrollSlideUp>
      </div>

      {/* Recent Courses Table with Segmented Filter Tabs */}
      <ScrollSlideUp className="w-full" delayStep={0}>
        <Card
          variant="glass"
          padding="md"
          className="relative overflow-hidden w-full min-w-0"
        >
        <div className="relative z-10 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-[var(--space-4)]">
            <div>
              <h3 className="text-lg font-bold text-ink-primary">{t('recentCoursesTitle')}</h3>
              <p className="text-xs text-ink-muted">
                {t('recentCoursesSubtitle')}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1 p-1 rounded-[var(--radius-sm)] bg-white/40 border border-brand-navy/10">
                {(
                  [
                    { id: 'all', label: t('filterAll') },
                    { id: 'theoretical', label: t('filterTheoretical') },
                    { id: 'practical', label: t('filterPractical') },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCourseFilter(tab.id)}
                    className={[
                      'px-3 min-h-[32px] rounded-[var(--radius-xs)] text-xs font-semibold whitespace-nowrap origami-transition cursor-pointer',
                      courseFilter === tab.id
                        ? 'bg-brand-navy text-ink-inverse'
                        : 'text-ink-secondary hover:text-brand-navy',
                    ].join(' ')}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <Button
                variant="outline"
                size="sm"
                className="!bg-white/40 hover:!bg-white/60"
                rightIcon={<ArrowRightIcon className="h-4 w-4" />}
                onClick={() => navigate('/teach/courses')}
              >
                {t('allCourses')}
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-brand-navy/10 text-xs font-semibold text-ink-muted">
                  <th className="py-2.5 pr-4">{t('thTitle')}</th>
                  <th className="py-2.5 px-3">{t('thFormat')}</th>
                  <th className="py-2.5 px-3 text-right">{t('thProgram')}</th>
                  <th className="py-2.5 px-3 text-right">{t('thPrice')}</th>
                  <th className="py-2.5 pl-3 text-right">{t('thAction')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-navy/10 text-sm">
                {filteredRecentCourses.map((course) => (
                  <tr key={course.id} className="hover:bg-white/30 origami-transition">
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-ink-primary">{course.title}</p>
                      <p className="text-xs text-ink-muted">{course.specialty}</p>
                    </td>
                    <td className="py-3 px-3 text-xs text-ink-secondary whitespace-nowrap">
                      {course.courseType === 'practical' ? t('practical') : t('theoretical')} ·{' '}
                      {course.academicYear}
                    </td>
                    <td className="py-3 px-3 text-right text-xs font-mono tabular-nums text-ink-secondary whitespace-nowrap">
                      {fill(t('programLine'), {
                        modules: course.modulesCount,
                        lessons: course.lessonsCount,
                      })}
                    </td>
                    <td className="py-3 px-3 text-right text-xs font-mono tabular-nums font-bold text-brand-navy whitespace-nowrap">
                      {course.isFree ? t('free') : `${course.priceAmount} ${course.currency}`}
                    </td>
                    <td className="py-3 pl-3 text-right whitespace-nowrap">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="!min-h-[34px] !px-3 text-xs text-brand-azure"
                        onClick={() => navigate(`/teach/courses?edit=${course.id}`)}
                      >
                        {t('edit')}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        </Card>
      </ScrollSlideUp>
    </div>
  );
};
