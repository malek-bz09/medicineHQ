import type { AccountDecision, AccountStatus, CredentialType } from '@mhq/contracts';

/** FR/AR strings of the real account list, account detail and paid course grants (spec §6 Admin, §7). */
export const ADMIN_ACCOUNT_STRINGS = {
  fr: {
    listTitle: 'Comptes',
    listSubtitleTeacher: 'Enseignants inscrits sur la plateforme',
    listSubtitleStudent: 'Étudiants inscrits sur la plateforme',
    listSubtitleAll: 'Étudiants et enseignants inscrits sur la plateforme',
    status: 'Statut',
    name: 'Nom',
    email: 'E-mail',
    role: 'Rôle',
    createdAt: 'Inscription',
    submittedAt: 'Soumis le',
    open: 'Ouvrir',
    loading: 'Chargement…',
    retry: 'Réessayer',
    loadError: 'Impossible de charger les comptes.',
    empty: 'Aucun compte pour ce filtre.',
    emptyPending: 'Aucun compte en attente de validation.',
    allRoles: 'Tous les rôles',
    previous: 'Précédent',
    next: 'Suivant',
    page: 'Page',
    of: 'sur',
    total: 'comptes',
    back: 'Retour aux comptes',
    detailError: 'Impossible de charger ce compte.',
    notFound: 'Ce compte est introuvable.',
    info: 'Informations du compte',
    locale: 'Langue',
    professionalNumber: 'Numéro professionnel',
    university: 'Université',
    major: 'Filière',
    specialty: 'Spécialité',
    credentialType: 'Justificatif fourni',
    bio: 'Présentation',
    profile: 'Profil',
    noProfile: 'Profil non complété',
    academicYear: 'Année d’études',
    yearLabel: 'année',
    lastReview: 'Dernière décision',
    none: '—',
    // Grants
    grantsTitle: 'Cours payants',
    grantsSubtitle:
      'Ouvrez un cours payant après un paiement hors ligne. Le compte peut ensuite s’y inscrire.',
    grantsEmpty: 'Aucun cours payant débloqué pour ce compte.',
    grantsError: 'Impossible de charger les cours débloqués.',
    grantedBy: 'Débloqué par',
    grantedOn: 'le',
    deletedAdmin: 'administrateur supprimé',
    note: 'Note',
    addGrant: 'Débloquer un cours',
    searchCourse: 'Rechercher un cours payant',
    selectCourse: 'Cours payant',
    selectPlaceholder: 'Choisir un cours',
    noPaidCourses: 'Aucun cours payant publié ne correspond.',
    coursesError: 'Impossible de charger les cours payants.',
    notePlaceholder: 'Ex. numéro de reçu (facultatif)',
    grant: 'Débloquer',
    granted: 'Cours débloqué.',
    alreadyGranted: 'Ce cours était déjà débloqué.',
    revoke: 'Retirer',
    revokeTitle: 'Retirer l’accès à ce cours ?',
    revokeText:
      'Le compte ne pourra plus suivre ce cours. Son inscription et sa progression sont conservées.',
    cancel: 'Annuler',
    confirm: 'Confirmer',
    revoked: 'Accès retiré.',
    errorInvalidState: 'Ce cours n’est pas payant ou ce compte ne peut pas recevoir d’accès.',
    errorNotFound: 'Compte ou cours introuvable.',
    errorForbidden: 'Vous n’avez pas la permission de gérer les comptes.',
    errorGeneric: 'L’opération a échoué. Réessayez.',
  },
  ar: {
    listTitle: 'الحسابات',
    listSubtitleTeacher: 'الأساتذة المسجلون في المنصة',
    listSubtitleStudent: 'الطلبة المسجلون في المنصة',
    listSubtitleAll: 'الطلبة والأساتذة المسجلون في المنصة',
    status: 'الحالة',
    name: 'الاسم',
    email: 'البريد الإلكتروني',
    role: 'الدور',
    createdAt: 'التسجيل',
    submittedAt: 'تاريخ الإرسال',
    open: 'فتح',
    loading: 'جارٍ التحميل…',
    retry: 'إعادة المحاولة',
    loadError: 'تعذر تحميل الحسابات.',
    empty: 'لا توجد حسابات لهذا التصفية.',
    emptyPending: 'لا توجد حسابات بانتظار المراجعة.',
    allRoles: 'كل الأدوار',
    previous: 'السابق',
    next: 'التالي',
    page: 'الصفحة',
    of: 'من',
    total: 'حسابات',
    back: 'العودة إلى الحسابات',
    detailError: 'تعذر تحميل هذا الحساب.',
    notFound: 'هذا الحساب غير موجود.',
    info: 'معلومات الحساب',
    locale: 'اللغة',
    professionalNumber: 'الرقم المهني',
    university: 'الجامعة',
    major: 'التخصص الدراسي',
    specialty: 'التخصص',
    credentialType: 'الوثيقة المقدمة',
    bio: 'نبذة',
    profile: 'الملف الشخصي',
    noProfile: 'لم يكتمل الملف الشخصي',
    academicYear: 'السنة الدراسية',
    yearLabel: 'السنة',
    lastReview: 'آخر قرار',
    none: '—',
    grantsTitle: 'الدورات المدفوعة',
    grantsSubtitle: 'افتح دورة مدفوعة بعد دفع خارج المنصة. يمكن للحساب بعدها التسجيل فيها.',
    grantsEmpty: 'لا توجد دورات مدفوعة مفتوحة لهذا الحساب.',
    grantsError: 'تعذر تحميل الدورات المفتوحة.',
    grantedBy: 'فتحها',
    grantedOn: 'في',
    deletedAdmin: 'مسؤول محذوف',
    note: 'ملاحظة',
    addGrant: 'فتح دورة',
    searchCourse: 'البحث عن دورة مدفوعة',
    selectCourse: 'دورة مدفوعة',
    selectPlaceholder: 'اختر دورة',
    noPaidCourses: 'لا توجد دورة مدفوعة منشورة مطابقة.',
    coursesError: 'تعذر تحميل الدورات المدفوعة.',
    notePlaceholder: 'مثال: رقم الوصل (اختياري)',
    grant: 'فتح',
    granted: 'تم فتح الدورة.',
    alreadyGranted: 'هذه الدورة مفتوحة مسبقًا.',
    revoke: 'سحب',
    revokeTitle: 'سحب الوصول إلى هذه الدورة؟',
    revokeText: 'لن يتمكن الحساب من متابعة هذه الدورة. يتم الاحتفاظ بتسجيله وتقدمه.',
    cancel: 'إلغاء',
    confirm: 'تأكيد',
    revoked: 'تم سحب الوصول.',
    errorInvalidState: 'هذه الدورة ليست مدفوعة أو لا يمكن منح هذا الحساب وصولًا.',
    errorNotFound: 'الحساب أو الدورة غير موجودة.',
    errorForbidden: 'ليست لديك صلاحية إدارة الحسابات.',
    errorGeneric: 'فشلت العملية. أعد المحاولة.',
  },
} as const;

export type AdminAccountStrings =
  (typeof ADMIN_ACCOUNT_STRINGS)[keyof typeof ADMIN_ACCOUNT_STRINGS];

export const ACCOUNT_STATUS_LABELS: Record<'fr' | 'ar', Record<AccountStatus, string>> = {
  fr: {
    incomplete: 'Incomplet',
    pending: 'En attente',
    validated: 'Validé',
    refused: 'Refusé',
    suspended: 'Suspendu',
  },
  ar: {
    incomplete: 'غير مكتمل',
    pending: 'قيد الانتظار',
    validated: 'مقبول',
    refused: 'مرفوض',
    suspended: 'موقوف',
  },
};

export const ACCOUNT_DECISION_LABELS: Record<'fr' | 'ar', Record<AccountDecision, string>> = {
  fr: { validated: 'Validé', refused: 'Refusé', suspended: 'Suspendu', unsuspended: 'Réactivé' },
  ar: { validated: 'مقبول', refused: 'مرفوض', suspended: 'موقوف', unsuspended: 'أعيد تفعيله' },
};

export const ACCOUNT_ROLE_LABELS: Record<'fr' | 'ar', Record<'student' | 'teacher', string>> = {
  fr: { student: 'Étudiant', teacher: 'Enseignant' },
  ar: { student: 'طالب', teacher: 'أستاذ' },
};

export const CREDENTIAL_TYPE_LABELS: Record<'fr' | 'ar', Record<CredentialType, string>> = {
  fr: { diploma: 'Diplôme', professional_number: 'Numéro professionnel' },
  ar: { diploma: 'شهادة', professional_number: 'رقم مهني' },
};

export function accountStatusVariant(
  status: AccountStatus,
): 'success' | 'warning' | 'danger' | 'neutral' {
  if (status === 'validated') return 'success';
  if (status === 'pending') return 'warning';
  if (status === 'refused' || status === 'suspended') return 'danger';
  return 'neutral';
}

export function formatAdminDate(value: string | null, locale: 'fr' | 'ar'): string {
  if (!value) return '—';
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-DZ' : 'fr-FR', {
    dateStyle: 'medium',
  }).format(new Date(value));
}
