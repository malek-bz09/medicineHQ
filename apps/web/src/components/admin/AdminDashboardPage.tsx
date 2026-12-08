'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckIcon,
  CreditCardIcon,
  GearSixIcon,
  LockKeyIcon,
  ShieldIcon,
  TrashIcon,
  TrendUpIcon,
  WalletIcon,
} from '@phosphor-icons/react';
import { useQuery } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import type { AdminStats } from '@mhq/contracts';
import { usePathname } from '@/i18n/navigation';
import { useAuth } from '@/hooks/useAuth';
import { queryKeys } from '@/lib/query-keys';
import { apiRequest } from '@/services/apiClient';
import { Alert, Badge, Button, Card, Input } from '@/components/ui';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/shadcn/dialog';
import {
  AnimatedSplineAreaChart,
  AnimatedSteppedDonutChart,
} from '@/components/creator/OverviewAnalyticsCharts';
import { getDemoDashboardValue, saveDemoDashboardValue } from '@/services/demoAdminStore';
import { AdminShell } from './AdminShell';
import { AdminStatsOverview } from './AdminStatsOverview';
import { AdminAccountDetail } from './AdminAccountDetail';
import { AdminAccountsList } from './AdminAccountsList';
import { AdminCourseQueue } from './AdminCourseQueue';
import { AdminCourseReview } from './AdminCourseReview';
import { AdminOpportunityQueue } from './AdminOpportunityQueue';
import { AdminOpportunityReview } from './AdminOpportunityReview';
import { AdminPlaylistImport } from './AdminPlaylistImport';
import { AdminTeam } from './AdminTeam';
import { ADMIN_NAV_ITEMS, permissionGranted, type AdminSection } from './adminTypes';

const STRINGS: Record<'fr' | 'ar', Record<string, string>> = {
  fr: {
    overview: 'Vue d’ensemble',
    creators: 'Comptes créateurs',
    students: 'Comptes étudiants',
    courses: 'Revue des cours',
    import: 'Import playlist',
    access: 'Accès payant',
    opportunities: 'Opportunités',
    payments: 'Paiements',
    payouts: 'Virements',
    commissions: 'Commissions',
    reports: 'Rapports',
    team: 'Admins & permissions',
    settings: 'Paramètres',
    pending: 'En attente',
    approved: 'Approuvé',
    rejected: 'Refusé',
    suspended: 'Suspendu',
    published: 'Publié',
    paid: 'Payés',
    cancel: 'Annuler',
    confirm: 'Confirmer',
    success: 'Action effectuée avec succès.',
    loading: 'Chargement de votre espace…',
    forbidden: 'Accès non autorisé',
    forbiddenText: 'Votre compte ne dispose pas de l’autorisation nécessaire pour cette section.',
    actions: 'Actions',
    grantAccess: 'Donner l’accès',
    removeAccess: 'Retirer l’accès',
    student: 'Étudiant',
    course: 'Cours',
    accessList: 'Accès accordés',
    save: 'Enregistrer',
    demoData: 'Données de démonstration',
    confirmTitle: 'Confirmer cette action',
    confirmText: 'Cette action modifiera les données de démonstration.',
    pendingPayout: 'En attente',
    amount: 'Montant',
    status: 'Statut',
    reference: 'Référence',
    date: 'Date',
    recipient: 'Bénéficiaire',
    settingsDemo: 'Paramètres de démonstration enregistrés localement.',
  },
  ar: {
    overview: 'نظرة عامة',
    creators: 'حسابات المنشئين',
    students: 'حسابات الطلاب',
    courses: 'مراجعة الدورات',
    import: 'استيراد قائمة تشغيل',
    access: 'الوصول المدفوع',
    opportunities: 'الفرص',
    payments: 'المدفوعات',
    payouts: 'التحويلات',
    commissions: 'العمولات',
    reports: 'التقارير',
    team: 'المشرفون والصلاحيات',
    settings: 'الإعدادات',
    pending: 'قيد الانتظار',
    approved: 'تمت الموافقة',
    rejected: 'مرفوض',
    suspended: 'موقوف',
    published: 'منشور',
    paid: 'مدفوع',
    cancel: 'إلغاء',
    confirm: 'تأكيد',
    success: 'تم تنفيذ الإجراء بنجاح.',
    loading: 'جارٍ تحميل لوحة الإدارة…',
    forbidden: 'غير مصرح بالوصول',
    forbiddenText: 'حسابك لا يملك صلاحية الوصول إلى هذا القسم.',
    actions: 'الإجراءات',
    grantAccess: 'منح الوصول',
    removeAccess: 'إزالة الوصول',
    student: 'الطالب',
    course: 'الدورة',
    accessList: 'صلاحيات الوصول الممنوحة',
    save: 'حفظ',
    demoData: 'بيانات تجريبية',
    confirmTitle: 'تأكيد هذا الإجراء',
    confirmText: 'سيؤدي هذا الإجراء إلى تغيير بيانات العرض التجريبي.',
    pendingPayout: 'قيد الانتظار',
    amount: 'المبلغ',
    status: 'الحالة',
    reference: 'المرجع',
    date: 'التاريخ',
    recipient: 'المستفيد',
    settingsDemo: 'تم حفظ إعدادات العرض التجريبي محلياً.',
  },
};

const SECTION_SUBTITLES: Record<'fr' | 'ar', Record<AdminSection, string>> = {
  fr: {
    overview: 'Modération, conformité et pilotage de la plateforme MedHQ.',
    creators: 'Vérifiez les diplômes, pièces professionnelles et demandes d’accès enseignant.',
    students: 'Validez les justificatifs universitaires et gérez les comptes apprenants.',
    courses: 'Lisez chaque cours, leçons et QCM avec leurs réponses, puis publiez, refusez ou dépubliez.',
    import: 'Importez une playlist YouTube pour créer un cours gratuit publié.',
    access: 'Accordez ou révoquez manuellement un accès à un cours payant.',
    opportunities: 'Publiez, refusez ou retirez les annonces déposées par les étudiants et enseignants.',
    payments: 'Suivez les transactions encaissées et les paiements étudiants en attente.',
    payouts: 'Contrôlez et validez les demandes de virement des enseignants créateurs.',
    commissions: 'Consultez la répartition des commissions plateforme et parts créateurs.',
    reports: 'Indicateurs clés d’activité, rétention et revenus de la plateforme.',
    team: 'Créez des comptes administrateurs, ajustez leurs permissions ou désactivez-les.',
    settings: 'Configuration générale de modération et paramètres de la plateforme.',
  },
  ar: {
    overview: 'إدارة ومراجعة منصة MedHQ.',
    creators: 'تحقق من الشهادات والوثائق المهنية لطلبات الأساتذة والمنشئين.',
    students: 'راجع البطاقات الجامعية وأدر حسابات الطلاب.',
    courses: 'اقرأ كل دورة ودروسها وأسئلتها مع الإجابات، ثم انشرها أو ارفضها أو ألغِ نشرها.',
    import: 'استورد قائمة تشغيل YouTube لإنشاء دورة مجانية منشورة.',
    access: 'امنح أو أزل صلاحية الوصول اليدوي للدورات المدفوعة.',
    opportunities: 'انشر أو ارفض أو احذف الإعلانات المقدمة من الطلاب والأساتذة.',
    payments: 'تابع المدفوعات المستلمة والعمليات قيد الانتظار.',
    payouts: 'راجع طلبات التحويل البنكي للأساتذة المنشئين.',
    commissions: 'اطلع على تفاصيل عمولات المنصة وحصص المنشئين.',
    reports: 'مؤشرات النشاط والنمو وإيرادات المنصة.',
    team: 'أنشئ حسابات المشرفين وعدّل صلاحياتهم أو عطّلها.',
    settings: 'الإعدادات العامة للمراجعة وتشغيل المنصة.',
  },
};

/** Demo data for the paid-access grant form (names and titles, not UI strings). */
const ACCESS_DEMO_STUDENTS = ['Yasmine Belkacem', 'Sofiane Kaci', 'Nour Saïdi'];
const ACCESS_DEMO_COURSES = ['ECG pratique', 'Neurologie clinique', 'Urgences pédiatriques'];

function routeSection(pathname: string): AdminSection {
  const clean = pathname.replace(/^\/(fr|ar)/, '');
  const slug = clean.split('/')[2];
  if (slug === 'accounts') return 'creators';
  if (slug === 'team') return 'team';
  if (slug && ADMIN_NAV_ITEMS.some(({ id }) => id === slug)) return slug as AdminSection;
  return 'overview';
}

/** `/admin/<segment>/<id>` opens the real detail screen inside that section. */
function detailId(pathname: string, segment: 'accounts' | 'courses' | 'opportunities'): string | null {
  const parts = pathname.replace(/^\/(fr|ar)/, '').split('/');
  return parts[2] === segment && parts[3] ? decodeURIComponent(parts[3]) : null;
}

function statusBadge(status: string, t: (key: string) => string) {
  const variant =
    status === 'approved' || status === 'published' || status === 'active' || status === 'paid'
      ? 'success'
      : status === 'pending' || status === 'submitted'
        ? 'warning'
        : status === 'rejected' || status === 'suspended'
          ? 'danger'
          : 'neutral';
  return <Badge variant={variant}>{t(status)}</Badge>;
}

export function AdminDashboardPage() {
  const locale = useLocale() === 'ar' ? 'ar' : 'fr';
  const t = (key: string) => STRINGS[locale][key] ?? key;
  const pathname = usePathname();
  const activeSection = routeSection(pathname);
  const detailAccountId = detailId(pathname, 'accounts');
  const detailCourseId = detailId(pathname, 'courses');
  const detailOpportunityId = detailId(pathname, 'opportunities');
  const { user, isInitializing } = useAuth();
  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';
  const superAdmin = user?.role === 'super_admin';
  const permissions = useMemo(() => user?.permissions ?? [], [user?.permissions]);
  // The overview is open to every admin: GET /admin/stats filters by permission (#45).
  const allowed =
    activeSection === 'overview' || permissionGranted(activeSection, permissions, superAdmin);

  // Same query as the overview tiles; review screens invalidate it after each decision.
  const statsQuery = useQuery({
    queryKey: queryKeys.admin.stats,
    queryFn: () => apiRequest<AdminStats>('/admin/stats'),
    staleTime: 30_000,
    enabled: isAdmin,
  });

  const [toast, setToast] = useState('');
  const [selectedStudent, setSelectedStudent] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('');
  const [accesses, setAccesses] = useState(() =>
    getDemoDashboardValue('accesses', [
      { student: 'Yasmine Belkacem', course: 'ECG pratique', status: 'Actif' },
    ]),
  );
  const [formError, setFormError] = useState('');
  const [confirmAction, setConfirmAction] = useState<(() => void) | null>(null);

  useEffect(() => {
    if (toast) {
      const timer = window.setTimeout(() => setToast(''), 3500);
      return () => window.clearTimeout(timer);
    }
  }, [toast]);

  useEffect(() => saveDemoDashboardValue('accesses', accesses), [accesses]);

  const visibleNav = useMemo(
    () =>
      ADMIN_NAV_ITEMS.filter(
        ({ id }) => id === 'overview' || permissionGranted(id, permissions, superAdmin),
      ),
    [permissions, superAdmin],
  );
  const heading = t(activeSection);

  // Accounts are counted for students and teachers together, so no per-role badge.
  const stats = statsQuery.data;
  const navBadges: Partial<Record<AdminSection, number>> = {
    courses: stats?.pendingCourses,
    opportunities: stats?.pendingOpportunities,
  };

  if (isInitializing) {
    return (
      <div className="min-h-screen grid place-items-center text-ink-muted student-content-panel">
        {t('loading')}
      </div>
    );
  }

  if (!user || !isAdmin) {
    return <AccessMessage title={t('forbidden')} text={t('forbiddenText')} />;
  }

  const isHeaderless = activeSection === 'overview';

  return (
    <>
      <AdminShell
        activeSection={activeSection}
        navItems={visibleNav}
        badges={navBadges}
        sectionTitle={isHeaderless ? undefined : heading}
        sectionSubtitle={isHeaderless ? undefined : SECTION_SUBTITLES[locale][activeSection]}
      >
        {!allowed ? (
          <Card variant="default" padding="lg">
            <div className="flex flex-col items-center text-center py-8 gap-3">
              <ShieldIcon className="h-8 w-8 text-brand-azure" />
              <h2 className="text-xl font-bold text-ink-primary">{t('forbidden')}</h2>
              <p className="text-sm text-ink-secondary max-w-md">{t('forbiddenText')}</p>
            </div>
          </Card>
        ) : (
          <div className="flex flex-col gap-[var(--space-4)] pb-[var(--space-6)] min-w-0">
            {toast && (
              <Alert variant="success" className="!bg-white/65 backdrop-blur-md">
                {toast}
              </Alert>
            )}

            {activeSection === 'overview' && <AdminStatsOverview />}

            {(activeSection === 'creators' || activeSection === 'students') &&
              (detailAccountId ? (
                <AdminAccountDetail accountId={detailAccountId} locale={locale} />
              ) : (
                <AdminAccountsList
                  role={activeSection === 'students' ? 'student' : 'teacher'}
                  locale={locale}
                />
              ))}

            {activeSection === 'courses' &&
              (detailCourseId ? (
                <AdminCourseReview key={detailCourseId} courseId={detailCourseId} locale={locale} />
              ) : (
                <AdminCourseQueue locale={locale} />
              ))}

            {activeSection === 'import' && <AdminPlaylistImport locale={locale} />}

            {activeSection === 'access' && (
              <AccessSection
                t={t}
                selectedStudent={selectedStudent}
                setSelectedStudent={setSelectedStudent}
                selectedCourse={selectedCourse}
                setSelectedCourse={setSelectedCourse}
                accesses={accesses}
                grant={() => {
                  if (!selectedStudent || !selectedCourse) {
                    setFormError(
                      locale === 'ar'
                        ? 'اختر طالباً ودورة.'
                        : 'Sélectionnez un étudiant et un cours.',
                    );
                    return;
                  }
                  setFormError('');
                  setAccesses((items) => [
                    ...items,
                    { student: selectedStudent, course: selectedCourse, status: 'Actif' },
                  ]);
                  setToast(t('success'));
                }}
                remove={(index) =>
                  setConfirmAction(() => () => {
                    setAccesses((items) => items.filter((_, i) => i !== index));
                    setToast(t('success'));
                  })
                }
                error={formError}
              />
            )}

            {activeSection === 'opportunities' &&
              (detailOpportunityId ? (
                <AdminOpportunityReview
                  key={detailOpportunityId}
                  opportunityId={detailOpportunityId}
                  locale={locale}
                />
              ) : (
                <AdminOpportunityQueue locale={locale} />
              ))}

            {activeSection === 'payments' && (
              <FinanceSection
                section="payments"
                title={heading}
                t={t}
                locale={locale}
                rows={[
                  ['PAY-2041', 'Yasmine Belkacem', '4 500 DA', '18 nov. 2026', 'paid'],
                  ['PAY-2040', 'Sofiane Kaci', '3 000 DA', '17 nov. 2026', 'pending'],
                  ['PAY-2039', 'Nour Saïdi', '2 500 DA', '16 nov. 2026', 'paid'],
                ]}
              />
            )}

            {activeSection === 'payouts' && (
              <FinanceSection
                section="payouts"
                title={heading}
                t={t}
                locale={locale}
                rows={[
                  ['PAY-REQ-81', 'Dr. Amira Bensaïd', '38 500 DA', '19 nov. 2026', 'pending'],
                  ['PAY-REQ-80', 'Pr. Karim Haddad', '62 000 DA', '15 nov. 2026', 'paid'],
                ]}
              />
            )}

            {activeSection === 'commissions' && (
              <FinanceSection
                section="commissions"
                title={heading}
                t={t}
                locale={locale}
                rows={[
                  ['VIR-301', 'Dr. Amira Bensaïd', '38 500 DA', '19 nov. 2026', 'pending'],
                  ['VIR-300', 'Pr. Karim Haddad', '62 000 DA', '15 nov. 2026', 'paid'],
                ]}
              />
            )}

            {activeSection === 'reports' && <ReportsSection t={t} locale={locale} />}

            {activeSection === 'team' && superAdmin && <AdminTeam locale={locale} />}

            {activeSection === 'settings' && (
              <SettingsSection t={t} locale={locale} onSave={() => setToast(t('settingsDemo'))} />
            )}
          </div>
        )}
      </AdminShell>

      <Dialog open={Boolean(confirmAction)} onOpenChange={(open) => !open && setConfirmAction(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t('confirmTitle')}</DialogTitle>
            <DialogDescription>{t('confirmText')}</DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-2 border-t border-line-subtle">
            <Button variant="outline" onClick={() => setConfirmAction(null)}>
              {t('cancel')}
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                confirmAction?.();
                setConfirmAction(null);
              }}
            >
              {t('confirm')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function AccessSection({
  t,
  selectedStudent,
  setSelectedStudent,
  selectedCourse,
  setSelectedCourse,
  accesses,
  grant,
  remove,
  error,
}: {
  t: (key: string) => string;
  selectedStudent: string;
  setSelectedStudent: (value: string) => void;
  selectedCourse: string;
  setSelectedCourse: (value: string) => void;
  accesses: { student: string; course: string; status: string }[];
  grant: () => void;
  remove: (index: number) => void;
  error: string;
}) {
  return (
    <div className="flex flex-col gap-[var(--space-5)]">
      <Card variant="default" padding="md">
        <h2 className="mb-4 text-lg font-bold text-ink-primary">{t('access')}</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="block min-w-0 text-sm font-medium text-ink-primary">
            {t('student')}
            <select
              value={selectedStudent}
              onChange={(e) => setSelectedStudent(e.target.value)}
              className="mt-1.5 block min-h-11 w-full rounded-[var(--radius-sm)] border border-line-default bg-surface-primary px-3 text-sm text-ink-primary focus:outline-none focus:ring-2 focus:ring-brand-azure"
            >
              <option value="">—</option>
              {ACCESS_DEMO_STUDENTS.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <label className="block min-w-0 text-sm font-medium text-ink-primary">
            {t('course')}
            <select
              value={selectedCourse}
              onChange={(e) => setSelectedCourse(e.target.value)}
              className="mt-1.5 block min-h-11 w-full rounded-[var(--radius-sm)] border border-line-default bg-surface-primary px-3 text-sm text-ink-primary focus:outline-none focus:ring-2 focus:ring-brand-azure"
            >
              <option value="">—</option>
              {ACCESS_DEMO_COURSES.map((title) => (
                <option key={title}>{title}</option>
              ))}
            </select>
          </label>
        </div>
        {error && (
          <p role="alert" className="mt-2 text-sm text-red-600">
            {error}
          </p>
        )}
        <Button
          className="mt-4"
          leftIcon={<LockKeyIcon className="h-4 w-4" weight="bold" />}
          onClick={grant}
        >
          {t('grantAccess')}
        </Button>
      </Card>

      <Card variant="default" padding="none" className="overflow-hidden min-w-0">
        <div className="border-b border-line-subtle px-4 sm:px-5 py-4 flex items-center justify-between gap-3">
          <span className="font-bold text-ink-primary">{t('accessList')}</span>
          <Badge variant="info">{accesses.length}</Badge>
        </div>
        <div className="w-full overflow-x-auto touch-pan-x">
          <table className="w-full min-w-[620px] text-left rtl:text-right border-collapse text-sm">
            <thead>
              <tr className="border-b border-line-subtle bg-surface-secondary/70 text-xs font-semibold text-ink-muted">
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {t('student')}
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {t('course')}
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {t('status')}
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {t('actions')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-subtle">
              {accesses.map((item, index) => (
                <tr
                  key={`${item.student}-${item.course}-${index}`}
                  className="hover:bg-surface-secondary/45 origami-transition"
                >
                  <td className="px-4 py-3.5 font-medium text-ink-primary whitespace-nowrap">
                    {item.student}
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-ink-primary min-w-[200px]">
                    {item.course}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    {statusBadge('approved', t)}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <Button
                      size="sm"
                      variant="danger"
                      leftIcon={<TrashIcon className="h-4 w-4" />}
                      onClick={() => remove(index)}
                    >
                      {t('removeAccess')}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function FinanceSection({
  section,
  title,
  rows,
  t,
  locale,
}: {
  section: 'payments' | 'payouts' | 'commissions';
  title: string;
  rows: string[][];
  t: (key: string) => string;
  locale: 'fr' | 'ar';
}) {
  const isAr = locale === 'ar';
  const kpiCards =
    section === 'payments'
      ? [
          {
            label: isAr ? 'إجمالي المدفوعات' : 'Encaissements totaux',
            value: '10 000 DA',
            subLabel: isAr ? 'المعاملات' : 'Transactions',
            subValue: `${rows.length}`,
            icon: CreditCardIcon,
          },
          {
            label: isAr ? 'المدفوعات المؤكدة' : 'Paiements validés',
            value: '7 000 DA',
            subLabel: isAr ? 'النسبة' : 'Taux',
            subValue: '70 %',
            icon: TrendUpIcon,
          },
          {
            label: t('pendingPayout'),
            value: '3 000 DA',
            subLabel: isAr ? 'بانتظار التأكيد' : 'À confirmer',
            subValue: '1',
            icon: WalletIcon,
          },
        ]
      : [
          {
            label: isAr ? 'إجمالي التحويلات' : 'Volume traité',
            value: '100 500 DA',
            subLabel: isAr ? 'العمليات' : 'Opérations',
            subValue: `${rows.length}`,
            icon: WalletIcon,
          },
          {
            label: isAr ? 'تم تحويله' : 'Versé aux créateurs',
            value: '62 000 DA',
            subLabel: isAr ? 'حصة الأساتذة' : 'Part créateurs',
            subValue: '85 %',
            icon: TrendUpIcon,
          },
          {
            label: t('pendingPayout'),
            value: '38 500 DA',
            subLabel: isAr ? 'عمولة المنصة' : 'Commission MedHQ',
            subValue: '15 %',
            icon: CreditCardIcon,
          },
        ];

  return (
    <div className="flex flex-col gap-[var(--space-6)]">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-[var(--space-4)]">
        {kpiCards.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card
              key={kpi.label}
              variant="glass"
              padding="md"
              className="flex flex-col justify-between gap-3"
            >
              <div className="flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <span className="block text-xs font-semibold text-ink-muted">{kpi.label}</span>
                  <Icon className="mt-2 h-5 w-5 text-brand-azure" />
                </div>
                <p className="text-2xl sm:text-3xl font-extrabold font-[var(--font-mono)] tabular-nums text-brand-navy leading-none">
                  {kpi.value}
                </p>
              </div>
              <div className="pt-2.5 border-t border-brand-navy/10 flex items-center justify-between gap-2 text-xs">
                <span className="text-ink-secondary">{kpi.subLabel}</span>
                <span className="font-bold font-[var(--font-mono)] tabular-nums text-brand-navy">
                  {kpi.subValue}
                </span>
              </div>
            </Card>
          );
        })}
      </div>

      <Card variant="glass" padding="none" className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-brand-navy/10 p-5">
          <h2 className="text-lg font-bold text-ink-primary">{title}</h2>
          <Badge variant="info">{t('demoData')}</Badge>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left rtl:text-right text-sm border-collapse">
            <thead>
              <tr className="border-b border-brand-navy/10 text-xs font-semibold text-ink-muted">
                {[t('reference'), t('recipient'), t('amount'), t('date'), t('status')].map(
                  (heading, i) => (
                    <th key={`${heading}-${i}`} className="px-5 py-3">
                      {heading}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-navy/10">
              {rows.map((row) => (
                <tr key={row[0]} className="hover:bg-white/30 origami-transition">
                  {row.map((cell, index) => (
                    <td
                      key={index}
                      className={`px-5 py-3.5 ${index === 0 || index === 2 || index === 3 ? 'font-mono tabular-nums text-xs' : ''} ${index === 2 ? 'font-bold text-brand-navy' : 'text-ink-primary'}`}
                    >
                      {index === 4 ? statusBadge(cell, t) : cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function ReportsSection({ t, locale }: { t: (key: string) => string; locale: 'fr' | 'ar' }) {
  const isAr = locale === 'ar';
  return (
    <div className="flex flex-col gap-[var(--space-6)]">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[
          [
            isAr ? 'النشاط الشهري' : 'Activité mensuelle',
            isAr ? '2 480 حساباً نشطاً' : '2 480 comptes actifs',
            '+12 %',
          ],
          [
            isAr ? 'مشاهدات الدورات' : 'Cours consultés',
            isAr ? '18 420 مشاهدة' : '18 420 consultations',
            '+8 %',
          ],
          [
            isAr ? 'إيرادات المنصة' : 'Revenus plateforme',
            '1 240 000 DA',
            '+16 %',
          ],
        ].map(([title, value, trend]) => (
          <Card key={title} variant="glass" padding="md">
            <p className="text-xs font-semibold text-ink-muted">{title}</p>
            <p className="mt-3 text-2xl font-extrabold font-[var(--font-mono)] tabular-nums text-brand-navy">
              {value}
            </p>
            <div className="mt-3 pt-2.5 border-t border-brand-navy/10 flex items-center justify-between">
              <Badge variant="success">{trend}</Badge>
              <span className="text-xs text-ink-muted">{t('demoData')}</span>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-[var(--space-4)] items-stretch">
        <Card
          variant="glass"
          padding="md"
          className="lg:col-span-5 flex flex-col justify-between gap-3"
        >
          <div>
            <h3 className="text-lg font-bold text-ink-primary">
              {isAr ? 'مصادر الإيرادات' : 'Répartition des revenus'}
            </h3>
            <p className="text-xs text-ink-muted">
              {isAr ? 'الدورات والتدريبات والكتب' : 'Cours, formations pratiques & manuels'}
            </p>
          </div>
          <AnimatedSteppedDonutChart
            segments={[
              {
                id: 'rep-courses',
                label: isAr ? 'دورات نظرية' : 'Cours théoriques',
                value: 62,
                displayValue: '62 %',
                color: '#2563EB',
                emphasized: true,
              },
              {
                id: 'rep-practical',
                label: isAr ? 'تكوينات عملية' : 'Formations pratiques',
                value: 26,
                displayValue: '26 %',
                color: '#81C1D9',
              },
              {
                id: 'rep-books',
                label: isAr ? 'كتب ومراجع' : 'Livres & Manuels',
                value: 12,
                displayValue: '12 %',
                color: '#142B4D',
              },
            ]}
            centerValue="100 %"
            centerLabel={isAr ? 'إجمالي المنصة' : 'Volume net'}
          />
        </Card>

        <Card
          variant="glass"
          padding="md"
          className="lg:col-span-7 flex flex-col justify-between gap-3"
        >
          <div>
            <h3 className="text-lg font-bold text-ink-primary">
              {isAr ? 'تطور التفاعل الشهري' : 'Engagement & complétion mensuels'}
            </h3>
            <p className="text-xs text-ink-muted">
              {isAr ? 'نسبة الحضور والإكمال على مدار 6 أشهر' : 'Assiduité et taux de complétion sur 6 mois'}
            </p>
          </div>
          <AnimatedSplineAreaChart
            points={[
              { id: 'r1', xLabel: 'Juin', fullTitle: 'Juin', primaryValue: 61, secondaryValue: 48, calloutBadge: '61 %' },
              { id: 'r2', xLabel: 'Juil', fullTitle: 'Juillet', primaryValue: 67, secondaryValue: 53, calloutBadge: '67 %' },
              { id: 'r3', xLabel: 'Août', fullTitle: 'Août', primaryValue: 64, secondaryValue: 57, calloutBadge: '64 %' },
              { id: 'r4', xLabel: 'Sept', fullTitle: 'Septembre', primaryValue: 79, secondaryValue: 68, calloutBadge: '79 %' },
              { id: 'r5', xLabel: 'Oct', fullTitle: 'Octobre', primaryValue: 85, secondaryValue: 74, calloutBadge: '85 %' },
              { id: 'r6', xLabel: 'Nov', fullTitle: 'Novembre', primaryValue: 91, secondaryValue: 80, calloutBadge: '91 %' },
            ]}
            primaryLabel={isAr ? 'نسبة التفاعل (%)' : 'Engagement (%)'}
            secondaryLabel={isAr ? 'إكمال الدورات (%)' : 'Complétion (%)'}
            defaultActiveIndex={5}
            emptyTitle={isAr ? 'لا توجد بيانات' : 'Aucune donnée'}
            emptySubtitle={
              isAr
                ? 'ستظهر إحصائيات التفاعل بمجرد توفر البيانات.'
                : 'Les statistiques d’engagement apparaîtront ici.'
            }
          />
        </Card>
      </div>
    </div>
  );
}

function SettingsSection({
  t,
  locale,
  onSave,
}: {
  t: (key: string) => string;
  locale: 'fr' | 'ar';
  onSave: () => void;
}) {
  const isAr = locale === 'ar';
  const [commissionRate, setCommissionRate] = useState('15');
  const [autoModeration, setAutoModeration] = useState(false);

  return (
    <Card variant="default" padding="lg" className="max-w-2xl">
      <div className="flex items-start gap-3 mb-5">
        <GearSixIcon className="h-6 w-6 shrink-0 text-brand-azure mt-0.5" weight="bold" />
        <div>
          <h2 className="text-lg font-bold text-ink-primary">{t('settings')}</h2>
          <p className="text-xs text-ink-muted">
            {isAr
              ? 'إعدادات المراجعة ونسبة عمولة المنصة.'
              : 'Paramètres de modération et commission plateforme.'}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <Input
          label={isAr ? 'نسبة عمولة المنصة (%)' : 'Commission plateforme (%)'}
          type="number"
          min={0}
          max={50}
          value={commissionRate}
          onChange={(e) => setCommissionRate(e.target.value)}
        />

        <label className="flex items-center justify-between gap-3 rounded-[var(--radius-sm)] bg-surface-secondary/60 border border-line-subtle p-3.5 cursor-pointer">
          <div>
            <p className="text-sm font-semibold text-ink-primary">
              {isAr ? 'المراجعة المسبقة للدورات' : 'Validation manuelle obligatoire des cours'}
            </p>
            <p className="text-xs text-ink-muted">
              {isAr
                ? 'يتطلب موافقة المشرف قبل نشر أي دورة جديدة.'
                : 'Requiert une approbation administrateur avant toute publication.'}
            </p>
          </div>
          <input
            type="checkbox"
            checked={!autoModeration}
            onChange={(e) => setAutoModeration(!e.target.checked)}
            className="h-4 w-4 accent-brand-azure"
          />
        </label>

        <div>
          <Button
            variant="primary"
            leftIcon={<CheckIcon className="h-4 w-4" weight="bold" />}
            onClick={onSave}
          >
            {t('save')}
          </Button>
        </div>
      </div>
    </Card>
  );
}

function AccessMessage({ title, text }: { title: string; text: string }) {
  return (
    <main className="grid min-h-screen place-items-center student-content-panel p-6">
      <Card variant="default" className="max-w-md text-center">
        <ShieldIcon className="mx-auto h-8 w-8 text-brand-azure" />
        <h1 className="mt-3 text-xl font-bold text-ink-primary">{title}</h1>
        <p className="mt-2 text-sm text-ink-secondary">{text}</p>
      </Card>
    </main>
  );
}
