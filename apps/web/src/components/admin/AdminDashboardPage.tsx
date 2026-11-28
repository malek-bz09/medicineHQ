'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRightIcon,
  BookOpenIcon,
  CaretDownIcon,
  CheckCircleIcon,
  CheckIcon,
  ClipboardTextIcon,
  ClockIcon,
  CreditCardIcon,
  EyeIcon,
  EyeSlashIcon,
  FileTextIcon,
  GearSixIcon,
  GraduationCapIcon,
  ListIcon,
  LockKeyIcon,
  MagnifyingGlassIcon,
  ShieldIcon,
  SignOutIcon,
  SquaresFourIcon,
  UploadSimpleIcon,
  UsersIcon,
  WalletIcon,
  WarningCircleIcon,
  XIcon,
} from '@phosphor-icons/react';
import { useLocale } from 'next-intl';
import { Link, useNavigate, usePathname } from '@/i18n/navigation';
import { useAuth } from '@/hooks/useAuth';
import { Avatar, Badge, Button, Card, Input, MedHQLogo, Textarea } from '@/components/ui';
import { LanguageSwitch } from '@/components/layout/LanguageSwitch';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/shadcn/dropdown-menu';
import {
  getDemoAdminAccounts,
  getDemoDashboardValue,
  saveDemoAdminAccounts,
  saveDemoDashboardValue,
} from '@/services/demoAdminStore';

type AdminSection =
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
type ReviewStatus = 'pending' | 'approved' | 'rejected' | 'suspended';
type Permission =
  | 'view_overview'
  | 'review_accounts'
  | 'review_courses'
  | 'review_opportunities'
  | 'manage_access'
  | 'view_payments'
  | 'view_payouts'
  | 'view_commissions'
  | 'view_reports';

interface QueueAccount {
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

interface DemoCourse {
  id: string;
  title: string;
  creator: string;
  status: 'draft' | 'submitted' | 'published' | 'rejected';
  statusReason?: string;
  modules: { title: string; lessons: string[] }[];
  quizCount: number;
  checks: string[];
}

interface DemoOpportunity {
  id: string;
  title: string;
  author: string;
  organization: string;
  status: 'pending' | 'published' | 'rejected';
  statusReason?: string;
}

interface DemoAdmin {
  id: string;
  name: string;
  email: string;
  status: 'active' | 'suspended';
  permissions: AdminSection[];
  password?: string;
}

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
    admin: 'Administration',
    subtitle: 'Modération et pilotage de la plateforme MedHQ.',
    demo: 'Démo',
    search: 'Rechercher par nom ou e-mail',
    all: 'Tous les statuts',
    pending: 'En attente',
    approved: 'Approuvé',
    rejected: 'Refusé',
    suspended: 'Suspendu',
    draft: 'Brouillon',
    submitted: 'Soumis',
    published: 'Publié',
    reject: 'Refuser',
    approve: 'Approuver',
    suspend: 'Suspendre',
    reason: 'Motif obligatoire',
    cancel: 'Annuler',
    confirm: 'Confirmer',
    success: 'Action effectuée avec succès.',
    noResults: 'Aucun résultat',
    noItems: 'Rien à traiter pour le moment.',
    loading: 'Chargement de votre espace…',
    forbidden: 'Accès non autorisé',
    forbiddenText: 'Votre compte ne dispose pas de l’autorisation nécessaire pour cette section.',
    approvePublish: 'Approuver et publier',
    unpublish: 'Dépublier',
    accountQueue: 'Comptes à vérifier',
    allAccounts: 'Tous les comptes',
    courseQueue: 'Cours soumis pour examen',
    allCourses: 'Tous les cours',
    opportunityQueue: 'Annonces à modérer',
    publishedList: 'Annonces publiées',
    university: 'Université',
    specialty: 'Spécialité',
    academicYear: 'Année universitaire',
    documents: 'Documents déposés',
    submittedAt: 'Inscription',
    actions: 'Actions',
    preview: 'Aperçu complet',
    lessons: 'leçons',
    quizzes: 'QCM',
    contentChecks: 'Contrôles du contenu',
    playlistLink: 'Lien de playlist YouTube',
    createCourse: 'Créer le cours gratuit',
    grantAccess: 'Donner l’accès',
    removeAccess: 'Retirer l’accès',
    student: 'Étudiant',
    course: 'Cours',
    accessList: 'Accès accordés',
    createAdmin: 'Créer un administrateur',
    name: 'Nom complet',
    email: 'E-mail',
    password: 'Mot de passe',
    save: 'Enregistrer',
    resetPassword: 'Réinitialiser le mot de passe',
    edit: 'Modifier',
    create: 'Créer',
    sectionPermissions: 'Sections visibles pour cet administrateur',
    adminList: 'Administrateurs',
    active: 'Actif',
    view: 'Afficher',
    hide: 'Masquer',
    demoData: 'Données de démonstration',
    accountsWaiting: 'comptes à vérifier',
    phone: 'Téléphone',
    city: 'Ville',
    faculty: 'Faculté',
    registrationNumber: 'Numéro professionnel',
    motivation: 'Motivation',
    confirmText: 'Cette action modifiera les données de démonstration.',
    adminFormError:
      'Renseignez un nom, un e-mail valide et un mot de passe de 8 caractères minimum.',
    emailTaken: 'Un administrateur utilise déjà cette adresse e-mail.',
    adminDemoInfo: 'La création réelle du compte est à connecter au service d’administration.',
    documentDemo: '(démo)',
    noVisibleQueues: 'Aucune file de modération ne vous est attribuée.',
    confirmTitle: 'Confirmer cette action',
    rejectTitle: 'Refuser avec un motif',
    requiredReason: 'Saisissez un motif qui sera communiqué à la personne concernée.',
    feedback: 'Motif / retour obligatoire',
    close: 'Fermer',
    noPermission: 'Non autorisé',
    totals: 'Indicateurs',
    received: 'Reçus',
    paid: 'Payés',
    pendingPayout: 'En attente',
    month: 'Ce mois',
    amount: 'Montant',
    status: 'Statut',
    reference: 'Référence',
    date: 'Date',
    recipient: 'Bénéficiaire',
    actionRequired: 'À vérifier',
    quickLinks: 'Accès rapides',
    accounts: 'comptes',
    coursesWaiting: 'cours en attente',
    opportunitiesWaiting: 'opportunités en attente',
    settingsDemo: 'Cette page de paramètres est une interface de démonstration.',
    noAccounts: 'Aucun compte ne correspond à la recherche.',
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
    admin: 'الإدارة',
    subtitle: 'إدارة ومراجعة منصة MedHQ.',
    demo: 'تجريبي',
    search: 'البحث بالاسم أو البريد الإلكتروني',
    all: 'كل الحالات',
    pending: 'قيد الانتظار',
    approved: 'تمت الموافقة',
    rejected: 'مرفوض',
    suspended: 'موقوف',
    draft: 'مسودة',
    submitted: 'مرسل',
    published: 'منشور',
    reject: 'رفض',
    approve: 'موافقة',
    suspend: 'إيقاف',
    reason: 'السبب مطلوب',
    cancel: 'إلغاء',
    confirm: 'تأكيد',
    success: 'تم تنفيذ الإجراء بنجاح.',
    noResults: 'لا توجد نتائج',
    noItems: 'لا توجد عناصر للمراجعة حالياً.',
    loading: 'جارٍ تحميل لوحة الإدارة…',
    forbidden: 'غير مصرح بالوصول',
    forbiddenText: 'حسابك لا يملك صلاحية الوصول إلى هذا القسم.',
    approvePublish: 'الموافقة والنشر',
    unpublish: 'إلغاء النشر',
    accountQueue: 'الحسابات المطلوب التحقق منها',
    allAccounts: 'كل الحسابات',
    courseQueue: 'الدورات المرسلة للمراجعة',
    allCourses: 'كل الدورات',
    opportunityQueue: 'الفرص المطلوب مراجعتها',
    publishedList: 'الفرص المنشورة',
    university: 'الجامعة',
    specialty: 'التخصص',
    academicYear: 'السنة الدراسية',
    documents: 'الوثائق المرفوعة',
    submittedAt: 'تاريخ التسجيل',
    actions: 'الإجراءات',
    preview: 'معاينة كاملة',
    lessons: 'دروس',
    quizzes: 'اختبارات',
    contentChecks: 'فحوصات المحتوى',
    playlistLink: 'رابط قائمة تشغيل YouTube',
    createCourse: 'إنشاء دورة مجانية',
    grantAccess: 'منح الوصول',
    removeAccess: 'إزالة الوصول',
    student: 'الطالب',
    course: 'الدورة',
    accessList: 'صلاحيات الوصول الممنوحة',
    createAdmin: 'إنشاء مشرف',
    name: 'الاسم الكامل',
    email: 'البريد الإلكتروني',
    password: 'كلمة المرور',
    save: 'حفظ',
    resetPassword: 'إعادة تعيين كلمة المرور',
    edit: 'تعديل',
    create: 'إنشاء',
    sectionPermissions: 'الأقسام الظاهرة لهذا المشرف',
    adminList: 'المشرفون',
    active: 'نشط',
    view: 'إظهار',
    hide: 'إخفاء',
    demoData: 'بيانات تجريبية',
    accountsWaiting: 'حسابات بانتظار المراجعة',
    phone: 'الهاتف',
    city: 'المدينة',
    faculty: 'الكلية',
    registrationNumber: 'الرقم المهني',
    motivation: 'الدافع',
    confirmText: 'سيؤدي هذا الإجراء إلى تغيير بيانات العرض التجريبي.',
    adminFormError: 'أدخل الاسم والبريد الصحيح وكلمة مرور لا تقل عن 8 أحرف.',
    emailTaken: 'هذا البريد الإلكتروني مستخدم من قبل مشرف آخر.',
    adminDemoInfo: 'يجب ربط إنشاء الحساب الفعلي بخدمة الإدارة.',
    documentDemo: '(تجريبي)',
    noVisibleQueues: 'لم يتم تعيين أي قائمة مراجعة لحسابك.',
    confirmTitle: 'تأكيد هذا الإجراء',
    rejectTitle: 'الرفض مع ذكر السبب',
    requiredReason: 'أدخل سبباً سيظهر للشخص المعني.',
    feedback: 'السبب / الملاحظات مطلوبة',
    close: 'إغلاق',
    noPermission: 'غير مصرح',
    totals: 'المؤشرات',
    received: 'المستلمة',
    paid: 'مدفوع',
    pendingPayout: 'قيد الانتظار',
    month: 'هذا الشهر',
    amount: 'المبلغ',
    status: 'الحالة',
    reference: 'المرجع',
    date: 'التاريخ',
    recipient: 'المستفيد',
    actionRequired: 'يتطلب المراجعة',
    quickLinks: 'روابط سريعة',
    accounts: 'حسابات',
    coursesWaiting: 'دورات قيد الانتظار',
    opportunitiesWaiting: 'فرص قيد الانتظار',
    settingsDemo: 'صفحة الإعدادات هذه واجهة تجريبية.',
    noAccounts: 'لا توجد حسابات مطابقة للبحث.',
  },
};

const NAV: {
  id: AdminSection;
  permission?: Permission;
  superOnly?: boolean;
  icon: React.ElementType;
}[] = [
  { id: 'overview', permission: 'view_overview', icon: SquaresFourIcon },
  { id: 'creators', permission: 'review_accounts', icon: GraduationCapIcon },
  { id: 'students', permission: 'review_accounts', icon: UsersIcon },
  { id: 'courses', permission: 'review_courses', icon: BookOpenIcon },
  { id: 'import', permission: 'review_courses', icon: UploadSimpleIcon },
  { id: 'access', permission: 'manage_access', icon: LockKeyIcon },
  { id: 'opportunities', permission: 'review_opportunities', icon: ClipboardTextIcon },
  { id: 'payments', permission: 'view_payments', icon: CreditCardIcon },
  { id: 'payouts', permission: 'view_payouts', icon: WalletIcon },
  { id: 'commissions', permission: 'view_commissions', icon: WalletIcon },
  { id: 'reports', permission: 'view_reports', icon: FileTextIcon },
  { id: 'team', superOnly: true, icon: ShieldIcon },
  { id: 'settings', superOnly: true, icon: GearSixIcon },
];

const ACCOUNT_SEED: QueueAccount[] = [
  {
    id: 'c-101',
    type: 'creator',
    name: 'Dr. Amira Bensaïd',
    email: 'amira.bensaid@med.dz',
    university: 'Université d’Alger 1',
    specialty: 'Cardiologie',
    status: 'pending',
    submitted: '18 nov. 2026',
    credential: 'Maîtresse de conférences · CHU Mustapha',
    phone: '+213 555 010 101',
    city: 'Alger',
    faculty: 'Faculté de médecine',
    registrationNumber: 'RPPS-DZ-10482',
    motivation: 'Partager des cours de cardiologie clinique avec les étudiants.',
    documents: ['Diplôme universitaire.pdf', 'Attestation professionnelle.pdf'],
  },
  {
    id: 'c-102',
    type: 'creator',
    name: 'Pr. Karim Haddad',
    email: 'karim.haddad@univ.dz',
    university: 'Université d’Oran 1',
    specialty: 'Neurologie',
    status: 'approved',
    submitted: '12 nov. 2026',
    credential: 'Professeur hospitalo-universitaire',
    phone: '+213 555 010 102',
    city: 'Oran',
    faculty: 'Faculté de médecine',
    registrationNumber: 'RPPS-DZ-20831',
    motivation: 'Proposer des ressources de neurologie.',
    documents: ['Diplôme.pdf', 'Carte professionnelle.pdf'],
  },
  {
    id: 'c-103',
    type: 'creator',
    name: 'Dr. Leïla Mansouri',
    email: 'leila.mansouri@chu.dz',
    university: 'Université de Constantine 3',
    specialty: 'Pédiatrie',
    status: 'rejected',
    submitted: '08 nov. 2026',
    credential: 'Praticienne hospitalière',
    phone: '+213 555 010 103',
    city: 'Constantine',
    faculty: 'Faculté de médecine',
    registrationNumber: 'RPPS-DZ-30814',
    motivation: 'Créer des cours de pédiatrie.',
    documents: ['Diplôme.pdf'],
  },
  {
    id: 's-201',
    type: 'student',
    name: 'Yasmine Belkacem',
    email: 'yasmine.belkacem@etu.dz',
    university: 'Université d’Alger 1',
    year: '4e année · Médecine',
    status: 'pending',
    submitted: '19 nov. 2026',
    phone: '+213 555 020 201',
    city: 'Alger',
    faculty: 'Faculté de médecine',
    motivation: 'Accéder aux ressources de révision et aux QCM.',
    documents: ['Carte étudiante 2026-27.pdf', 'Certificat de scolarité.pdf'],
  },
  {
    id: 's-202',
    type: 'student',
    name: 'Sofiane Kaci',
    email: 'sofiane.kaci@etu.dz',
    university: 'Université de Tlemcen',
    year: '2e année · Médecine',
    status: 'approved',
    submitted: '15 nov. 2026',
    phone: '+213 555 020 202',
    city: 'Tlemcen',
    faculty: 'Faculté de médecine',
    documents: ['Carte étudiante.pdf'],
  },
  {
    id: 's-203',
    type: 'student',
    name: 'Nour Eddine Saïdi',
    email: 'nour.saidi@etu.dz',
    university: 'Université d’Annaba',
    year: '6e année · Médecine',
    status: 'suspended',
    submitted: '02 nov. 2026',
    phone: '+213 555 020 203',
    city: 'Annaba',
    faculty: 'Faculté de médecine',
    documents: ['Carte étudiante.pdf'],
  },
];

const COURSE_SEED: DemoCourse[] = [
  {
    id: 'crs-01',
    title: 'Bases de la cardiologie clinique',
    creator: 'Dr. Amira Bensaïd',
    status: 'submitted',
    modules: [
      {
        title: 'Module 1 · Sémiologie',
        lessons: ['Interrogatoire cardiovasculaire', 'Examen clinique'],
      },
      { title: 'Module 2 · ECG', lessons: ['Lecture systématique', 'Troubles du rythme'] },
    ],
    quizCount: 2,
    checks: ['Documents vérifiés', 'Aucun lien cassé', 'Contenu médical à valider'],
  },
  {
    id: 'crs-02',
    title: 'Neurologie : examen clinique',
    creator: 'Pr. Karim Haddad',
    status: 'published',
    modules: [
      {
        title: 'Module 1 · Examen neurologique',
        lessons: ['Paires crâniennes', 'Motricité et réflexes'],
      },
    ],
    quizCount: 1,
    checks: ['Documents vérifiés', 'Aucun lien cassé'],
  },
  {
    id: 'crs-03',
    title: 'Urgences pédiatriques',
    creator: 'Dr. Leïla Mansouri',
    status: 'draft',
    modules: [{ title: 'Module 1 · Introduction', lessons: ['Évaluation initiale'] }],
    quizCount: 0,
    checks: ['1 contrôle en attente'],
  },
];

const OPPORTUNITY_SEED: DemoOpportunity[] = [
  {
    id: 'op-01',
    title: 'Stage de recherche en cardiologie',
    author: 'Yasmine Belkacem',
    organization: 'CHU Mustapha · Alger',
    status: 'pending',
  },
  {
    id: 'op-02',
    title: 'Mentorat ECOS — médecine interne',
    author: 'Dr. Amira Bensaïd',
    organization: 'Université d’Alger 1',
    status: 'pending',
  },
  {
    id: 'op-03',
    title: 'Séminaire de neurologie clinique',
    author: 'Pr. Karim Haddad',
    organization: 'Université d’Oran 1',
    status: 'published',
  },
];

const DEMO_ADMINS: DemoAdmin[] = [
  {
    id: 'adm-01',
    name: 'Nadia Benali',
    email: 'nadia.benali@medhq.dz',
    status: 'active',
    permissions: ['creators', 'students', 'courses'],
  },
  {
    id: 'adm-02',
    name: 'Riad Cherif',
    email: 'riad.cherif@medhq.dz',
    status: 'active',
    permissions: ['payments'],
  },
];

const SECTION_PERMISSIONS: { permission: Permission; section: AdminSection }[] = [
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

function routeSection(pathname: string): AdminSection {
  const clean = pathname.replace(/^\/(fr|ar)/, '');
  const slug = clean.split('/')[2];
  if (slug === 'accounts') return 'creators';
  if (slug === 'team') return 'team';
  if (slug && NAV.some(({ id }) => id === slug)) return slug as AdminSection;
  return 'overview';
}

function permissionGranted(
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

function statusBadge(status: string, t: (key: string) => string) {
  const variant =
    status === 'approved' || status === 'published' || status === 'active'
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
  const navigate = useNavigate();
  const { user, isInitializing, signOut } = useAuth();
  const superAdmin = user?.role === 'super_admin';
  const permissions = user?.permissions ?? [];
  const allowed = permissionGranted(activeSection, permissions, superAdmin);
  const [accounts, setAccounts] = useState(() => getDemoDashboardValue('accounts', ACCOUNT_SEED));
  const [courses, setCourses] = useState(() => getDemoDashboardValue('courses', COURSE_SEED));
  const [opportunities, setOpportunities] = useState(() =>
    getDemoDashboardValue('opportunities', OPPORTUNITY_SEED),
  );
  const [admins, setAdmins] = useState<DemoAdmin[]>(() => {
    const storedAdmins = getDemoAdminAccounts();
    return storedAdmins.length
      ? storedAdmins.map((admin) => ({
          ...admin,
          status: admin.status === 'suspended' ? 'suspended' : 'active',
          permissions: admin.permissions.filter((permission): permission is AdminSection =>
            NAV.some(({ id }) => id === permission),
          ),
        }))
      : DEMO_ADMINS;
  });
  const [filters, setFilters] = useState<Partial<Record<AdminSection, string>>>({});
  const filter = filters[activeSection] ?? 'all';
  const setFilter = (value: string) =>
    setFilters((current) => ({ ...current, [activeSection]: value }));
  const [query, setQuery] = useState('');
  const [toast, setToast] = useState('');
  const [sidebarVisible, setSidebarVisible] = useState(true);
  const [reasonTarget, setReasonTarget] = useState<{
    kind: 'account' | 'course' | 'opportunity';
    id: string;
    action: string;
  } | null>(null);
  const [reason, setReason] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [playlist, setPlaylist] = useState('');
  const [selectedStudent, setSelectedStudent] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('');
  const [accesses, setAccesses] = useState(() =>
    getDemoDashboardValue('accesses', [
      { student: 'Yasmine Belkacem', course: 'ECG pratique', status: 'Actif' },
    ]),
  );
  const [newAdmin, setNewAdmin] = useState({ name: '', email: '', password: '' });
  const [formError, setFormError] = useState('');
  const [confirmAction, setConfirmAction] = useState<(() => void) | null>(null);

  useEffect(() => {
    if (toast) {
      const timer = window.setTimeout(() => setToast(''), 3500);
      return () => window.clearTimeout(timer);
    }
  }, [toast]);

  useEffect(() => saveDemoDashboardValue('accounts', accounts), [accounts]);
  useEffect(() => saveDemoDashboardValue('courses', courses), [courses]);
  useEffect(() => saveDemoDashboardValue('opportunities', opportunities), [opportunities]);
  useEffect(() => saveDemoDashboardValue('accesses', accesses), [accesses]);

  const visibleNav = NAV.filter(({ id }) => permissionGranted(id, permissions, superAdmin));
  const heading = t(activeSection);
  const firstAllowedSection = visibleNav[0]?.id;

  useEffect(() => {
    if (
      !isInitializing &&
      user?.role === 'admin' &&
      activeSection === 'overview' &&
      !allowed &&
      firstAllowedSection
    ) {
      const path =
        firstAllowedSection === 'overview'
          ? '/admin'
          : `/admin/${firstAllowedSection === 'creators' ? 'accounts' : firstAllowedSection}`;
      navigate(path, { replace: true });
    }
  }, [activeSection, allowed, firstAllowedSection, isInitializing, navigate, user?.role]);

  const filteredAccounts = useMemo(
    () =>
      accounts.filter((account) => {
        const typeMatches =
          activeSection === 'creators' ? account.type === 'creator' : account.type === 'student';
        const statusMatches = filter === 'all' || account.status === filter;
        const queryMatches = `${account.name} ${account.email} ${account.university}`
          .toLowerCase()
          .includes(query.toLowerCase());
        return typeMatches && statusMatches && queryMatches;
      }),
    [accounts, activeSection, filter, query],
  );

  const filteredCourses = courses.filter((course) => filter === 'all' || course.status === filter);
  const filteredOpportunities = opportunities.filter(
    (opportunity) => filter === 'all' || opportunity.status === filter,
  );

  const updateAccount = (id: string, status: ReviewStatus, statusReason?: string) => {
    setAccounts((current) =>
      current.map((account) =>
        account.id === id ? { ...account, status, statusReason } : account,
      ),
    );
    setToast(t('success'));
  };
  const updateCourse = (id: string, status: DemoCourse['status'], statusReason?: string) => {
    setCourses((current) =>
      current.map((course) => (course.id === id ? { ...course, status, statusReason } : course)),
    );
    setToast(t('success'));
  };
  const updateOpportunity = (
    id: string,
    status: DemoOpportunity['status'],
    statusReason?: string,
  ) => {
    setOpportunities((current) =>
      current.map((opportunity) =>
        opportunity.id === id ? { ...opportunity, status, statusReason } : opportunity,
      ),
    );
    setToast(t('success'));
  };
  const askReason = (kind: 'account' | 'course' | 'opportunity', id: string, action: string) => {
    setReason('');
    setReasonTarget({ kind, id, action });
  };
  const submitReason = () => {
    if (!reason.trim()) return;
    if (reasonTarget?.kind === 'account')
      updateAccount(
        reasonTarget.id,
        reasonTarget.action === 'suspend' ? 'suspended' : 'rejected',
        reason.trim(),
      );
    if (reasonTarget?.kind === 'course') updateCourse(reasonTarget.id, 'rejected', reason.trim());
    if (reasonTarget?.kind === 'opportunity')
      updateOpportunity(reasonTarget.id, 'rejected', reason.trim());
    setReasonTarget(null);
  };
  const handleSignOut = async () => {
    navigate('/', { replace: true });
    await signOut();
  };

  if (isInitializing)
    return (
      <div className="min-h-screen grid place-items-center text-ink-muted">{t('loading')}</div>
    );
  if (!user || (user.role !== 'admin' && !superAdmin)) {
    return <AccessMessage title={t('forbidden')} text={t('forbiddenText')} />;
  }

  return (
    <div
      className="min-h-screen flex bg-surface-canvas overflow-x-clip"
      dir={locale === 'ar' ? 'rtl' : 'ltr'}
    >
      <div
        aria-hidden={!sidebarVisible}
        className={[
          'hidden md:block md:shrink-0 overflow-x-clip transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
          sidebarVisible ? 'md:w-[244px] lg:w-[256px]' : 'md:w-0 pointer-events-none',
        ].join(' ')}
      >
        <aside
          className={[
            'w-[244px] lg:w-[256px] sticky top-0 h-screen bg-brand-navy transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
            sidebarVisible ? 'translate-x-0' : '-translate-x-full',
          ].join(' ')}
        >
          <Sidebar
            user={user}
            active={activeSection}
            nav={visibleNav}
            t={t}
            onClose={() => setSidebarVisible(false)}
          />
        </aside>
      </div>
      <div
        aria-hidden={!mobileOpen}
        className={[
          'fixed inset-0 z-50 md:hidden flex transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
          mobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none',
        ].join(' ')}
      >
        <button
          type="button"
          className="fixed inset-0 bg-brand-navy/45 backdrop-blur-[2px]"
          onClick={() => setMobileOpen(false)}
          aria-label={t('close')}
        />
        <aside className="relative z-10 h-full w-[272px] max-w-[85vw] bg-brand-navy shadow-[var(--shadow-elevated)]">
          <Sidebar
            user={user}
            active={activeSection}
            nav={visibleNav}
            t={t}
            onClose={() => setMobileOpen(false)}
            onItemClick={() => setMobileOpen(false)}
            isMobileDrawer
          />
        </aside>
      </div>
      <div className="flex-1 min-w-0 flex flex-col bg-surface-canvas">
        <header className="sticky top-0 z-30 h-[64px] bg-surface-canvas/95 backdrop-blur-md border-b border-line-subtle px-[var(--space-4)] sm:px-[var(--space-6)] lg:px-[var(--space-8)] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label={locale === 'ar' ? 'فتح القائمة' : 'Ouvrir le menu administration'}
              onClick={() => setMobileOpen(true)}
              className="md:hidden inline-flex h-10 w-10 -ml-2 items-center justify-center text-brand-navy hover:text-brand-azure transition-colors cursor-pointer shrink-0"
            >
              <ListIcon className="h-5 w-5" />
            </button>
            {!sidebarVisible && (
              <button
                type="button"
                aria-label={locale === 'ar' ? 'إظهار القائمة' : 'Afficher le menu administration'}
                onClick={() => setSidebarVisible(true)}
                className="hidden md:inline-flex h-10 w-10 -ml-2 items-center justify-center text-brand-navy hover:text-brand-azure transition-colors cursor-pointer shrink-0"
              >
                <ListIcon className="h-5 w-5" />
              </button>
            )}
            <div className="min-w-0 flex items-center gap-2 text-xs sm:text-sm">
              <Link
                to="/admin"
                className="font-medium text-ink-muted hover:text-brand-azure hidden lg:inline"
              >
                {t('admin')}
              </Link>
              <span className="text-ink-muted hidden lg:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-ink-primary truncate">{heading}</span>
            </div>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <LanguageSwitch />
            <Button
              variant="outline"
              size="sm"
              className="hidden sm:inline-flex !min-h-[38px]"
              leftIcon={<GraduationCapIcon className="h-4 w-4 text-brand-azure" />}
              onClick={() => navigate('/learn')}
            >
              {locale === 'ar' ? 'واجهة الطالب' : 'Vue étudiant'}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label={locale === 'ar' ? 'قائمة الحساب' : 'Menu du compte administrateur'}
                  className="inline-flex items-center gap-1.5 py-1 hover:opacity-85 transition-opacity cursor-pointer focus-visible:outline-none"
                >
                  <Avatar name={`${user.firstName} ${user.lastName}`} size="sm" />
                  <CaretDownIcon className="h-4 w-4 text-ink-muted hidden sm:block" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-0.5">
                    <p className="text-sm font-bold text-ink-primary truncate">
                      {user.firstName} {user.lastName}
                    </p>
                    <p className="text-xs text-ink-muted truncate">
                      {user.role === 'super_admin' ? 'Super admin' : 'Admin'}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => navigate('/learn')}>
                  <GraduationCapIcon className="h-4 w-4 text-brand-azure" />
                  <span>{locale === 'ar' ? 'واجهة الطالب' : 'Ouvrir la vue étudiant'}</span>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => navigate('/account')}>
                  <GearSixIcon className="h-4 w-4 text-brand-azure" />
                  <span>{locale === 'ar' ? 'الإعدادات' : 'Paramètres'}</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => void handleSignOut()}>
                  <SignOutIcon className="h-4 w-4 text-ink-muted" />
                  <span>{locale === 'ar' ? 'تسجيل الخروج' : 'Déconnexion'}</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main className="flex-1 px-[var(--space-4)] sm:px-[var(--space-6)] lg:px-[var(--space-8)] py-[var(--space-6)] lg:py-[var(--space-8)]">
          <div className="mx-auto w-full max-w-[1220px]">
            <div className="mb-[var(--space-6)] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="min-w-0">
                <h1 className="text-2xl sm:text-3xl font-bold text-ink-primary leading-tight">
                  {heading}
                </h1>
                <p className="mt-1 text-sm sm:text-base text-ink-secondary">{t('subtitle')}</p>
              </div>
              <Badge variant="info">{t('demoData')}</Badge>
            </div>
            {!allowed ? (
              <AccessMessage title={t('noPermission')} text={t('forbiddenText')} />
            ) : (
              <>
                {toast && (
                  <div
                    role="status"
                    className="mb-5 flex items-center gap-2 rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-800"
                  >
                    <CheckCircleIcon className="h-4 w-4" />
                    {toast}
                  </div>
                )}
                {activeSection === 'overview' && (
                  <Overview
                    accounts={accounts}
                    courses={courses}
                    opportunities={opportunities}
                    permissions={permissions}
                    superAdmin={superAdmin}
                    t={t}
                    navigate={navigate}
                  />
                )}
                {(activeSection === 'creators' || activeSection === 'students') && (
                  <AccountsPage
                    accounts={filteredAccounts}
                    query={query}
                    setQuery={setQuery}
                    filter={filter}
                    setFilter={setFilter}
                    t={t}
                    approve={updateAccount}
                    reject={(id) => askReason('account', id, 'reject')}
                    suspend={(id) => askReason('account', id, 'suspend')}
                  />
                )}
                {activeSection === 'courses' && (
                  <CoursesPage
                    courses={filteredCourses}
                    filter={filter}
                    setFilter={setFilter}
                    t={t}
                    approve={(id) => updateCourse(id, 'published')}
                    reject={(id) => askReason('course', id, 'reject')}
                    unpublish={(id) => setConfirmAction(() => () => updateCourse(id, 'draft'))}
                  />
                )}
                {activeSection === 'import' && (
                  <PlaylistPage
                    value={playlist}
                    setValue={setPlaylist}
                    t={t}
                    create={() => {
                      if (!/^https?:\/\/(www\.)?youtube\.com\/.*list=/.test(playlist)) {
                        setFormError(
                          locale === 'ar'
                            ? 'أدخل رابط قائمة تشغيل صالحاً.'
                            : 'Saisissez un lien de playlist YouTube valide.',
                        );
                        return;
                      }
                      setFormError('');
                      setCourses((current) => [
                        ...current,
                        {
                          id: `yt-${Date.now()}`,
                          title: 'Playlist YouTube importée',
                          creator: 'Admin MedHQ',
                          status: 'published',
                          modules: [
                            {
                              title: 'Vidéos de la playlist',
                              lessons: ['Contenu importé en mode démonstration'],
                            },
                          ],
                          quizCount: 0,
                          checks: ['Lien YouTube validé'],
                        },
                      ]);
                      setToast(
                        locale === 'ar'
                          ? 'تمت إضافة دورة تجريبية من قائمة التشغيل.'
                          : 'Cours de démonstration créé depuis la playlist.',
                      );
                      setPlaylist('');
                    }}
                    error={formError}
                  />
                )}
                {activeSection === 'access' && (
                  <AccessPage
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
                {activeSection === 'opportunities' && (
                  <OpportunitiesPage
                    opportunities={filteredOpportunities}
                    filter={filter}
                    setFilter={setFilter}
                    t={t}
                    approve={(id) => updateOpportunity(id, 'published')}
                    reject={(id) => askReason('opportunity', id, 'reject')}
                  />
                )}
                {activeSection === 'payments' && (
                  <DemoTablePage
                    title={heading}
                    t={t}
                    rows={[
                      ['PAY-2041', 'Yasmine Belkacem', '4 500 DA', '18 nov. 2026', 'paid'],
                      ['PAY-2040', 'Sofiane Kaci', '3 000 DA', '17 nov. 2026', 'pending'],
                      ['PAY-2039', 'Nour Saïdi', '2 500 DA', '16 nov. 2026', 'paid'],
                    ]}
                  />
                )}
                {activeSection === 'payouts' && (
                  <DemoTablePage
                    title={heading}
                    t={t}
                    rows={[
                      ['PAY-REQ-81', 'Dr. Amira Bensaïd', '38 500 DA', '19 nov. 2026', 'pending'],
                      ['PAY-REQ-80', 'Pr. Karim Haddad', '62 000 DA', '15 nov. 2026', 'paid'],
                    ]}
                  />
                )}
                {activeSection === 'commissions' && (
                  <DemoTablePage
                    title={heading}
                    t={t}
                    rows={[
                      ['VIR-301', 'Dr. Amira Bensaïd', '38 500 DA', '19 nov. 2026', 'pending'],
                      ['VIR-300', 'Pr. Karim Haddad', '62 000 DA', '15 nov. 2026', 'paid'],
                    ]}
                  />
                )}
                {activeSection === 'reports' && <ReportsPage t={t} />}
                {activeSection === 'team' && (
                  <TeamPage
                    admins={admins}
                    setAdmins={setAdmins}
                    newAdmin={newAdmin}
                    setNewAdmin={setNewAdmin}
                    t={t}
                    toast={setToast}
                  />
                )}
                {activeSection === 'settings' && <SettingsPage t={t} />}
              </>
            )}
          </div>
        </main>
      </div>
      {reasonTarget && (
        <Modal title={t('rejectTitle')} close={() => setReasonTarget(null)}>
          <p className="mb-3 text-sm text-ink-secondary">{t('requiredReason')}</p>
          <Textarea
            label={t('feedback')}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            required
            rows={4}
          />
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setReasonTarget(null)}>
              {t('cancel')}
            </Button>
            <Button variant="danger" disabled={!reason.trim()} onClick={submitReason}>
              {t('confirm')}
            </Button>
          </div>
        </Modal>
      )}
      {confirmAction && (
        <Modal title={t('confirmTitle')} close={() => setConfirmAction(null)}>
          <p className="text-sm text-ink-secondary">{t('confirmText')}</p>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmAction(null)}>
              {t('cancel')}
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                confirmAction();
                setConfirmAction(null);
              }}
            >
              {t('confirm')}
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Sidebar({
  user,
  active,
  nav,
  t,
  onClose,
  onItemClick,
  isMobileDrawer = false,
}: {
  user: NonNullable<ReturnType<typeof useAuth>['user']>;
  active: AdminSection;
  nav: typeof NAV;
  t: (key: string) => string;
  onClose: () => void;
  onItemClick?: () => void;
  isMobileDrawer?: boolean;
}) {
  const fullName = `${user.firstName} ${user.lastName}`;
  const groups = [
    { title: t('admin'), items: nav.slice(0, 7) },
    { title: t('totals'), items: nav.slice(7, 11) },
    { title: t('team'), items: nav.slice(11) },
  ].filter((group) => group.items.length > 0);
  return (
    <div className="flex flex-col h-full bg-brand-navy text-ink-inverse select-none">
      <div className="px-[var(--space-5)] h-[64px] border-b border-white/10 flex items-center justify-between shrink-0">
        <Link
          to="/admin"
          onClick={onItemClick}
          className="inline-flex items-center gap-2.5 focus-visible:outline-none"
        >
          <MedHQLogo size="sm" variant="inverse" />
        </Link>
        <button
          type="button"
          aria-label={t('close')}
          onClick={onClose}
          className="inline-flex h-9 w-9 -mr-2 items-center justify-center text-ink-inverse-muted hover:text-ink-inverse transition-colors cursor-pointer"
        >
          <XIcon className="h-4 w-4" />
        </button>
      </div>
      <div className="px-[var(--space-5)] py-[var(--space-4)] border-b border-white/10 bg-white/[0.04]">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar name={fullName} size="sm" />
          <div className="min-w-0">
            <p className="text-sm font-bold text-ink-inverse truncate">{fullName}</p>
            <p className="text-xs text-ink-inverse-muted truncate">
              {user.role === 'super_admin' ? 'Super admin' : 'Admin'}
            </p>
          </div>
        </div>
      </div>
      <nav
        aria-label={t('admin')}
        dir="rtl"
        className="creator-nav-scroll flex-1 overflow-y-auto overflow-x-hidden"
      >
        <div
          dir="ltr"
          className="pl-[var(--space-2)] pr-0 py-[var(--space-4)] flex flex-col gap-[var(--space-4)]"
        >
          {groups.map((group) => (
            <div key={group.title}>
              <p className="px-[var(--space-3)] mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-inverse-muted/75">
                {group.title}
              </p>
              <ul className="flex flex-col gap-1">
                {group.items.map(({ id, icon: Icon }) => {
                  const isActive = active === id;
                  return (
                    <li key={id}>
                      <Link
                        to={
                          id === 'overview'
                            ? '/admin'
                            : `/admin/${id === 'creators' ? 'accounts' : id}`
                        }
                        aria-current={isActive ? 'page' : undefined}
                        onClick={onItemClick}
                        className={[
                          'creator-nav-item flex items-center justify-between gap-2.5 pl-[var(--space-3)] min-h-[42px] text-sm',
                          !isMobileDrawer ? 'creator-nav-item-fused' : '',
                          isActive ? 'creator-nav-item--active' : '',
                          isActive
                            ? isMobileDrawer
                              ? 'bg-surface-canvas text-brand-navy font-bold rounded-[14px] pr-[var(--space-3)] mr-[var(--space-3)]'
                              : 'bg-surface-canvas text-brand-navy font-bold rounded-l-[14px] rounded-r-none pr-[var(--space-4)] mr-0'
                            : 'text-ink-inverse-muted hover:bg-white/10 hover:text-ink-inverse font-medium rounded-[14px] pr-[var(--space-3)] mr-[var(--space-3)]',
                        ].join(' ')}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={[
                              'h-4 w-4 shrink-0 transition-colors duration-200 ease-out',
                              isActive ? 'text-brand-azure' : 'text-brand-sky/80',
                            ].join(' ')}
                            weight={isActive ? 'bold' : 'regular'}
                            aria-hidden="true"
                          />
                          <span className="truncate">{t(id)}</span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </nav>
      <div className="p-[var(--space-3)] border-t border-white/10 bg-brand-navy shrink-0">
        <Link
          to="/learn"
          onClick={onItemClick}
          className="w-full inline-flex items-center justify-between gap-2 px-[var(--space-3)] min-h-[40px] rounded-[12px] text-sm font-semibold text-ink-inverse hover:bg-white/10 transition-colors duration-200 cursor-pointer"
        >
          <span className="inline-flex items-center gap-2.5">
            <GraduationCapIcon className="h-4 w-4 text-brand-sky shrink-0" />
            <span>{t('student')}</span>
          </span>
          <ArrowRightIcon className="h-3.5 w-3.5 text-ink-inverse-muted" />
        </Link>
      </div>
    </div>
  );
}

function Overview({
  accounts,
  courses,
  opportunities,
  permissions,
  superAdmin,
  t,
  navigate,
}: {
  accounts: QueueAccount[];
  courses: DemoCourse[];
  opportunities: DemoOpportunity[];
  permissions: string[];
  superAdmin: boolean;
  t: (key: string) => string;
  navigate: (path: string) => void;
}) {
  const canView = (section: AdminSection) => permissionGranted(section, permissions, superAdmin);
  const pendingAccounts = accounts.filter(
    (item) =>
      item.status === 'pending' && canView(item.type === 'creator' ? 'creators' : 'students'),
  ).length;
  const pendingCourses = courses.filter((item) => item.status === 'submitted').length;
  const pendingOpportunities = opportunities.filter((item) => item.status === 'pending').length;
  const summary = [
    canView('creators') || canView('students')
      ? `${pendingAccounts} ${t('accountsWaiting')}`
      : null,
    canView('courses') ? `${pendingCourses} ${t('coursesWaiting')}` : null,
    canView('opportunities') ? `${pendingOpportunities} ${t('opportunitiesWaiting')}` : null,
  ].filter((item): item is string => item !== null);
  const stats = [
    {
      label: t('accountsWaiting'),
      value: pendingAccounts,
      icon: UsersIcon,
      path: '/admin/accounts',
      visible: canView('creators') || canView('students'),
    },
    {
      label: t('coursesWaiting'),
      value: pendingCourses,
      icon: BookOpenIcon,
      path: '/admin/courses',
      visible: canView('courses'),
    },
    {
      label: t('opportunitiesWaiting'),
      value: pendingOpportunities,
      icon: ClipboardTextIcon,
      path: '/admin/opportunities',
      visible: canView('opportunities'),
    },
  ].filter((item) => item.visible);
  return (
    <div className="space-y-6">
      <Card variant="deep" padding="lg">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold">{t('overview')} · MedHQ</h2>
            <p className="mt-2 text-sm text-ink-inverse-muted">
              {summary.length ? summary.join(' · ') : t('noVisibleQueues')}
            </p>
          </div>
          {summary.length > 0 && (
            <Badge variant="warning" icon={<ClockIcon className="h-3 w-3" />}>
              {t('actionRequired')}
            </Badge>
          )}
        </div>
      </Card>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map(({ label, value, icon: Icon, path }) => (
          <button key={label} type="button" onClick={() => navigate(path)} className="text-left">
            <Card variant="interactive" className="h-full">
              <div className="flex justify-between">
                <div>
                  <p className="text-sm font-semibold text-ink-muted">{label}</p>
                  <p className="mt-3 text-3xl font-extrabold font-[var(--font-mono)] text-brand-navy">
                    {value}
                  </p>
                </div>
                <Icon className="h-5 w-5 text-brand-azure" />
              </div>
              <div className="mt-4 flex items-center gap-1 border-t border-line-subtle pt-3 text-xs font-semibold text-brand-azure">
                {t('quickLinks')} <ArrowRightIcon className="h-3 w-3" />
              </div>
            </Card>
          </button>
        ))}
      </div>
      <Card>
        <h3 className="font-bold text-ink-primary">{t('quickLinks')}</h3>
        <div className="mt-4 flex flex-wrap gap-3">
          {canView('creators') && (
            <Link
              className="rounded border border-line-subtle p-3 text-sm hover:border-brand-azure"
              to="/admin/accounts"
            >
              {t('creators')}{' '}
              <span className="font-bold">
                {accounts.filter((a) => a.type === 'creator' && a.status === 'pending').length}
              </span>
            </Link>
          )}
          {canView('students') && (
            <Link
              className="rounded border border-line-subtle p-3 text-sm hover:border-brand-azure"
              to="/admin/students"
            >
              {t('students')}{' '}
              <span className="font-bold">
                {accounts.filter((a) => a.type === 'student' && a.status === 'pending').length}
              </span>
            </Link>
          )}
          {canView('courses') && (
            <Link
              className="rounded border border-line-subtle p-3 text-sm hover:border-brand-azure"
              to="/admin/courses"
            >
              {t('courses')}
            </Link>
          )}
          {canView('opportunities') && (
            <Link
              className="rounded border border-line-subtle p-3 text-sm hover:border-brand-azure"
              to="/admin/opportunities"
            >
              {t('opportunities')}
            </Link>
          )}
        </div>
      </Card>
    </div>
  );
}

function AccountsPage({
  accounts,
  query,
  setQuery,
  filter,
  setFilter,
  t,
  approve,
  reject,
  suspend,
}: {
  accounts: QueueAccount[];
  query: string;
  setQuery: (value: string) => void;
  filter: string;
  setFilter: (value: string) => void;
  t: (key: string) => string;
  approve: (id: string, status: ReviewStatus) => void;
  reject: (id: string) => void;
  suspend: (id: string) => void;
}) {
  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-[1fr_220px]">
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('search')}
          leftIcon={<MagnifyingGlassIcon className="h-4 w-4" />}
        />
        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          className="min-h-11 rounded border border-line-default bg-surface-primary px-3 text-sm"
        >
          <option value="all">{t('all')}</option>
          {(['pending', 'approved', 'rejected', 'suspended'] as const).map((s) => (
            <option key={s} value={s}>
              {t(s)}
            </option>
          ))}
        </select>
      </div>
      <Card padding="none" className="overflow-hidden">
        <div className="border-b border-line-subtle px-5 py-4">
          <h2 className="font-bold">{t('accountQueue')}</h2>
          <p className="text-xs text-ink-muted">
            {accounts.length} · {t('demoData')}
          </p>
        </div>
        {accounts.length === 0 ? (
          <Empty text={t('noAccounts')} />
        ) : (
          <div className="divide-y divide-line-subtle">
            {accounts.map((account) => (
              <article key={account.id} className="p-5">
                <div className="flex flex-col justify-between gap-4 xl:flex-row">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-ink-primary">{account.name}</h3>
                      {statusBadge(account.status, t)}
                      <span className="text-xs text-ink-muted">{account.submitted}</span>
                    </div>
                    <p className="mt-1 text-sm text-brand-azure">{account.email}</p>
                    <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                      <p>
                        <span className="text-ink-muted">{t('university')}: </span>
                        {account.university}
                      </p>
                      {account.specialty && (
                        <p>
                          <span className="text-ink-muted">{t('specialty')}: </span>
                          {account.specialty}
                        </p>
                      )}
                      {account.year && (
                        <p>
                          <span className="text-ink-muted">{t('academicYear')}: </span>
                          {account.year}
                        </p>
                      )}
                      {account.credential && (
                        <p>
                          <span className="text-ink-muted">{t('name')}: </span>
                          {account.credential}
                        </p>
                      )}
                      {account.phone && (
                        <p>
                          <span className="text-ink-muted">{t('phone')}: </span>
                          {account.phone}
                        </p>
                      )}
                      {account.city && (
                        <p>
                          <span className="text-ink-muted">{t('city')}: </span>
                          {account.city}
                        </p>
                      )}
                      {account.faculty && (
                        <p>
                          <span className="text-ink-muted">{t('faculty')}: </span>
                          {account.faculty}
                        </p>
                      )}
                      {account.registrationNumber && (
                        <p>
                          <span className="text-ink-muted">{t('registrationNumber')}: </span>
                          {account.registrationNumber}
                        </p>
                      )}
                    </div>
                    {account.motivation && (
                      <p className="mt-3 text-sm">
                        <span className="text-ink-muted">{t('motivation')}: </span>
                        {account.motivation}
                      </p>
                    )}
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold">{t('documents')}:</span>
                      {account.documents.map((doc) => (
                        <a
                          key={doc}
                          href="#"
                          onClick={(event) => event.preventDefault()}
                          className="inline-flex items-center gap-1 rounded bg-surface-secondary px-2 py-1 text-brand-azure hover:underline"
                        >
                          <FileTextIcon className="h-3 w-3" />
                          {doc} <span className="text-ink-muted">{t('documentDemo')}</span>
                        </a>
                      ))}
                    </div>
                    {account.statusReason && (
                      <p className="mt-3 rounded border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                        {t('reason')}: {account.statusReason}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-start gap-2 xl:max-w-[350px] xl:justify-end">
                    {account.status !== 'approved' && (
                      <Button size="sm" onClick={() => approve(account.id, 'approved')}>
                        <CheckIcon className="h-4 w-4" />
                        {t('approve')}
                      </Button>
                    )}
                    {account.status !== 'rejected' && (
                      <Button size="sm" variant="danger" onClick={() => reject(account.id)}>
                        {t('reject')}
                      </Button>
                    )}
                    {account.status !== 'suspended' && (
                      <Button size="sm" variant="outline" onClick={() => suspend(account.id)}>
                        {t('suspend')}
                      </Button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

function CoursesPage({
  courses,
  filter,
  setFilter,
  t,
  approve,
  reject,
  unpublish,
}: {
  courses: DemoCourse[];
  filter: string;
  setFilter: (value: string) => void;
  t: (key: string) => string;
  approve: (id: string) => void;
  reject: (id: string) => void;
  unpublish: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState<string | null>(
    courses.find((c) => c.status === 'submitted')?.id ?? null,
  );
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="font-bold">{t('courseQueue')}</h2>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="min-h-11 rounded border border-line-default bg-white px-3 text-sm"
        >
          <option value="all">{t('all')}</option>
          {['draft', 'submitted', 'published', 'rejected'].map((s) => (
            <option key={s} value={s}>
              {t(s)}
            </option>
          ))}
        </select>
      </div>
      {courses.length === 0 ? (
        <Empty text={t('noItems')} />
      ) : (
        courses.map((course) => (
          <Card key={course.id} padding="none" className="overflow-hidden">
            <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-bold">{course.title}</h3>
                  {statusBadge(course.status, t)}
                </div>
                <p className="mt-1 text-sm text-ink-muted">{course.creator}</p>
                {course.statusReason && (
                  <p className="mt-2 text-xs text-amber-800">
                    {t('reason')}: {course.statusReason}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setExpanded(expanded === course.id ? null : course.id)}
                >
                  {t('preview')} <CaretDownIcon className="h-4 w-4" />
                </Button>
                {course.status === 'submitted' && (
                  <>
                    <Button size="sm" onClick={() => approve(course.id)}>
                      {t('approvePublish')}
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => reject(course.id)}>
                      {t('reject')}
                    </Button>
                  </>
                )}
                {course.status === 'published' && (
                  <Button size="sm" variant="outline" onClick={() => unpublish(course.id)}>
                    {t('unpublish')}
                  </Button>
                )}
              </div>
            </div>
            {expanded === course.id && (
              <div className="grid gap-5 border-t border-line-subtle bg-surface-secondary/40 p-5 lg:grid-cols-3">
                <div>
                  <h4 className="mb-2 text-sm font-bold">{t('preview')}</h4>
                  {course.modules.map((module) => (
                    <div
                      key={module.title}
                      className="mb-2 rounded border border-line-subtle bg-white p-3"
                    >
                      <p className="text-sm font-semibold">{module.title}</p>
                      <ul className="mt-1 list-inside list-disc text-xs text-ink-secondary">
                        {module.lessons.map((lesson) => (
                          <li key={lesson}>{lesson}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
                <div>
                  <h4 className="mb-2 text-sm font-bold">{t('quizzes')}</h4>
                  <p className="text-sm text-ink-secondary">{course.quizCount} QCM inclus</p>
                </div>
                <div>
                  <h4 className="mb-2 text-sm font-bold">{t('contentChecks')}</h4>
                  <ul className="space-y-2">
                    {course.checks.map((check) => (
                      <li key={check} className="flex items-center gap-2 text-sm">
                        <CheckCircleIcon className="h-4 w-4 text-green-600" />
                        {check}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </Card>
        ))
      )}
    </div>
  );
}

function OpportunitiesPage({
  opportunities,
  filter,
  setFilter,
  t,
  approve,
  reject,
}: {
  opportunities: DemoOpportunity[];
  filter: string;
  setFilter: (value: string) => void;
  t: (key: string) => string;
  approve: (id: string) => void;
  reject: (id: string) => void;
}) {
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="font-bold">{t('opportunityQueue')}</h2>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="min-h-11 rounded border bg-white px-3 text-sm"
        >
          <option value="all">{t('all')}</option>
          {['pending', 'published', 'rejected'].map((s) => (
            <option key={s} value={s}>
              {t(s)}
            </option>
          ))}
        </select>
      </div>
      {opportunities.length ? (
        opportunities.map((opportunity) => (
          <Card key={opportunity.id}>
            <div className="flex flex-col justify-between gap-4 sm:flex-row">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-bold">{opportunity.title}</h3>
                  {statusBadge(opportunity.status, t)}
                </div>
                <p className="mt-1 text-sm text-ink-secondary">
                  {opportunity.organization} · {opportunity.author}
                </p>
                <p className="mt-3 text-sm text-ink-muted">
                  Annonce de démonstration — détail de l’offre à examiner.
                </p>
                {opportunity.statusReason && (
                  <p className="mt-2 text-xs text-amber-800">
                    {t('reason')}: {opportunity.statusReason}
                  </p>
                )}
              </div>
              <div className="flex gap-2">
                {opportunity.status === 'pending' && (
                  <>
                    <Button size="sm" onClick={() => approve(opportunity.id)}>
                      {t('approve')}
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => reject(opportunity.id)}>
                      {t('reject')}
                    </Button>
                  </>
                )}
              </div>
            </div>
          </Card>
        ))
      ) : (
        <Empty text={t('noItems')} />
      )}
    </div>
  );
}

function PlaylistPage({
  value,
  setValue,
  t,
  create,
  error,
}: {
  value: string;
  setValue: (value: string) => void;
  t: (key: string) => string;
  create: () => void;
  error: string;
}) {
  return (
    <Card className="max-w-3xl">
      <div className="mb-4 flex items-center gap-3">
        <div className="rounded-lg bg-red-50 p-3 text-red-600">
          <UploadSimpleIcon className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-bold">{t('import')}</h2>
          <p className="text-sm text-ink-muted">{t('demoData')}</p>
        </div>
      </div>
      <Input
        label={t('playlistLink')}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="https://www.youtube.com/playlist?list=..."
        error={error || undefined}
      />
      <Button className="mt-4" onClick={create}>
        {t('createCourse')}
      </Button>
    </Card>
  );
}

function AccessPage({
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
    <div className="space-y-5">
      <Card>
        <h2 className="mb-4 font-bold">{t('access')}</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="text-sm font-medium">
            {t('student')}
            <select
              value={selectedStudent}
              onChange={(e) => setSelectedStudent(e.target.value)}
              className="mt-1 block min-h-11 w-full rounded border border-line-default bg-white px-3"
            >
              <option value="">—</option>
              <option>Yasmine Belkacem</option>
              <option>Sofiane Kaci</option>
              <option>Nour Saïdi</option>
            </select>
          </label>
          <label className="text-sm font-medium">
            {t('course')}
            <select
              value={selectedCourse}
              onChange={(e) => setSelectedCourse(e.target.value)}
              className="mt-1 block min-h-11 w-full rounded border border-line-default bg-white px-3"
            >
              <option value="">—</option>
              <option>ECG pratique</option>
              <option>Neurologie clinique</option>
              <option>Urgences pédiatriques</option>
            </select>
          </label>
        </div>
        {error && (
          <p role="alert" className="mt-2 text-sm text-red-600">
            {error}
          </p>
        )}
        <Button className="mt-4" onClick={grant}>
          {t('grantAccess')}
        </Button>
      </Card>
      <Card padding="none" className="overflow-hidden">
        <div className="border-b p-5 font-bold">{t('accessList')}</div>
        {accesses.map((item, index) => (
          <div
            key={`${item.student}-${item.course}-${index}`}
            className="flex flex-wrap items-center justify-between gap-3 border-b p-4 text-sm last:border-0"
          >
            <span>
              {item.student} · <strong>{item.course}</strong>
            </span>
            <div className="flex items-center gap-3">
              {statusBadge('approved', t)}
              <Button size="sm" variant="danger" onClick={() => remove(index)}>
                {t('removeAccess')}
              </Button>
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}

function TeamPage({
  admins,
  setAdmins,
  newAdmin,
  setNewAdmin,
  t,
  toast,
}: {
  admins: DemoAdmin[];
  setAdmins: React.Dispatch<React.SetStateAction<DemoAdmin[]>>;
  newAdmin: { name: string; email: string; password: string };
  setNewAdmin: React.Dispatch<
    React.SetStateAction<{ name: string; email: string; password: string }>
  >;
  t: (key: string) => string;
  toast: (value: string) => void;
}) {
  const [error, setError] = useState('');
  const persist = (next: DemoAdmin[]) => {
    setAdmins(next);
    saveDemoAdminAccounts(next);
  };
  const createAdmin = (event: React.FormEvent) => {
    event.preventDefault();
    if (admins.some((admin) => admin.email.toLowerCase() === newAdmin.email.trim().toLowerCase())) {
      setError(t('emailTaken'));
      return;
    }
    if (
      !newAdmin.name.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newAdmin.email) ||
      newAdmin.password.length < 8
    ) {
      setError(t('adminFormError'));
      return;
    }
    persist([
      ...admins,
      {
        id: `adm-${Date.now()}`,
        name: newAdmin.name,
        email: newAdmin.email,
        password: newAdmin.password,
        status: 'active',
        permissions: [],
      },
    ]);
    setNewAdmin({ name: '', email: '', password: '' });
    setError('');
    toast(t('success'));
  };
  const togglePermission = (adminId: string, permission: AdminSection) => {
    persist(
      admins.map((admin) =>
        admin.id !== adminId
          ? admin
          : {
              ...admin,
              permissions: admin.permissions.includes(permission)
                ? admin.permissions.filter((item) => item !== permission)
                : [...admin.permissions, permission],
            },
      ),
    );
    toast(t('success'));
  };
  const setStatus = (adminId: string, status: DemoAdmin['status']) => {
    persist(admins.map((admin) => (admin.id === adminId ? { ...admin, status } : admin)));
    toast(t('success'));
  };
  const updateAdmin = (admin: DemoAdmin) => {
    const name = window.prompt(t('edit'), admin.name);
    if (!name?.trim()) return;
    const email = window.prompt(t('email'), admin.email);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast(t('adminFormError'));
      return;
    }
    if (
      email &&
      admins.some(
        (item) => item.id !== admin.id && item.email.toLowerCase() === email.toLowerCase(),
      )
    ) {
      toast(t('emailTaken'));
      return;
    }
    persist(
      admins.map((item) =>
        item.id === admin.id ? { ...item, name: name.trim(), ...(email ? { email } : {}) } : item,
      ),
    );
    toast(t('success'));
  };
  return (
    <div className="space-y-6">
      <Card>
        <h2 className="mb-4 font-bold">{t('createAdmin')}</h2>
        <form onSubmit={createAdmin} className="grid gap-4 md:grid-cols-3">
          <Input
            label={t('name')}
            value={newAdmin.name}
            onChange={(e) => setNewAdmin({ ...newAdmin, name: e.target.value })}
            required
          />
          <Input
            label={t('email')}
            type="email"
            value={newAdmin.email}
            onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })}
            required
          />
          <Input
            label={t('password')}
            type="password"
            value={newAdmin.password}
            onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })}
            required
            minLength={8}
          />
          {error && (
            <p role="alert" className="text-sm text-red-600 md:col-span-3">
              {error}
            </p>
          )}
          <div className="md:col-span-3">
            <Button type="submit">{t('create')}</Button>
          </div>
        </form>
        <p className="mt-3 text-xs text-ink-muted">
          {t('demoData')} · {t('adminDemoInfo')}
        </p>
      </Card>
      <Card padding="none" className="overflow-hidden">
        <div className="border-b p-5 font-bold">{t('adminList')}</div>
        {admins.map((admin) => (
          <div key={admin.id} className="border-b p-5 last:border-0">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-bold">
                  {admin.name} {statusBadge(admin.status, t)}
                </p>
                <p className="text-sm text-ink-muted">{admin.email}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => updateAdmin(admin)}>
                  {t('edit')}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const password = window.prompt(`${t('resetPassword')} (8+)`);
                    if (password && password.length >= 8) {
                      persist(
                        admins.map((item) => (item.id === admin.id ? { ...item, password } : item)),
                      );
                      toast(t('success'));
                    }
                  }}
                >
                  {t('resetPassword')}
                </Button>
                <Button
                  size="sm"
                  variant={admin.status === 'active' ? 'danger' : 'outline'}
                  onClick={() => {
                    const next = admin.status === 'active' ? 'suspended' : 'active';
                    if (next !== 'suspended' || window.confirm(t('confirmTitle')))
                      setStatus(admin.id, next);
                  }}
                >
                  {t(admin.status === 'active' ? 'suspend' : 'active')}
                </Button>
              </div>
            </div>
            <div className="mt-4">
              <p className="mb-2 text-xs font-semibold text-ink-muted">{t('sectionPermissions')}</p>
              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {NAV.filter(({ id }) => id !== 'team' && id !== 'settings').map(({ id }) => {
                  const enabled = admin.permissions.includes(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => togglePermission(admin.id, id)}
                      className={`flex min-h-10 items-center justify-between gap-2 rounded border px-3 text-left text-xs ${enabled ? 'border-brand-azure bg-blue-50 text-brand-navy' : 'border-line-subtle text-ink-secondary'}`}
                    >
                      <span>{t(id)}</span>
                      {enabled ? (
                        <EyeIcon className="h-4 w-4" aria-label={t('view')} />
                      ) : (
                        <EyeSlashIcon className="h-4 w-4" aria-label={t('hide')} />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}

function DemoTablePage({
  title,
  rows,
  t,
}: {
  title: string;
  rows: string[][];
  t: (key: string) => string;
}) {
  return (
    <Card padding="none" className="overflow-hidden">
      <div className="flex items-center justify-between border-b p-5">
        <h2 className="font-bold">{title}</h2>
        <Badge variant="info">{t('demoData')}</Badge>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[600px] text-left text-sm">
          <thead className="bg-surface-secondary text-xs text-ink-muted">
            <tr>
              {[t('reference'), t('recipient'), t('amount'), t('date'), t('status')].map(
                (heading, i) => (
                  <th key={`${heading}-${i}`} className="px-4 py-3">
                    {heading}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-line-subtle">
            {rows.map((row) => (
              <tr key={row[0]}>
                {row.map((cell, index) => (
                  <td key={index} className="px-4 py-3">
                    {index === 4 ? statusBadge(cell, t) : cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function ReportsPage({ t }: { t: (key: string) => string }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {[
        ['Activité mensuelle', '2 480 comptes actifs', '+12 %'],
        ['Cours consultés', '18 420 consultations', '+8 %'],
        ['Revenus plateforme', '1 240 000 DA', '+16 %'],
      ].map(([title, value, trend]) => (
        <Card key={title}>
          <p className="text-sm font-semibold text-ink-muted">{title}</p>
          <p className="mt-3 text-2xl font-bold">{value}</p>
          <Badge variant="success" className="mt-3">
            {trend}
          </Badge>
          <p className="mt-4 text-xs text-ink-muted">{t('demoData')}</p>
        </Card>
      ))}
    </div>
  );
}

function SettingsPage({ t }: { t: (key: string) => string }) {
  return (
    <Card className="max-w-2xl">
      <div className="flex items-start gap-3">
        <GearSixIcon className="mt-1 h-5 w-5 text-brand-azure" />
        <div>
          <h2 className="font-bold">{t('settings')}</h2>
          <p className="mt-2 text-sm text-ink-secondary">{t('settingsDemo')}</p>
          <Button className="mt-4" variant="outline" onClick={() => window.alert(t('demoData'))}>
            {t('save')}
          </Button>
        </div>
      </div>
    </Card>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="grid min-h-48 place-items-center p-8 text-center">
      <div>
        <WarningCircleIcon className="mx-auto h-6 w-6 text-ink-muted" />
        <p className="mt-3 text-sm text-ink-muted">{text}</p>
      </div>
    </div>
  );
}

function AccessMessage({ title, text }: { title: string; text: string }) {
  return (
    <main className="grid min-h-screen place-items-center bg-surface-canvas p-6">
      <Card className="max-w-md text-center">
        <ShieldIcon className="mx-auto h-8 w-8 text-brand-azure" />
        <h1 className="mt-3 text-xl font-bold">{title}</h1>
        <p className="mt-2 text-sm text-ink-secondary">{text}</p>
      </Card>
    </main>
  );
}

function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-[60] grid place-items-center bg-brand-navy/50 p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-dialog-title"
        className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl"
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 id="admin-dialog-title" className="font-bold">
            {title}
          </h2>
          <button type="button" onClick={close} aria-label="Close">
            <XIcon className="h-4 w-4" />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
