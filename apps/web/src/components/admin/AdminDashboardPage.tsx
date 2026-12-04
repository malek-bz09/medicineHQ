'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  CaretDownIcon,
  CheckCircleIcon,
  CheckIcon,
  CreditCardIcon,
  EyeIcon,
  EyeSlashIcon,
  FileTextIcon,
  GearSixIcon,
  LockKeyIcon,
  MagnifyingGlassIcon,
  PencilSimpleIcon,
  PlusIcon,
  ProhibitIcon,
  ShieldIcon,
  TrashIcon,
  TrendUpIcon,
  UploadSimpleIcon,
  WalletIcon,
  WarningCircleIcon,
  XIcon,
} from '@phosphor-icons/react';
import { useLocale } from 'next-intl';
import { useNavigate, usePathname } from '@/i18n/navigation';
import { useAuth } from '@/hooks/useAuth';
import {
  Alert,
  Badge,
  Button,
  Card,
  FilterBar,
  FilterDropdown,
  FilterResetButton,
  Input,
  Textarea,
} from '@/components/ui';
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
import {
  getDemoAdminAccounts,
  getDemoDashboardValue,
  saveDemoAdminAccounts,
  saveDemoDashboardValue,
} from '@/services/demoAdminStore';
import { AdminShell } from './AdminShell';
import { AdminOverviewSection } from './AdminOverviewSection';
import {
  ADMIN_NAV_ITEMS,
  permissionGranted,
  type AdminSection,
  type DemoAdmin,
  type DemoCourse,
  type DemoOpportunity,
  type QueueAccount,
  type ReviewStatus,
} from './adminTypes';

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
    subtitle: 'Modération, conformité et pilotage de la plateforme MedHQ.',
    search: 'Rechercher par nom, e-mail ou faculté',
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
    colon: ':',
    quizIncluded: 'QCM inclus',
    openParen: '(',
    closeParen: ')',
    cancel: 'Annuler',
    confirm: 'Confirmer',
    success: 'Action effectuée avec succès.',
    noItems: 'Rien à traiter pour le moment.',
    loading: 'Chargement de votre espace…',
    forbidden: 'Accès non autorisé',
    forbiddenText: 'Votre compte ne dispose pas de l’autorisation nécessaire pour cette section.',
    approvePublish: 'Approuver et publier',
    unpublish: 'Dépublier',
    accountQueue: 'Comptes à vérifier',
    courseQueue: 'Cours soumis pour examen',
    allCourses: 'Tous les cours',
    opportunityQueue: 'Annonces à modérer',
    university: 'Université',
    specialty: 'Spécialité',
    academicYear: 'Année universitaire',
    documents: 'Documents déposés',
    actions: 'Actions',
    preview: 'Aperçu complet',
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
    accountName: 'Nom du compte',
    credential: 'Titre / Fonction',
    submittedAt: 'Soumis le',
    author: 'Auteur',
    organization: 'Organisation',
    title: 'Titre',
    modules: 'Modules',
    scrollHint: 'Glissez horizontalement pour voir toutes les colonnes',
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
    paid: 'Payés',
    pendingPayout: 'En attente',
    amount: 'Montant',
    status: 'Statut',
    reference: 'Référence',
    date: 'Date',
    recipient: 'Bénéficiaire',
    actionRequired: 'À vérifier',
    quickLinks: 'Accès rapides',
    settingsDemo: 'Paramètres de démonstration enregistrés localement.',
    noAccounts: 'Aucun compte ne correspond à la recherche.',
    reset: 'Réinitialiser',
    allUniversities: 'Toutes les universités',
    searchCourses: 'Rechercher un cours ou un créateur…',
    searchOpportunities: 'Rechercher une annonce, organisation ou auteur…',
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
    colon: ':',
    quizIncluded: 'اختبارات متضمّنة',
    openParen: '(',
    closeParen: ')',
    cancel: 'إلغاء',
    confirm: 'تأكيد',
    success: 'تم تنفيذ الإجراء بنجاح.',
    noItems: 'لا توجد عناصر للمراجعة حالياً.',
    loading: 'جارٍ تحميل لوحة الإدارة…',
    forbidden: 'غير مصرح بالوصول',
    forbiddenText: 'حسابك لا يملك صلاحية الوصول إلى هذا القسم.',
    approvePublish: 'الموافقة والنشر',
    unpublish: 'إلغاء النشر',
    accountQueue: 'الحسابات المطلوب التحقق منها',
    courseQueue: 'الدورات المرسلة للمراجعة',
    allCourses: 'كل الدورات',
    opportunityQueue: 'الفرص المطلوب مراجعتها',
    university: 'الجامعة',
    specialty: 'التخصص',
    academicYear: 'السنة الدراسية',
    documents: 'الوثائق المرفوعة',
    actions: 'الإجراءات',
    preview: 'معاينة كاملة',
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
    accountName: 'اسم الحساب',
    credential: 'الصفة / اللقب',
    submittedAt: 'تاريخ التقديم',
    author: 'الناشر',
    organization: 'المؤسسة',
    title: 'العنوان',
    modules: 'الوحدات',
    scrollHint: 'مرر أفقياً لعرض جميع الأعمدة',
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
    paid: 'مدفوع',
    pendingPayout: 'قيد الانتظار',
    amount: 'المبلغ',
    status: 'الحالة',
    reference: 'المرجع',
    date: 'التاريخ',
    recipient: 'المستفيد',
    actionRequired: 'يتطلب المراجعة',
    quickLinks: 'روابط سريعة',
    settingsDemo: 'تم حفظ إعدادات العرض التجريبي محلياً.',
    noAccounts: 'لا توجد حسابات مطابقة للبحث.',
    reset: 'إعادة ضبط',
    allUniversities: 'كل الجامعات',
    searchCourses: 'ابحث عن دورة أو منشئ…',
    searchOpportunities: 'ابحث عن فرصة أو مؤسسة أو ناشر…',
  },
};

const SECTION_SUBTITLES: Record<'fr' | 'ar', Record<AdminSection, string>> = {
  fr: {
    overview: 'Modération, conformité et pilotage de la plateforme MedHQ.',
    creators: 'Vérifiez les diplômes, pièces professionnelles et demandes d’accès enseignant.',
    students: 'Validez les justificatifs universitaires et gérez les comptes apprenants.',
    courses: 'Inspectez la structure, les leçons, les QCM et les contrôles qualité avant publication.',
    import: 'Importez une playlist YouTube pour générer un cours gratuit de démonstration.',
    access: 'Accordez ou révoquez manuellement un accès à un cours payant.',
    opportunities: 'Modérez les offres de stage, bourses et appels à candidatures soumis.',
    payments: 'Suivez les transactions encaissées et les paiements étudiants en attente.',
    payouts: 'Contrôlez et validez les demandes de virement des enseignants créateurs.',
    commissions: 'Consultez la répartition des commissions plateforme et parts créateurs.',
    reports: 'Indicateurs clés d’activité, rétention et revenus de la plateforme.',
    team: 'Créez des comptes administrateurs et ajustez leurs permissions par section.',
    settings: 'Configuration générale de modération et paramètres de la plateforme.',
  },
  ar: {
    overview: 'إدارة ومراجعة منصة MedHQ.',
    creators: 'تحقق من الشهادات والوثائق المهنية لطلبات الأساتذة والمنشئين.',
    students: 'راجع البطاقات الجامعية وأدر حسابات الطلاب.',
    courses: 'افحص الوحدات والدروس والاختبارات وفحوصات الجودة قبل النشر.',
    import: 'استورد قائمة تشغيل YouTube لإنشاء دورة مجانية تجريبية.',
    access: 'امنح أو أزل صلاحية الوصول اليدوي للدورات المدفوعة.',
    opportunities: 'راجع إعلانات التربصات والمنح والفرص المقدمة.',
    payments: 'تابع المدفوعات المستلمة والعمليات قيد الانتظار.',
    payouts: 'راجع طلبات التحويل البنكي للأساتذة المنشئين.',
    commissions: 'اطلع على تفاصيل عمولات المنصة وحصص المنشئين.',
    reports: 'مؤشرات النشاط والنمو وإيرادات المنصة.',
    team: 'أنشئ حسابات المشرفين وحدد صلاحيات الأقسام لكل مشرف.',
    settings: 'الإعدادات العامة للمراجعة وتشغيل المنصة.',
  },
};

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

/** Demo data for the paid-access grant form (names and titles, not UI strings). */
const ACCESS_DEMO_STUDENTS = ['Yasmine Belkacem', 'Sofiane Kaci', 'Nour Saïdi'];
const ACCESS_DEMO_COURSES = ['ECG pratique', 'Neurologie clinique', 'Urgences pédiatriques'];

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

function routeSection(pathname: string): AdminSection {
  const clean = pathname.replace(/^\/(fr|ar)/, '');
  const slug = clean.split('/')[2];
  if (slug === 'accounts') return 'creators';
  if (slug === 'team') return 'team';
  if (slug && ADMIN_NAV_ITEMS.some(({ id }) => id === slug)) return slug as AdminSection;
  return 'overview';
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
  const navigate = useNavigate();
  const { user, isInitializing } = useAuth();
  const superAdmin = user?.role === 'super_admin';
  const permissions = useMemo(() => user?.permissions ?? [], [user?.permissions]);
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
            ADMIN_NAV_ITEMS.some(({ id }) => id === permission),
          ),
        }))
      : DEMO_ADMINS;
  });

  const [filters, setFilters] = useState<Partial<Record<AdminSection, string>>>({});
  const filter = filters[activeSection] ?? 'all';
  const setFilter = (value: string) =>
    setFilters((current) => ({ ...current, [activeSection]: value }));
  const [universityFilters, setUniversityFilters] = useState<Partial<Record<AdminSection, string>>>({});
  const universityFilter = universityFilters[activeSection] ?? 'all';
  const setUniversityFilter = (value: string) =>
    setUniversityFilters((current) => ({ ...current, [activeSection]: value }));
  const [queries, setQueries] = useState<Partial<Record<AdminSection, string>>>({});
  const query = queries[activeSection] ?? '';
  const setQuery = (value: string) =>
    setQueries((current) => ({ ...current, [activeSection]: value }));
  const [toast, setToast] = useState('');
  const [reasonTarget, setReasonTarget] = useState<{
    kind: 'account' | 'course' | 'opportunity';
    id: string;
    action: string;
  } | null>(null);
  const [reason, setReason] = useState('');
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

  const visibleNav = useMemo(
    () => ADMIN_NAV_ITEMS.filter(({ id }) => permissionGranted(id, permissions, superAdmin)),
    [permissions, superAdmin],
  );
  const heading = t(activeSection);
  const firstAllowedSection = visibleNav[0]?.id;

  const navBadges = useMemo<Partial<Record<AdminSection, number>>>(
    () => ({
      creators: accounts.filter((a) => a.type === 'creator' && a.status === 'pending').length,
      students: accounts.filter((a) => a.type === 'student' && a.status === 'pending').length,
      courses: courses.filter((c) => c.status === 'submitted').length,
      opportunities: opportunities.filter((o) => o.status === 'pending').length,
    }),
    [accounts, courses, opportunities],
  );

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

  const availableUniversities = useMemo(() => {
    const type = activeSection === 'creators' ? 'creator' : 'student';
    return Array.from(
      new Set(accounts.filter((a) => a.type === type).map((a) => a.university)),
    );
  }, [accounts, activeSection]);

  const filteredAccounts = useMemo(
    () =>
      accounts.filter((account) => {
        const typeMatches =
          activeSection === 'creators' ? account.type === 'creator' : account.type === 'student';
        const statusMatches = filter === 'all' || account.status === filter;
        const universityMatches =
          universityFilter === 'all' || account.university === universityFilter;
        const queryMatches = `${account.name} ${account.email} ${account.university} ${account.specialty ?? ''} ${account.year ?? ''}`
          .toLowerCase()
          .includes(query.trim().toLowerCase());
        return typeMatches && statusMatches && universityMatches && queryMatches;
      }),
    [accounts, activeSection, filter, universityFilter, query],
  );

  const filteredCourses = useMemo(
    () =>
      courses.filter((course) => {
        const statusMatches = filter === 'all' || course.status === filter;
        const queryMatches = `${course.title} ${course.creator}`
          .toLowerCase()
          .includes(query.trim().toLowerCase());
        return statusMatches && queryMatches;
      }),
    [courses, filter, query],
  );

  const filteredOpportunities = useMemo(
    () =>
      opportunities.filter((opportunity) => {
        const statusMatches = filter === 'all' || opportunity.status === filter;
        const queryMatches = `${opportunity.title} ${opportunity.organization} ${opportunity.author}`
          .toLowerCase()
          .includes(query.trim().toLowerCase());
        return statusMatches && queryMatches;
      }),
    [opportunities, filter, query],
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
    if (reasonTarget?.kind === 'account') {
      updateAccount(
        reasonTarget.id,
        reasonTarget.action === 'suspend' ? 'suspended' : 'rejected',
        reason.trim(),
      );
    }
    if (reasonTarget?.kind === 'course') updateCourse(reasonTarget.id, 'rejected', reason.trim());
    if (reasonTarget?.kind === 'opportunity') {
      updateOpportunity(reasonTarget.id, 'rejected', reason.trim());
    }
    setReasonTarget(null);
  };

  if (isInitializing) {
    return (
      <div className="min-h-screen grid place-items-center text-ink-muted student-content-panel">
        {t('loading')}
      </div>
    );
  }

  if (!user || (user.role !== 'admin' && !superAdmin)) {
    return <AccessMessage title={t('forbidden')} text={t('forbiddenText')} />;
  }

  const isHeaderless = activeSection === 'overview';
  const hasFilterBar =
    allowed &&
    (activeSection === 'creators' ||
      activeSection === 'students' ||
      activeSection === 'courses' ||
      activeSection === 'opportunities');

  const statusOptions =
    activeSection === 'courses'
      ? (['all', 'draft', 'submitted', 'published', 'rejected'] as const)
      : activeSection === 'opportunities'
        ? (['all', 'pending', 'published', 'rejected'] as const)
        : (['all', 'pending', 'approved', 'rejected', 'suspended'] as const);

  const hasActiveFilters =
    filter !== 'all' || universityFilter !== 'all' || Boolean(query.trim());

  const resetSectionFilters = () => {
    setFilter('all');
    setUniversityFilter('all');
    setQuery('');
  };

  const sectionFilterBar = hasFilterBar ? (
    <FilterBar
      navLabel={t('status')}
      search={
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={
            activeSection === 'courses'
              ? t('searchCourses')
              : activeSection === 'opportunities'
                ? t('searchOpportunities')
                : t('search')
          }
          leftIcon={<MagnifyingGlassIcon className="h-4 w-4" />}
          aria-label={t('search')}
        />
      }
    >
      <FilterDropdown
        label={t('status')}
        align="start"
        activeValue={filter}
        isActive={filter !== 'all'}
        options={statusOptions.map((s) => ({
          value: s,
          label: t(s),
        }))}
        onSelect={setFilter}
      />

      {(activeSection === 'creators' || activeSection === 'students') &&
        availableUniversities.length > 0 && (
          <FilterDropdown
            label={t('university')}
            align="start"
            activeValue={universityFilter}
            isActive={universityFilter !== 'all'}
            options={[
              { value: 'all', label: t('allUniversities') },
              ...availableUniversities.map((u) => ({ value: u, label: u })),
            ]}
            onSelect={setUniversityFilter}
          />
        )}

      <FilterResetButton
        onClick={resetSectionFilters}
        label={t('reset')}
        hasActiveFilters={hasActiveFilters}
      />
    </FilterBar>
  ) : undefined;

  return (
    <>
      <AdminShell
        activeSection={activeSection}
        navItems={visibleNav}
        badges={navBadges}
        sectionTitle={isHeaderless ? undefined : heading}
        sectionSubtitle={isHeaderless ? undefined : SECTION_SUBTITLES[locale][activeSection]}
        filterBar={sectionFilterBar}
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

            {activeSection === 'overview' && (
              <AdminOverviewSection
                adminFirstName={user.firstName || 'Admin'}
                accounts={accounts}
                courses={courses}
                opportunities={opportunities}
                permissions={permissions}
                superAdmin={superAdmin}
                locale={locale}
                t={t}
                onApproveAccount={(id) => updateAccount(id, 'approved')}
              />
            )}

            {(activeSection === 'creators' || activeSection === 'students') && (
              <AccountsSection
                accountType={activeSection === 'students' ? 'student' : 'creator'}
                accounts={filteredAccounts}
                t={t}
                approve={updateAccount}
                reject={(id) => askReason('account', id, 'reject')}
                suspend={(id) => askReason('account', id, 'suspend')}
              />
            )}

            {activeSection === 'courses' && (
              <CoursesSection
                courses={filteredCourses}
                t={t}
                approve={(id) => updateCourse(id, 'published')}
                reject={(id) => askReason('course', id, 'reject')}
                unpublish={(id) => setConfirmAction(() => () => updateCourse(id, 'draft'))}
              />
            )}

            {activeSection === 'import' && (
              <PlaylistSection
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

            {activeSection === 'opportunities' && (
              <OpportunitiesSection
                opportunities={filteredOpportunities}
                t={t}
                approve={(id) => updateOpportunity(id, 'published')}
                reject={(id) => askReason('opportunity', id, 'reject')}
              />
            )}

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

            {activeSection === 'team' && (
              <TeamSection
                admins={admins}
                setAdmins={setAdmins}
                newAdmin={newAdmin}
                setNewAdmin={setNewAdmin}
                t={t}
                toast={setToast}
              />
            )}

            {activeSection === 'settings' && (
              <SettingsSection t={t} locale={locale} onSave={() => setToast(t('settingsDemo'))} />
            )}
          </div>
        )}
      </AdminShell>

      <Dialog open={Boolean(reasonTarget)} onOpenChange={(open) => !open && setReasonTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t('rejectTitle')}</DialogTitle>
            <DialogDescription>{t('requiredReason')}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <Textarea
              label={t('feedback')}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              required
              rows={4}
            />
            <div className="flex justify-end gap-2 pt-2 border-t border-line-subtle">
              <Button variant="outline" onClick={() => setReasonTarget(null)}>
                {t('cancel')}
              </Button>
              <Button variant="danger" disabled={!reason.trim()} onClick={submitReason}>
                {t('confirm')}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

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

function AccountsSection({
  accountType,
  accounts,
  t,
  approve,
  reject,
  suspend,
}: {
  accountType: 'creator' | 'student';
  accounts: QueueAccount[];
  t: (key: string) => string;
  approve: (id: string, status: ReviewStatus) => void;
  reject: (id: string) => void;
  suspend: (id: string) => void;
}) {
  const isCreator = accountType === 'creator';

  return (
    <Card variant="default" padding="none" className="overflow-hidden min-w-0">
      <div className="border-b border-line-subtle px-4 sm:px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-ink-primary truncate">{t('accountQueue')}</h2>
          <p className="text-xs text-ink-muted">
            {accounts.length} · {t('demoData')} · {t('scrollHint')}
          </p>
        </div>
        <Badge variant="info">{accounts.length}</Badge>
      </div>

      {accounts.length === 0 ? (
        <Empty text={t('noAccounts')} />
      ) : (
        <div className="w-full overflow-x-auto touch-pan-x">
          <table className="w-full min-w-[1320px] text-left rtl:text-right border-collapse text-sm">
            <thead>
              <tr className="border-b border-line-subtle bg-surface-secondary/70 text-xs font-semibold text-ink-muted">
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {t('accountName')}
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {t('status')}
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {isCreator ? t('specialty') : t('academicYear')}
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {t('university')}
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {t('faculty')}
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {t('city')}
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {t('email')}
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {t('phone')}
                </th>
                {isCreator && (
                  <>
                    <th scope="col" className="px-4 py-3 whitespace-nowrap">
                      {t('credential')}
                    </th>
                    <th scope="col" className="px-4 py-3 whitespace-nowrap">
                      {t('registrationNumber')}
                    </th>
                  </>
                )}
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {t('documents')}
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {t('motivation')}
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {t('submittedAt')}
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {t('actions')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-subtle">
              {accounts.map((account) => (
                <tr
                  key={account.id}
                  className="align-top hover:bg-surface-secondary/45 origami-transition"
                >
                  <td className="px-4 py-3.5 min-w-[190px]">
                    <p className="font-bold text-ink-primary whitespace-nowrap">{account.name}</p>
                    {account.statusReason && (
                      <p className="mt-1.5 rounded-[var(--radius-xs)] border border-amber-300/60 bg-amber-50/80 px-2 py-1 text-xs text-amber-900">
                        {t('reason')}{t('colon')} {account.statusReason}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    {statusBadge(account.status, t)}
                  </td>
                  <td className="px-4 py-3.5 text-ink-primary whitespace-nowrap">
                    {isCreator ? account.specialty || '—' : account.year || '—'}
                  </td>
                  <td className="px-4 py-3.5 text-ink-primary min-w-[190px]">
                    {account.university || '—'}
                  </td>
                  <td className="px-4 py-3.5 text-ink-secondary min-w-[160px]">
                    {account.faculty || '—'}
                  </td>
                  <td className="px-4 py-3.5 text-ink-secondary whitespace-nowrap">
                    {account.city || '—'}
                  </td>
                  <td className="px-4 py-3.5 font-medium text-brand-azure whitespace-nowrap">
                    {account.email}
                  </td>
                  <td className="px-4 py-3.5 text-ink-secondary font-mono text-xs whitespace-nowrap">
                    {account.phone || '—'}
                  </td>
                  {isCreator && (
                    <>
                      <td className="px-4 py-3.5 text-ink-secondary min-w-[200px]">
                        {account.credential || '—'}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-ink-primary whitespace-nowrap">
                        {account.registrationNumber || '—'}
                      </td>
                    </>
                  )}
                  <td className="px-4 py-3.5 min-w-[240px]">
                    <div className="flex flex-col gap-1.5 text-xs">
                      {account.documents.length === 0 ? (
                        <span className="text-ink-muted">—</span>
                      ) : (
                        account.documents.map((doc) => (
                          <a
                            key={doc}
                            href="#"
                            onClick={(event) => event.preventDefault()}
                            className="inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-[var(--radius-xs)] bg-surface-secondary border border-line-subtle px-2.5 py-1 text-brand-azure hover:border-brand-azure/40 origami-transition"
                          >
                            <FileTextIcon className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">{doc}</span>
                            <span className="text-ink-muted shrink-0">{t('documentDemo')}</span>
                          </a>
                        ))
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-ink-secondary min-w-[220px] max-w-[280px]">
                    {account.motivation || '—'}
                  </td>
                  <td className="px-4 py-3.5 text-xs font-mono tabular-nums text-ink-muted whitespace-nowrap">
                    {account.submitted}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      {account.status !== 'approved' && (
                        <Button
                          size="sm"
                          variant="primary"
                          leftIcon={<CheckIcon className="h-4 w-4" weight="bold" />}
                          onClick={() => approve(account.id, 'approved')}
                        >
                          {t('approve')}
                        </Button>
                      )}
                      {account.status !== 'rejected' && (
                        <Button
                          size="sm"
                          variant="danger"
                          leftIcon={<XIcon className="h-4 w-4" weight="bold" />}
                          onClick={() => reject(account.id)}
                        >
                          {t('reject')}
                        </Button>
                      )}
                      {account.status !== 'suspended' && (
                        <Button
                          size="sm"
                          variant="outline"
                          leftIcon={<ProhibitIcon className="h-4 w-4" />}
                          onClick={() => suspend(account.id)}
                        >
                          {t('suspend')}
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

function CoursesSection({
  courses,
  t,
  approve,
  reject,
  unpublish,
}: {
  courses: DemoCourse[];
  t: (key: string) => string;
  approve: (id: string) => void;
  reject: (id: string) => void;
  unpublish: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState<string | null>(
    courses.find((c) => c.status === 'submitted')?.id ?? null,
  );

  return (
    <Card variant="default" padding="none" className="overflow-hidden min-w-0">
      <div className="border-b border-line-subtle px-4 sm:px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-ink-primary truncate">{t('courseQueue')}</h2>
          <p className="text-xs text-ink-muted">
            {courses.length} · {t('demoData')} · {t('scrollHint')}
          </p>
        </div>
        <Badge variant="info">{courses.length}</Badge>
      </div>

      {courses.length === 0 ? (
        <Empty text={t('noItems')} />
      ) : (
        <div className="w-full overflow-x-auto touch-pan-x">
          <table className="w-full min-w-[980px] text-left rtl:text-right border-collapse text-sm">
            <thead>
              <tr className="border-b border-line-subtle bg-surface-secondary/70 text-xs font-semibold text-ink-muted">
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {t('course')}
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {t('accountName')}
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {t('status')}
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {t('modules')}
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {t('quizzes')}
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {t('contentChecks')}
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {t('actions')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-subtle">
              {courses.map((course) => (
                <React.Fragment key={course.id}>
                  <tr className="align-top hover:bg-surface-secondary/45 origami-transition">
                    <td className="px-4 py-3.5 min-w-[220px]">
                      <p className="font-bold text-ink-primary">{course.title}</p>
                      {course.statusReason && (
                        <p className="mt-1.5 rounded-[var(--radius-xs)] border border-amber-300/60 bg-amber-50/80 px-2 py-1 text-xs text-amber-900">
                          {t('reason')}{t('colon')} {course.statusReason}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-ink-secondary whitespace-nowrap">
                      {course.creator}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {statusBadge(course.status, t)}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-mono tabular-nums text-ink-primary whitespace-nowrap">
                      {course.modules.length}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-mono tabular-nums text-ink-primary whitespace-nowrap">
                      {course.quizCount}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-ink-secondary min-w-[200px]">
                      {course.checks.join(' · ')}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          rightIcon={
                            <CaretDownIcon
                              className={`h-4 w-4 transition-transform ${expanded === course.id ? 'rotate-180' : ''}`}
                              weight="bold"
                            />
                          }
                          onClick={() => setExpanded(expanded === course.id ? null : course.id)}
                        >
                          {t('preview')}
                        </Button>
                        {course.status === 'submitted' && (
                          <>
                            <Button
                              size="sm"
                              variant="primary"
                              leftIcon={<CheckIcon className="h-4 w-4" weight="bold" />}
                              onClick={() => approve(course.id)}
                            >
                              {t('approvePublish')}
                            </Button>
                            <Button
                              size="sm"
                              variant="danger"
                              leftIcon={<XIcon className="h-4 w-4" weight="bold" />}
                              onClick={() => reject(course.id)}
                            >
                              {t('reject')}
                            </Button>
                          </>
                        )}
                        {course.status === 'published' && (
                          <Button
                            size="sm"
                            variant="outline"
                            leftIcon={<EyeSlashIcon className="h-4 w-4" />}
                            onClick={() => unpublish(course.id)}
                          >
                            {t('unpublish')}
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                  {expanded === course.id && (
                    <tr className="bg-surface-canvas/70">
                      <td colSpan={7} className="p-4 sm:p-5">
                        <div className="grid gap-4 sm:gap-5 lg:grid-cols-3">
                          <div>
                            <h4 className="mb-2 text-sm font-bold text-ink-primary">{t('preview')}</h4>
                            {course.modules.map((module) => (
                              <div
                                key={module.title}
                                className="mb-2 rounded-[var(--radius-sm)] border border-line-subtle bg-surface-primary p-3"
                              >
                                <p className="text-sm font-semibold text-ink-primary">{module.title}</p>
                                <ul className="mt-1 list-inside list-disc text-xs text-ink-secondary">
                                  {module.lessons.map((lesson) => (
                                    <li key={lesson}>{lesson}</li>
                                  ))}
                                </ul>
                              </div>
                            ))}
                          </div>
                          <div>
                            <h4 className="mb-2 text-sm font-bold text-ink-primary">{t('quizzes')}</h4>
                            <div className="rounded-[var(--radius-sm)] border border-line-subtle bg-surface-primary p-3">
                              <p className="text-sm font-semibold font-mono text-brand-navy">
                                {course.quizCount} {t('quizIncluded')}
                              </p>
                            </div>
                          </div>
                          <div>
                            <h4 className="mb-2 text-sm font-bold text-ink-primary">{t('contentChecks')}</h4>
                            <ul className="space-y-2">
                              {course.checks.map((check) => (
                                <li
                                  key={check}
                                  className="flex items-center gap-2 text-sm text-ink-primary rounded-[var(--radius-sm)] bg-surface-primary px-3 py-2 border border-line-subtle"
                                >
                                  <CheckCircleIcon className="h-4 w-4 text-emerald-600 shrink-0" />
                                  <span>{check}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

function OpportunitiesSection({
  opportunities,
  t,
  approve,
  reject,
}: {
  opportunities: DemoOpportunity[];
  t: (key: string) => string;
  approve: (id: string) => void;
  reject: (id: string) => void;
}) {
  return (
    <Card variant="default" padding="none" className="overflow-hidden min-w-0">
      <div className="border-b border-line-subtle px-4 sm:px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-ink-primary truncate">{t('opportunityQueue')}</h2>
          <p className="text-xs text-ink-muted">
            {opportunities.length} · {t('demoData')} · {t('scrollHint')}
          </p>
        </div>
        <Badge variant="info">{opportunities.length}</Badge>
      </div>

      {opportunities.length === 0 ? (
        <Empty text={t('noItems')} />
      ) : (
        <div className="w-full overflow-x-auto touch-pan-x">
          <table className="w-full min-w-[820px] text-left rtl:text-right border-collapse text-sm">
            <thead>
              <tr className="border-b border-line-subtle bg-surface-secondary/70 text-xs font-semibold text-ink-muted">
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {t('title')}
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {t('organization')}
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {t('author')}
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
              {opportunities.map((opportunity) => (
                <tr
                  key={opportunity.id}
                  className="align-top hover:bg-surface-secondary/45 origami-transition"
                >
                  <td className="px-4 py-3.5 min-w-[240px]">
                    <p className="font-bold text-ink-primary">{opportunity.title}</p>
                    {opportunity.statusReason && (
                      <p className="mt-1.5 rounded-[var(--radius-xs)] border border-amber-300/60 bg-amber-50/80 px-2 py-1 text-xs text-amber-900">
                        {t('reason')}{t('colon')} {opportunity.statusReason}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-ink-secondary whitespace-nowrap">
                    {opportunity.organization}
                  </td>
                  <td className="px-4 py-3.5 text-ink-secondary whitespace-nowrap">
                    {opportunity.author}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    {statusBadge(opportunity.status, t)}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    {opportunity.status === 'pending' ? (
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="primary"
                          leftIcon={<CheckIcon className="h-4 w-4" weight="bold" />}
                          onClick={() => approve(opportunity.id)}
                        >
                          {t('approve')}
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          leftIcon={<XIcon className="h-4 w-4" weight="bold" />}
                          onClick={() => reject(opportunity.id)}
                        >
                          {t('reject')}
                        </Button>
                      </div>
                    ) : (
                      <span className="text-xs text-ink-muted">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

function PlaylistSection({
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
    <Card variant="default" padding="lg" className="max-w-3xl">
      <div className="mb-4 flex items-center gap-3">
        <UploadSimpleIcon className="h-6 w-6 shrink-0 text-red-600" weight="bold" />
        <div>
          <h2 className="text-lg font-bold text-ink-primary">{t('import')}</h2>
          <p className="text-xs text-ink-muted">{t('demoData')}</p>
        </div>
      </div>
      <Input
        label={t('playlistLink')}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="https://www.youtube.com/playlist?list=..."
        error={error || undefined}
      />
      <Button
        className="mt-4"
        leftIcon={<UploadSimpleIcon className="h-4 w-4" weight="bold" />}
        onClick={create}
      >
        {t('createCourse')}
      </Button>
    </Card>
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

function TeamSection({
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
  const [editingAdmin, setEditingAdmin] = useState<DemoAdmin | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [resetAdmin, setResetAdmin] = useState<DemoAdmin | null>(null);
  const [resetPwd, setResetPwd] = useState('');
  const [suspendTarget, setSuspendTarget] = useState<DemoAdmin | null>(null);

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
        name: newAdmin.name.trim(),
        email: newAdmin.email.trim(),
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

  const saveEditAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAdmin) return;
    if (!editName.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editEmail)) {
      toast(t('adminFormError'));
      return;
    }
    if (
      admins.some(
        (item) =>
          item.id !== editingAdmin.id && item.email.toLowerCase() === editEmail.toLowerCase(),
      )
    ) {
      toast(t('emailTaken'));
      return;
    }
    persist(
      admins.map((item) =>
        item.id === editingAdmin.id
          ? { ...item, name: editName.trim(), email: editEmail.trim() }
          : item,
      ),
    );
    setEditingAdmin(null);
    toast(t('success'));
  };

  const saveResetPwd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetAdmin || resetPwd.length < 8) {
      toast(t('adminFormError'));
      return;
    }
    persist(
      admins.map((item) =>
        item.id === resetAdmin.id ? { ...item, password: resetPwd } : item,
      ),
    );
    setResetAdmin(null);
    setResetPwd('');
    toast(t('success'));
  };

  return (
    <div className="flex flex-col gap-[var(--space-6)]">
      <Card variant="default" padding="md">
        <h2 className="mb-4 text-lg font-bold text-ink-primary">{t('createAdmin')}</h2>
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
            <Button
              type="submit"
              leftIcon={<PlusIcon className="h-4 w-4" weight="bold" />}
            >
              {t('create')}
            </Button>
          </div>
        </form>
        <p className="mt-3 text-xs text-ink-muted">
          {t('demoData')} · {t('adminDemoInfo')}
        </p>
      </Card>

      <Card variant="default" padding="none" className="overflow-hidden">
        <div className="border-b border-line-subtle p-4 sm:p-5 font-bold text-ink-primary">
          {t('adminList')}
        </div>
        <div className="divide-y divide-line-subtle">
          {admins.map((admin) => (
            <div key={admin.id} className="p-4 sm:p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-bold text-ink-primary flex flex-wrap items-center gap-2">
                    <span>{admin.name}</span>
                    {statusBadge(admin.status, t)}
                  </p>
                  <p className="text-sm text-ink-muted break-all">{admin.email}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    leftIcon={<PencilSimpleIcon className="h-4 w-4" />}
                    onClick={() => {
                      setEditingAdmin(admin);
                      setEditName(admin.name);
                      setEditEmail(admin.email);
                    }}
                  >
                    {t('edit')}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    leftIcon={<LockKeyIcon className="h-4 w-4" />}
                    onClick={() => {
                      setResetAdmin(admin);
                      setResetPwd('');
                    }}
                  >
                    {t('resetPassword')}
                  </Button>
                  <Button
                    size="sm"
                    variant={admin.status === 'active' ? 'danger' : 'outline'}
                    leftIcon={
                      admin.status === 'active' ? (
                        <ProhibitIcon className="h-4 w-4" />
                      ) : (
                        <CheckIcon className="h-4 w-4" weight="bold" />
                      )
                    }
                    onClick={() => {
                      if (admin.status === 'active') {
                        setSuspendTarget(admin);
                      } else {
                        setStatus(admin.id, 'active');
                      }
                    }}
                  >
                    {t(admin.status === 'active' ? 'suspend' : 'active')}
                  </Button>
                </div>
              </div>

              <div className="mt-4">
                <p className="mb-2 text-xs font-semibold text-ink-muted">
                  {t('sectionPermissions')}
                </p>
                <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                  {ADMIN_NAV_ITEMS.filter(({ id }) => id !== 'team' && id !== 'settings').map(
                    ({ id }) => {
                      const enabled = admin.permissions.includes(id);
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => togglePermission(admin.id, id)}
                          className={[
                            'flex min-h-10 min-w-0 items-center justify-between gap-2 rounded-[var(--radius-sm)] border px-3 text-left rtl:text-right text-xs font-medium origami-transition cursor-pointer',
                            enabled
                              ? 'border-brand-azure/45 bg-brand-azure/15 text-brand-navy font-semibold'
                              : 'border-line-subtle bg-surface-secondary/60 text-ink-secondary hover:bg-surface-secondary',
                          ].join(' ')}
                        >
                          <span className="truncate">{t(id)}</span>
                          {enabled ? (
                            <EyeIcon className="h-4 w-4 shrink-0 text-brand-azure" aria-label={t('view')} />
                          ) : (
                            <EyeSlashIcon className="h-4 w-4 shrink-0 text-ink-muted" aria-label={t('hide')} />
                          )}
                        </button>
                      );
                    },
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Dialog open={Boolean(editingAdmin)} onOpenChange={(open) => !open && setEditingAdmin(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t('edit')}</DialogTitle>
            <DialogDescription>{editingAdmin?.email}</DialogDescription>
          </DialogHeader>
          <form onSubmit={saveEditAdmin} className="flex flex-col gap-4">
            <Input
              label={t('name')}
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              required
            />
            <Input
              label={t('email')}
              type="email"
              value={editEmail}
              onChange={(e) => setEditEmail(e.target.value)}
              required
            />
            <div className="flex justify-end gap-2 pt-2 border-t border-line-subtle">
              <Button type="button" variant="outline" onClick={() => setEditingAdmin(null)}>
                {t('cancel')}
              </Button>
              <Button type="submit">{t('save')}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(resetAdmin)} onOpenChange={(open) => !open && setResetAdmin(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t('resetPassword')}</DialogTitle>
            <DialogDescription>{resetAdmin?.name}</DialogDescription>
          </DialogHeader>
          <form onSubmit={saveResetPwd} className="flex flex-col gap-4">
            <Input
              label={`${t('password')} (8+)`}
              type="password"
              minLength={8}
              value={resetPwd}
              onChange={(e) => setResetPwd(e.target.value)}
              required
            />
            <div className="flex justify-end gap-2 pt-2 border-t border-line-subtle">
              <Button type="button" variant="outline" onClick={() => setResetAdmin(null)}>
                {t('cancel')}
              </Button>
              <Button type="submit">{t('confirm')}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(suspendTarget)} onOpenChange={(open) => !open && setSuspendTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t('confirmTitle')}</DialogTitle>
            <DialogDescription>
              {suspendTarget?.name} {t('openParen')}
              {suspendTarget?.email}
              {t('closeParen')}
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-2 border-t border-line-subtle">
            <Button variant="outline" onClick={() => setSuspendTarget(null)}>
              {t('cancel')}
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (suspendTarget) setStatus(suspendTarget.id, 'suspended');
                setSuspendTarget(null);
              }}
            >
              {t('suspend')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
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
    <main className="grid min-h-screen place-items-center student-content-panel p-6">
      <Card variant="default" className="max-w-md text-center">
        <ShieldIcon className="mx-auto h-8 w-8 text-brand-azure" />
        <h1 className="mt-3 text-xl font-bold text-ink-primary">{title}</h1>
        <p className="mt-2 text-sm text-ink-secondary">{text}</p>
      </Card>
    </main>
  );
}
