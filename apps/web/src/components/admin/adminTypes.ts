import type React from 'react';
import {
  BookOpenIcon,
  ClipboardTextIcon,
  GraduationCapIcon,
  ShieldIcon,
  SquaresFourIcon,
  UploadSimpleIcon,
  UsersIcon,
  type IconWeight,
} from '@phosphor-icons/react';
import type { Permission } from '@mhq/contracts';

export type AdminSection =
  'overview' | 'creators' | 'students' | 'courses' | 'import' | 'opportunities' | 'team';

export interface AdminNavItem {
  id: AdminSection;
  permission?: Permission;
  superOnly?: boolean;
  to: string;
  labelFr: string;
  labelAr: string;
  mobileLabelFr: string;
  mobileLabelAr: string;
  icon: React.ComponentType<{ className?: string; weight?: IconWeight }>;
}

export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  {
    id: 'overview',
    to: '/admin',
    labelFr: 'Vue d’ensemble',
    labelAr: 'نظرة عامة',
    mobileLabelFr: 'Aperçu',
    mobileLabelAr: 'نظرة عامة',
    icon: SquaresFourIcon,
  },
  {
    id: 'creators',
    permission: 'review_accounts',
    to: '/admin/accounts',
    labelFr: 'Comptes créateurs',
    labelAr: 'حسابات المنشئين',
    mobileLabelFr: 'Créateurs',
    mobileLabelAr: 'المنشئون',
    icon: GraduationCapIcon,
  },
  {
    id: 'students',
    permission: 'review_accounts',
    to: '/admin/students',
    labelFr: 'Comptes étudiants',
    labelAr: 'حسابات الطلاب',
    mobileLabelFr: 'Étudiants',
    mobileLabelAr: 'الطلاب',
    icon: UsersIcon,
  },
  {
    id: 'courses',
    permission: 'review_courses',
    to: '/admin/courses',
    labelFr: 'Revue des cours',
    labelAr: 'مراجعة الدورات',
    mobileLabelFr: 'Cours',
    mobileLabelAr: 'الدورات',
    icon: BookOpenIcon,
  },
  {
    id: 'import',
    permission: 'review_courses',
    to: '/admin/import',
    labelFr: 'Import playlist',
    labelAr: 'استيراد قائمة تشغيل',
    mobileLabelFr: 'Import',
    mobileLabelAr: 'استيراد',
    icon: UploadSimpleIcon,
  },
  {
    id: 'opportunities',
    permission: 'review_opportunities',
    to: '/admin/opportunities',
    labelFr: 'Opportunités',
    labelAr: 'الفرص',
    mobileLabelFr: 'Offres',
    mobileLabelAr: 'الفرص',
    icon: ClipboardTextIcon,
  },
  {
    id: 'team',
    superOnly: true,
    to: '/admin/team',
    labelFr: 'Admins & permissions',
    labelAr: 'المشرفون والصلاحيات',
    mobileLabelFr: 'Équipe',
    mobileLabelAr: 'الفريق',
    icon: ShieldIcon,
  },
];

export const SECTION_PERMISSIONS: { permission: Permission; section: AdminSection }[] = [
  { permission: 'review_accounts', section: 'creators' },
  { permission: 'review_accounts', section: 'students' },
  { permission: 'review_courses', section: 'courses' },
  { permission: 'review_courses', section: 'import' },
  { permission: 'review_opportunities', section: 'opportunities' },
];

export function permissionGranted(
  section: AdminSection,
  permissions: string[],
  superAdmin: boolean,
): boolean {
  if (superAdmin) return true;
  if (section === 'team') return false;
  return SECTION_PERMISSIONS.some(
    (entry) => entry.section === section && permissions.includes(entry.permission),
  );
}
