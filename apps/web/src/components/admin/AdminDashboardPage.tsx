'use client';

import React, { useMemo } from 'react';
import { ShieldIcon } from '@phosphor-icons/react';
import { useQuery } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import type { AdminStats } from '@mhq/contracts';
import { usePathname } from '@/i18n/navigation';
import { useAuth } from '@/hooks/useAuth';
import { queryKeys } from '@/lib/query-keys';
import { apiRequest } from '@/services/apiClient';
import { Card } from '@/components/ui';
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
    account: 'Détail du compte',
    courses: 'Revue des cours',
    import: 'Import playlist',
    opportunities: 'Opportunités',
    team: 'Admins & permissions',
    loading: 'Chargement de votre espace…',
    forbidden: 'Accès non autorisé',
    forbiddenText: 'Votre compte ne dispose pas de l’autorisation nécessaire pour cette section.',
  },
  ar: {
    overview: 'نظرة عامة',
    creators: 'حسابات المنشئين',
    students: 'حسابات الطلاب',
    account: 'تفاصيل الحساب',
    courses: 'مراجعة الدورات',
    import: 'استيراد قائمة تشغيل',
    opportunities: 'الفرص',
    team: 'المشرفون والصلاحيات',
    loading: 'جارٍ تحميل لوحة الإدارة…',
    forbidden: 'غير مصرح بالوصول',
    forbiddenText: 'حسابك لا يملك صلاحية الوصول إلى هذا القسم.',
  },
};

const SECTION_SUBTITLES: Record<'fr' | 'ar', Record<AdminSection, string>> = {
  fr: {
    overview: 'Modération, conformité et pilotage de la plateforme MedHQ.',
    creators: 'Vérifiez les diplômes, pièces professionnelles et demandes d’accès enseignant.',
    students: 'Validez les justificatifs universitaires et gérez les comptes apprenants.',
    courses:
      'Lisez chaque cours, leçons et QCM avec leurs réponses, puis publiez, refusez ou dépubliez.',
    import: 'Importez une playlist YouTube pour créer un cours gratuit publié.',
    opportunities:
      'Publiez, refusez ou retirez les annonces déposées par les étudiants et enseignants.',
    team: 'Créez des comptes administrateurs, ajustez leurs permissions ou désactivez-les.',
  },
  ar: {
    overview: 'إدارة ومراجعة منصة MedHQ.',
    creators: 'تحقق من الشهادات والوثائق المهنية لطلبات الأساتذة والمنشئين.',
    students: 'راجع البطاقات الجامعية وأدر حسابات الطلاب.',
    courses: 'اقرأ كل دورة ودروسها وأسئلتها مع الإجابات، ثم انشرها أو ارفضها أو ألغِ نشرها.',
    import: 'استورد قائمة تشغيل YouTube لإنشاء دورة مجانية منشورة.',
    opportunities: 'انشر أو ارفض أو احذف الإعلانات المقدمة من الطلاب والأساتذة.',
    team: 'أنشئ حسابات المشرفين وعدّل صلاحياتهم أو عطّلها.',
  },
};

function routeSection(pathname: string): AdminSection {
  const clean = pathname.replace(/^\/(fr|ar)/, '');
  const slug = clean.split('/')[2];
  if (slug === 'accounts') return 'creators';
  if (slug === 'team') return 'team';
  if (slug && ADMIN_NAV_ITEMS.some(({ id }) => id === slug)) return slug as AdminSection;
  return 'overview';
}

/** `/admin/<segment>/<id>` opens the real detail screen inside that section. */
function detailId(
  pathname: string,
  segment: 'accounts' | 'courses' | 'opportunities',
): string | null {
  const parts = pathname.replace(/^\/(fr|ar)/, '').split('/');
  return parts[2] === segment && parts[3] ? decodeURIComponent(parts[3]) : null;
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

  const visibleNav = useMemo(
    () =>
      ADMIN_NAV_ITEMS.filter(
        ({ id }) => id === 'overview' || permissionGranted(id, permissions, superAdmin),
      ),
    [permissions, superAdmin],
  );
  // Student and teacher details share /admin/accounts/<id>: a neutral title fits both.
  const heading = detailAccountId ? t('account') : t(activeSection);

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
    <AdminShell
      activeSection={activeSection}
      navItems={visibleNav}
      badges={navBadges}
      sectionTitle={isHeaderless ? undefined : heading}
      sectionSubtitle={
        isHeaderless || detailAccountId ? undefined : SECTION_SUBTITLES[locale][activeSection]
      }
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
          {activeSection === 'overview' && <AdminStatsOverview />}

          {(activeSection === 'creators' || activeSection === 'students') &&
            (detailAccountId ? (
              <AdminAccountDetail
                key={detailAccountId}
                accountId={detailAccountId}
                locale={locale}
              />
            ) : (
              <AdminAccountsList
                key={activeSection}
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

          {activeSection === 'team' && superAdmin && <AdminTeam locale={locale} />}
        </div>
      )}
    </AdminShell>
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
