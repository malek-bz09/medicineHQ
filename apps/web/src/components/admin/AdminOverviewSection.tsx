'use client';

import { useLocale } from 'next-intl';
import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from '@/i18n/navigation';
import {
  ArrowRightIcon,
  BookOpenIcon,
  CaretRightIcon,
  CheckCircleIcon,
  CheckIcon,
  ClipboardTextIcon,
  ShieldCheckIcon,
  UsersIcon,
  WalletIcon,
} from '@phosphor-icons/react';
import { Badge, Button, Card, ScrollSlideUp, type ScrollSlideUpDelayStep } from '@/components/ui';
import {
  AnimatedSplineAreaChart,
  AnimatedSteppedDonutChart,
  type DonutSegment,
  type SplineSeriesPoint,
} from '@/components/creator/OverviewAnalyticsCharts';
import {
  permissionGranted,
  type AdminSection,
  type DemoCourse,
  type DemoOpportunity,
  type QueueAccount,
} from './adminTypes';

const STRINGS = {
  fr: {
    modulesSep: 'mod. ·',
    qcm: 'QCM',
  },
  ar: {
    modulesSep: 'وحدة ·',
    qcm: 'اختبار',
  },
} as const;

function useUi() {
  return STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
}

export interface AdminOverviewSectionProps {
  adminFirstName: string;
  accounts: QueueAccount[];
  courses: DemoCourse[];
  opportunities: DemoOpportunity[];
  permissions: string[];
  superAdmin: boolean;
  locale: 'fr' | 'ar';
  t: (key: string) => string;
  onApproveAccount: (id: string) => void;
}

export const AdminOverviewSection: React.FC<AdminOverviewSectionProps> = ({
  adminFirstName,
  accounts,
  courses,
  opportunities,
  permissions,
  superAdmin,
  locale,
  t,
  onApproveAccount,
}) => {
  const ui = useUi();
  const navigate = useNavigate();
  const isAr = locale === 'ar';
  const [courseFilter, setCourseFilter] = useState<'all' | 'submitted' | 'published' | 'draft'>('all');
  const [donutMode, setDonutMode] = useState<'accounts' | 'courses' | 'opportunities'>('accounts');
  const [splineMode, setSplineMode] = useState<'moderation' | 'growth'>('moderation');

  const canView = (section: AdminSection) => permissionGranted(section, permissions, superAdmin);

  const pendingAccountsList = useMemo(
    () =>
      accounts.filter(
        (item) =>
          item.status === 'pending' && canView(item.type === 'creator' ? 'creators' : 'students')
      ),
    [accounts, permissions, superAdmin]
  );

  const pendingCreatorsCount = accounts.filter(
    (a) => a.type === 'creator' && a.status === 'pending'
  ).length;
  const pendingStudentsCount = accounts.filter(
    (a) => a.type === 'student' && a.status === 'pending'
  ).length;
  const approvedAccountsCount = accounts.filter((a) => a.status === 'approved').length;

  const pendingCoursesCount = courses.filter((c) => c.status === 'submitted').length;
  const publishedCoursesCount = courses.filter((c) => c.status === 'published').length;
  const draftCoursesCount = courses.filter((c) => c.status === 'draft').length;

  const pendingOpportunitiesCount = opportunities.filter((o) => o.status === 'pending').length;
  const publishedOpportunitiesCount = opportunities.filter((o) => o.status === 'published').length;

  const kpis = [
    {
      label: isAr ? 'حسابات بانتظار التحقق' : 'Comptes à vérifier',
      value: `${pendingAccountsList.length}`,
      subLabel: isAr ? 'حسابات معتمدة' : 'Approuvés',
      subValue: `${approvedAccountsCount}`,
      icon: UsersIcon,
      to: '/admin/accounts',
      visible: canView('creators') || canView('students'),
    },
    {
      label: isAr ? 'دورات بانتظار الموافقة' : 'Cours à valider',
      value: `${pendingCoursesCount}`,
      subLabel: isAr ? 'دورات منشورة' : 'Publiés',
      subValue: `${publishedCoursesCount}`,
      icon: BookOpenIcon,
      to: '/admin/courses',
      visible: canView('courses'),
    },
    {
      label: isAr ? 'فرص قيد المراجعة' : 'Opportunités en attente',
      value: `${pendingOpportunitiesCount}`,
      subLabel: isAr ? 'فرص منشورة' : 'En ligne',
      subValue: `${publishedOpportunitiesCount}`,
      icon: ClipboardTextIcon,
      to: '/admin/opportunities',
      visible: canView('opportunities'),
    },
    {
      label: isAr ? 'التحويلات والمدفوعات' : 'Virements en attente',
      value: '2',
      subLabel: isAr ? 'حجم هذا الشهر' : 'Volume mensuel',
      subValue: '100 500 DA',
      icon: WalletIcon,
      to: canView('payouts') ? '/admin/payouts' : '/admin/payments',
      visible: canView('payouts') || canView('payments'),
    },
  ].filter((item) => item.visible);

  const donutConfig = useMemo<{
    segments: DonutSegment[];
    centerValue: string;
    centerLabel: string;
    emptyLabel: string;
  }>(() => {
    if (donutMode === 'courses') {
      const rejected = courses.filter((c) => c.status === 'rejected').length;
      return {
        segments: [
          {
            id: 'crs-pub',
            label: isAr ? 'منشور' : 'Publiés',
            value: publishedCoursesCount,
            displayValue: `${publishedCoursesCount}`,
            color: '#2563EB',
            emphasized: true,
          },
          {
            id: 'crs-sub',
            label: isAr ? 'قيد المراجعة' : 'Soumis',
            value: pendingCoursesCount,
            displayValue: `${pendingCoursesCount}`,
            color: '#81C1D9',
          },
          {
            id: 'crs-draft',
            label: isAr ? 'مسودة / مرفوض' : 'Brouillons & refus',
            value: draftCoursesCount + rejected,
            displayValue: `${draftCoursesCount + rejected}`,
            color: '#142B4D',
          },
        ],
        centerValue: `${courses.length}`,
        centerLabel: isAr ? 'إجمالي الدورات' : 'Cours plateforme',
        emptyLabel: isAr ? 'لا توجد دورات' : 'Aucun cours',
      };
    }

    if (donutMode === 'opportunities') {
      const rejected = opportunities.filter((o) => o.status === 'rejected').length;
      return {
        segments: [
          {
            id: 'opp-pub',
            label: isAr ? 'منشورة' : 'Publiées',
            value: publishedOpportunitiesCount,
            displayValue: `${publishedOpportunitiesCount}`,
            color: '#2563EB',
            emphasized: true,
          },
          {
            id: 'opp-pend',
            label: isAr ? 'قيد المراجعة' : 'En attente',
            value: pendingOpportunitiesCount,
            displayValue: `${pendingOpportunitiesCount}`,
            color: '#81C1D9',
          },
          {
            id: 'opp-rej',
            label: isAr ? 'مرفوضة' : 'Refusées',
            value: rejected,
            displayValue: `${rejected}`,
            color: '#142B4D',
          },
        ],
        centerValue: `${opportunities.length}`,
        centerLabel: isAr ? 'الفرص' : 'Opportunités',
        emptyLabel: isAr ? 'لا توجد فرص' : 'Aucune annonce',
      };
    }

    const creatorsCount = accounts.filter((a) => a.type === 'creator').length;
    const studentsCount = accounts.filter((a) => a.type === 'student').length;
    const suspendedOrRejected = accounts.filter(
      (a) => a.status === 'rejected' || a.status === 'suspended'
    ).length;

    return {
      segments: [
        {
          id: 'acc-stu',
          label: isAr ? 'حسابات الطلاب' : 'Comptes étudiants',
          value: studentsCount,
          displayValue: `${studentsCount}`,
          color: '#2563EB',
          emphasized: true,
        },
        {
          id: 'acc-cre',
          label: isAr ? 'حسابات المنشئين' : 'Comptes créateurs',
          value: creatorsCount,
          displayValue: `${creatorsCount}`,
          color: '#81C1D9',
        },
        {
          id: 'acc-rej',
          label: isAr ? 'موقوف / مرفوض' : 'Refusés / suspendus',
          value: suspendedOrRejected,
          displayValue: `${suspendedOrRejected}`,
          color: '#142B4D',
        },
      ],
      centerValue: `${accounts.length}`,
      centerLabel: isAr ? 'إجمالي الحسابات' : 'Comptes inscrits',
      emptyLabel: isAr ? 'لا توجد حسابات' : 'Aucun compte',
    };
  }, [
    accounts,
    courses,
    donutMode,
    draftCoursesCount,
    isAr,
    opportunities,
    pendingCoursesCount,
    pendingOpportunitiesCount,
    publishedCoursesCount,
    publishedOpportunitiesCount,
  ]);

  const splineConfig = useMemo<{
    points: SplineSeriesPoint[];
    primaryLabel: string;
    secondaryLabel: string;
    defaultActiveIndex: number;
  }>(() => {
    if (splineMode === 'growth') {
      return {
        points: [
          {
            id: 'g-1',
            xLabel: 'Juin',
            fullTitle: isAr ? 'يونيو · نمو المنصة' : 'Juin · Activité plateforme',
            primaryValue: 64,
            secondaryValue: 52,
            calloutBadge: '+8 %',
          },
          {
            id: 'g-2',
            xLabel: 'Juil',
            fullTitle: isAr ? 'يوليو · نمو المنصة' : 'Juillet · Activité plateforme',
            primaryValue: 71,
            secondaryValue: 58,
            calloutBadge: '+11 %',
          },
          {
            id: 'g-3',
            xLabel: 'Août',
            fullTitle: isAr ? 'أغسطس · نمو المنصة' : 'Août · Activité plateforme',
            primaryValue: 68,
            secondaryValue: 63,
            calloutBadge: '+9 %',
          },
          {
            id: 'g-4',
            xLabel: 'Sept',
            fullTitle: isAr ? 'سبتمبر · دخول جامعي' : 'Septembre · Rentrée universitaire',
            primaryValue: 86,
            secondaryValue: 74,
            calloutBadge: '+18 %',
          },
          {
            id: 'g-5',
            xLabel: 'Oct',
            fullTitle: isAr ? 'أكتوبر · ذروة الدورات' : 'Octobre · Pic de publications',
            primaryValue: 91,
            secondaryValue: 81,
            calloutBadge: '+15 %',
          },
          {
            id: 'g-6',
            xLabel: 'Nov',
            fullTitle: isAr ? 'نوفمبر · النشاط الحالي' : 'Novembre · Activité courante',
            primaryValue: 94,
            secondaryValue: 87,
            calloutBadge: '+16 %',
          },
        ],
        primaryLabel: isAr ? 'مؤشر النشاط (%)' : 'Indice d’activité (%)',
        secondaryLabel: isAr ? 'اكتمال الكتالوج (%)' : 'Couverture catalogue (%)',
        defaultActiveIndex: 5,
      };
    }

    return {
      points: [
        {
          id: 'm-1',
          xLabel: 'S-5',
          fullTitle: isAr ? 'الأسبوع 1 · التحقق' : 'Semaine 1 · Vérifications',
          primaryValue: 78,
          secondaryValue: 84,
          calloutBadge: '48h SLA',
        },
        {
          id: 'm-2',
          xLabel: 'S-4',
          fullTitle: isAr ? 'الأسبوع 2 · التحقق' : 'Semaine 2 · Vérifications',
          primaryValue: 83,
          secondaryValue: 86,
          calloutBadge: '36h SLA',
        },
        {
          id: 'm-3',
          xLabel: 'S-3',
          fullTitle: isAr ? 'الأسبوع 3 · التحقق' : 'Semaine 3 · Vérifications',
          primaryValue: 80,
          secondaryValue: 89,
          calloutBadge: '32h SLA',
        },
        {
          id: 'm-4',
          xLabel: 'S-2',
          fullTitle: isAr ? 'الأسبوع 4 · التحقق' : 'Semaine 4 · Vérifications',
          primaryValue: 89,
          secondaryValue: 92,
          calloutBadge: '24h SLA',
        },
        {
          id: 'm-5',
          xLabel: 'S-1',
          fullTitle: isAr ? 'الأسبوع الماضي · المراجعة' : 'Semaine passée · Modération',
          primaryValue: 92,
          secondaryValue: 94,
          calloutBadge: '18h SLA',
        },
        {
          id: 'm-6',
          xLabel: isAr ? 'الحالي' : 'Actuel',
          fullTitle: isAr ? 'هذا الأسبوع · الامتثال' : 'Cette semaine · Conformité',
          primaryValue: 95,
          secondaryValue: 96,
          calloutBadge: '12h SLA',
        },
      ],
      primaryLabel: isAr ? 'نسبة المعالجة (%)' : 'Dossiers traités sous 24h (%)',
      secondaryLabel: isAr ? 'مطابقة الوثائق (%)' : 'Conformité dossiers (%)',
      defaultActiveIndex: 5,
    };
  }, [isAr, splineMode]);

  const filteredCourses = useMemo(() => {
    if (courseFilter === 'all') return courses;
    return courses.filter((c) => c.status === courseFilter);
  }, [courseFilter, courses]);

  return (
    <div className="flex flex-col w-full min-w-0 gap-[var(--space-4)]">
      {/* Welcome Title & Summary Directly on Panel Background */}
      <section className="dashboard-enter relative -mx-[var(--space-4)] -mt-[var(--space-3)] md:-mt-[var(--space-4)] px-[var(--space-4)] pt-[var(--space-4)] pb-[var(--space-3)] overflow-hidden">
        <div className="relative z-10 flex flex-col gap-[var(--space-4)] md:pe-40">
          <div className="max-w-2xl">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-brand-navy leading-[1.12]">
              {isAr ? `مرحباً، ${adminFirstName} !` : `Bonjour, ${adminFirstName} !`}
            </h1>

            <Link
              to={canView('creators') ? '/admin/accounts' : '/admin/courses'}
              className="mt-2 inline-flex items-center gap-1.5 text-sm sm:text-base font-medium text-brand-azure hover:text-brand-navy origami-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-azure rounded-[var(--radius-xs)]"
            >
              <span>
                {superAdmin
                  ? isAr
                    ? 'لوحة الإشراف العام MedHQ نشطة'
                    : 'Supervision & modération MedHQ active'
                  : isAr
                    ? 'مساحة الإدارة MedHQ نشطة'
                    : 'Espace d’administration MedHQ actif'}
              </span>
              <CaretRightIcon className="h-4 w-4 rtl:rotate-180" weight="bold" aria-hidden="true" />
            </Link>

            <ul className="mt-4 space-y-2 text-sm text-ink-secondary max-w-xl">
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 rounded-full bg-brand-azure shrink-0" aria-hidden="true" />
                <span>
                  {isAr
                    ? `${pendingAccountsList.length} حسابات بانتظار التحقق (${pendingCreatorsCount} منشئين · ${pendingStudentsCount} طلاب).`
                    : `${pendingAccountsList.length} comptes en attente de vérification (${pendingCreatorsCount} créateurs · ${pendingStudentsCount} étudiants).`}
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 rounded-full bg-brand-azure shrink-0" aria-hidden="true" />
                <span>
                  {isAr
                    ? `${pendingCoursesCount} دورات و${pendingOpportunitiesCount} فرص بانتظار المراجعة قبل النشر.`
                    : `${pendingCoursesCount} cours soumis et ${pendingOpportunitiesCount} opportunités à modérer avant publication.`}
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 rounded-full bg-brand-azure shrink-0" aria-hidden="true" />
                <span>
                  {isAr
                    ? 'متابعة المدفوعات والتحويلات وصلاحيات فريق الإدارة في الوقت الفعلي.'
                    : 'Suivez les paiements, demandes de virement et permissions de l’équipe en temps réel.'}
                </span>
              </li>
            </ul>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {canView('creators') && (
              <Button
                variant="primary"
                size="md"
                leftIcon={<ShieldCheckIcon className="h-4 w-4" />}
                onClick={() => navigate('/admin/accounts')}
              >
                {isAr ? 'مراجعة الحسابات' : 'Examiner les comptes'}
              </Button>
            )}
            {canView('courses') && (
              <Button
                variant="outline"
                size="md"
                className="!bg-white/40 hover:!bg-white/60 backdrop-blur-md border border-brand-navy/15"
                leftIcon={<BookOpenIcon className="h-4 w-4 text-brand-azure" />}
                onClick={() => navigate('/admin/courses')}
              >
                {t('courses')}
              </Button>
            )}
          </div>
        </div>
      </section>

      {/* 4-Column Quick-Access KPI Strip — #003A75 Frosted Glass matching Teacher Overview */}
      {kpis.length > 0 && (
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
      )}

      {/* Two-Column Animated Visual Graphs: Stepped Donut (Left) + Dual-Spline Area (Right) */}
      <div className="grid w-full min-w-0 grid-cols-1 lg:grid-cols-12 gap-[var(--space-4)] items-stretch">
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
                  {isAr ? 'توزيع المنصة' : 'Répartition plateforme'}
                </h3>
                <p className="text-xs text-ink-muted">
                  {isAr ? 'الحسابات والدورات والفرص' : 'Comptes, cours & opportunités'}
                </p>
              </div>

              <div className="no-scrollbar inline-flex max-w-full items-center gap-0.5 overflow-x-auto whitespace-nowrap p-0.5 rounded-[var(--radius-sm)] bg-white/40 border border-brand-navy/10">
                {(
                  [
                    { id: 'accounts', label: isAr ? 'الحسابات' : 'Comptes' },
                    { id: 'courses', label: isAr ? 'الدورات' : 'Cours' },
                    { id: 'opportunities', label: isAr ? 'الفرص' : 'Offres' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDonutMode(tab.id)}
                    className={[
                      'px-2.5 min-h-[26px] shrink-0 rounded-[var(--radius-xs)] text-[11px] font-semibold whitespace-nowrap origami-transition cursor-pointer',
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

            <div className="flex flex-col gap-2 pt-2 border-t border-brand-navy/10">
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
            </div>
          </div>
          </Card>
        </ScrollSlideUp>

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
                  {isAr ? 'مؤشرات المراجعة والنمو' : 'Performance modération & croissance'}
                </h3>
                <p className="text-xs text-ink-muted">
                  {splineMode === 'moderation'
                    ? isAr
                      ? 'سرعة معالجة الملفات ومطابقة الوثائق'
                      : 'Délai de traitement des validations et conformité'
                    : isAr
                      ? 'تطور النشاط الشهري وتغطية التخصصات'
                      : 'Évolution mensuelle de l’activité et du catalogue'}
                </p>
              </div>

              <div className="no-scrollbar inline-flex max-w-full items-center gap-0.5 overflow-x-auto whitespace-nowrap p-0.5 rounded-[var(--radius-sm)] bg-white/40 border border-brand-navy/10">
                {(
                  [
                    { id: 'moderation', label: isAr ? 'المراجعة' : 'Modération' },
                    { id: 'growth', label: isAr ? 'النمو' : 'Croissance' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSplineMode(tab.id)}
                    className={[
                      'px-2.5 min-h-[26px] shrink-0 rounded-[var(--radius-xs)] text-[11px] font-semibold whitespace-nowrap origami-transition cursor-pointer',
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

            <AnimatedSplineAreaChart
              points={splineConfig.points}
              primaryLabel={splineConfig.primaryLabel}
              secondaryLabel={splineConfig.secondaryLabel}
              defaultActiveIndex={splineConfig.defaultActiveIndex}
              emptyTitle={isAr ? 'لا توجد بيانات' : 'Aucune donnée'}
              emptySubtitle={
                isAr
                  ? 'ستظهر المنحنيات بمجرد تسجيل بيانات المراجعة.'
                  : 'Les courbes s’afficheront dès les premières activités enregistrées.'
              }
            />

            <div className="pt-2 border-t border-brand-navy/10 flex flex-wrap items-center justify-between gap-2 text-xs">
              <p className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                <CheckCircleIcon className="h-3.5 w-3.5 shrink-0" weight="bold" />
                <span>
                  {isAr
                    ? 'متوسط زمن المراجعة هذا الأسبوع: أقل من 12 ساعة'
                    : 'Temps moyen de modération cette semaine : < 12h'}
                </span>
              </p>

              <Link
                to={canView('reports') ? '/admin/reports' : '/admin/courses'}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-azure hover:underline shrink-0"
              >
                <span>{canView('reports') ? t('reports') : t('courses')}</span>
                <ArrowRightIcon className="h-3.5 w-3.5 rtl:rotate-180" />
              </Link>
            </div>
          </div>
          </Card>
        </ScrollSlideUp>
      </div>

      {/* Pending Accounts Queue */}
      <ScrollSlideUp className="w-full" delayStep={0}>
        <Card
          variant="glass"
          padding="md"
          className="relative overflow-hidden w-full min-w-0"
        >
        <div className="relative z-10 min-w-0">
          <div className="flex items-center justify-between gap-3 mb-[var(--space-4)]">
            <div>
              <h3 className="text-lg font-bold text-ink-primary">
                {t('accountQueue')}
              </h3>
              <p className="text-xs text-ink-muted">
                {isAr
                  ? 'ملفات المنشئين والطلاب بانتظار التحقق من الوثائق.'
                  : 'Dossiers créateurs et étudiants en attente de validation des pièces.'}
              </p>
            </div>
            <Link
              to="/admin/accounts"
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-azure hover:underline shrink-0"
            >
              <span>{isAr ? 'عرض الكل' : 'Tout voir'}</span>
              <ArrowRightIcon className="h-3.5 w-3.5 rtl:rotate-180" />
            </Link>
          </div>

          {pendingAccountsList.length === 0 ? (
            <div className="p-[var(--space-5)] rounded-[var(--radius-sm)] bg-white/40 border border-brand-navy/10 text-center">
              <p className="text-sm font-semibold text-ink-primary">
                {isAr ? 'تمت معالجة جميع الحسابات' : 'Tous les comptes ont été vérifiés'}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {isAr
                  ? 'ستظهر طلبات التسجيل الجديدة هنا تلقائياً.'
                  : 'Les nouvelles demandes d’inscription apparaîtront ici.'}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-brand-navy/10">
              {pendingAccountsList.map((account) => (
                <li key={account.id} className="py-[var(--space-3)] first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted mb-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-semibold text-ink-primary truncate">
                        {account.name}
                      </span>
                      <Badge variant={account.type === 'creator' ? 'info' : 'neutral'}>
                        {account.type === 'creator'
                          ? isAr
                            ? 'منشئ'
                            : 'Créateur'
                          : isAr
                            ? 'طالب'
                            : 'Étudiant'}
                      </Badge>
                    </div>
                    <span className="font-mono tabular-nums">{account.submitted}</span>
                  </div>
                  <p className="text-xs font-medium text-brand-azure mb-1">
                    {account.university}
                    {account.specialty ? ` · ${account.specialty}` : account.year ? ` · ${account.year}` : ''}
                  </p>
                  <p className="text-xs text-ink-secondary truncate">
                    {account.documents.length} {isAr ? 'وثائق مرفقة' : 'documents déposés'} · {account.email}
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      className="!min-h-[34px] !px-3 text-xs"
                      leftIcon={<CheckIcon className="h-3.5 w-3.5" weight="bold" />}
                      onClick={() => onApproveAccount(account.id)}
                    >
                      {t('approve')}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="!min-h-[34px] !px-3 text-xs !bg-white/50 hover:!bg-white/75"
                      onClick={() =>
                        navigate(account.type === 'creator' ? '/admin/accounts' : '/admin/students')
                      }
                    >
                      {isAr ? 'مراجعة الملف' : 'Examiner le dossier'}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
        </Card>
      </ScrollSlideUp>

      {/* Recent Courses Table with Segmented Filter Tabs */}
      {canView('courses') && (
        <ScrollSlideUp className="w-full" delayStep={0}>
          <Card
            variant="glass"
            padding="md"
            className="relative overflow-hidden w-full min-w-0"
          >
          <div className="relative z-10 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-[var(--space-4)]">
              <div>
                <h3 className="text-lg font-bold text-ink-primary">{t('courseQueue')}</h3>
                <p className="text-xs text-ink-muted">
                  {isAr
                    ? 'مراجعة الدورات المقدمة من الأساتذة والتحقق من جاهزيتها.'
                    : 'Aperçu des cours soumis, publiés ou en brouillon sur la plateforme.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <div className="no-scrollbar inline-flex max-w-full items-center gap-1 overflow-x-auto whitespace-nowrap p-1 rounded-[var(--radius-sm)] bg-white/40 border border-brand-navy/10">
                  {(
                    [
                      { id: 'all', label: isAr ? 'الكل' : 'Tous' },
                      { id: 'submitted', label: t('submitted') },
                      { id: 'published', label: t('published') },
                      { id: 'draft', label: t('draft') },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setCourseFilter(tab.id)}
                      className={[
                        'px-3 min-h-[32px] shrink-0 rounded-[var(--radius-xs)] text-xs font-semibold whitespace-nowrap origami-transition cursor-pointer',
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
                  className="!bg-white/50 hover:!bg-white/75"
                  rightIcon={<ArrowRightIcon className="h-4 w-4 rtl:rotate-180" />}
                  onClick={() => navigate('/admin/courses')}
                >
                  {t('allCourses')}
                </Button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left rtl:text-right border-collapse">
                <thead>
                  <tr className="border-b border-brand-navy/10 text-xs font-semibold text-ink-muted">
                    <th className="py-2.5 pr-4">{t('course')}</th>
                    <th className="py-2.5 px-3">{isAr ? 'المنشئ' : 'Créateur'}</th>
                    <th className="py-2.5 px-3 text-right">{isAr ? 'المحتوى' : 'Contenu'}</th>
                    <th className="py-2.5 px-3 text-right">{t('status')}</th>
                    <th className="py-2.5 pl-3 text-right">{t('actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-navy/10 text-sm">
                  {filteredCourses.map((course) => (
                    <tr key={course.id} className="hover:bg-white/30 origami-transition">
                      <td className="py-3 pr-4">
                        <p className="font-semibold text-ink-primary">{course.title}</p>
                        <p className="text-xs text-ink-muted">{course.checks[0] ?? '—'}</p>
                      </td>
                      <td className="py-3 px-3 text-xs text-ink-secondary whitespace-nowrap">
                        {course.creator}
                      </td>
                      <td className="py-3 px-3 text-right text-xs font-mono tabular-nums text-ink-secondary whitespace-nowrap">
                        {course.modules.length} {ui.modulesSep} {course.quizCount} {ui.qcm}
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <Badge
                          variant={
                            course.status === 'published'
                              ? 'success'
                              : course.status === 'submitted'
                                ? 'warning'
                                : course.status === 'rejected'
                                  ? 'danger'
                                  : 'neutral'
                          }
                        >
                          {t(course.status)}
                        </Badge>
                      </td>
                      <td className="py-3 pl-3 text-right whitespace-nowrap">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="!min-h-[34px] !px-3 text-xs text-brand-azure"
                          onClick={() => navigate('/admin/courses')}
                        >
                          {isAr ? 'فحص' : 'Examiner'}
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
      )}
    </div>
  );
};
