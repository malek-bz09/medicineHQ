import type React from 'react';
import {
  BookOpenIcon,
  ClipboardTextIcon,
  CreditCardIcon,
  FileTextIcon,
  GearSixIcon,
  GraduationCapIcon,
  LockKeyIcon,
  PercentIcon,
  ShieldIcon,
  SquaresFourIcon,
  UploadSimpleIcon,
  UsersIcon,
  WalletIcon,
  type IconWeight,
} from '@phosphor-icons/react';

export type AdminSection =
  | 'overview'
  | 'creators'
  | 'students'
  | 'courses'
  | 'import'
  | 'access'
  | 'opportunities'
  | 'payments'
  | 'payouts'
  | 'commissions'
  | 'reports'
  | 'team'
  | 'settings';

export type ReviewStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export type Permission =
  | 'view_overview'
  | 'review_accounts'
  | 'review_courses'
  | 'review_opportunities'
  | 'manage_access'
  | 'view_payments'
  | 'view_payouts'
  | 'view_commissions'
  | 'view_reports';

export interface QueueAccount {
  id: string;
  type: 'creator' | 'student';
  name: string;
  email: string;
  university: string;
  specialty?: string;
  year?: string;
  status: ReviewStatus;
  statusReason?: string;
  submitted: string;
  documents: string[];
  credential?: string;
  phone?: string;
  city?: string;
  faculty?: string;
  registrationNumber?: string;
  motivation?: string;
}

export interface DemoCourse {
  id: string;
  title: string;
  creator: string;
  status: 'draft' | 'submitted' | 'published' | 'rejected';
  statusReason?: string;
  modules: { title: string; lessons: string[] }[];
  quizCount: number;
  checks: string[];
}

export interface DemoOpportunity {
  id: string;
  title: string;
  author: string;
  organization: string;
  status: 'pending' | 'published' | 'rejected';
  statusReason?: string;
}

export interface DemoAdmin {
  id: string;
  name: string;
  email: string;
  status: 'active' | 'suspended';
  permissions: AdminSection[];
  password?: string;
}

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
    permission: 'view_overview',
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
    id: 'access',
    permission: 'manage_access',
    to: '/admin/access',
    labelFr: 'Accès payant',
    labelAr: 'الوصول المدفوع',
    mobileLabelFr: 'Accès',
    mobileLabelAr: 'الوصول',
    icon: LockKeyIcon,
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
    id: 'payments',
    permission: 'view_payments',
    to: '/admin/payments',
    labelFr: 'Paiements',
    labelAr: 'المدفوعات',
    mobileLabelFr: 'Paiements',
    mobileLabelAr: 'المدفوعات',
    icon: CreditCardIcon,
  },
  {
    id: 'payouts',
    permission: 'view_payouts',
    to: '/admin/payouts',
    labelFr: 'Virements',
    labelAr: 'التحويلات',
    mobileLabelFr: 'Virements',
    mobileLabelAr: 'التحويلات',
    icon: WalletIcon,
  },
  {
    id: 'commissions',
    permission: 'view_commissions',
    to: '/admin/commissions',
    labelFr: 'Commissions',
    labelAr: 'العمولات',
    mobileLabelFr: 'Commissions',
    mobileLabelAr: 'العمولات',
    icon: PercentIcon,
  },
  {
    id: 'reports',
    permission: 'view_reports',
    to: '/admin/reports',
    labelFr: 'Rapports',
    labelAr: 'التقارير',
    mobileLabelFr: 'Rapports',
    mobileLabelAr: 'التقارير',
    icon: FileTextIcon,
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
  {
    id: 'settings',
    superOnly: true,
    to: '/admin/settings',
    labelFr: 'Paramètres',
    labelAr: 'الإعدادات',
    mobileLabelFr: 'Réglages',
    mobileLabelAr: 'الإعدادات',
    icon: GearSixIcon,
  },
];

export const SECTION_PERMISSIONS: { permission: Permission; section: AdminSection }[] = [
  { permission: 'view_overview', section: 'overview' },
  { permission: 'review_accounts', section: 'creators' },
  { permission: 'review_accounts', section: 'students' },
  { permission: 'review_courses', section: 'courses' },
  { permission: 'review_courses', section: 'import' },
  { permission: 'manage_access', section: 'access' },
  { permission: 'review_opportunities', section: 'opportunities' },
  { permission: 'view_payments', section: 'payments' },
  { permission: 'view_payouts', section: 'payouts' },
  { permission: 'view_commissions', section: 'commissions' },
  { permission: 'view_reports', section: 'reports' },
];

export function permissionGranted(
  section: AdminSection,
  permissions: string[],
  superAdmin: boolean,
): boolean {
  if (superAdmin) return true;
  if (section === 'team' || section === 'settings') return false;
  if (permissions.includes(section)) return true;
  return SECTION_PERMISSIONS.some(
    (entry) => entry.section === section && permissions.includes(entry.permission),
  );
}
