import type {
  AccountStatus,
  Opportunity,
  User,
} from '@/types';

/**
 * Mock Data Store (used when VITE_USE_MOCKS=true)
 * Covers all 6 account statuses: unverified, onboarding_required, pending, approved, refused, suspended.
 */

export const MOCK_USERS_BY_STATUS: Record<AccountStatus, User> = {
  unverified: {
    id: 'usr_unverified_01',
    email: 'amina.benali@etu-med.fr',
    firstName: 'Amina',
    lastName: 'Benali',
    role: 'student',
    status: 'unverified',
    createdAt: '2026-10-12T09:15:00Z',
  },
  onboarding_required: {
    id: 'usr_onboard_02',
    email: 'lucas.moreau@etu-med.fr',
    firstName: 'Lucas',
    lastName: 'Moreau',
    role: 'student',
    status: 'onboarding_required',
    createdAt: '2026-10-15T14:20:00Z',
  },
  pending: {
    id: 'usr_pending_03',
    email: 'claire.dubois@chu-lyon.fr',
    firstName: 'Dr. Claire',
    lastName: 'Dubois',
    role: 'teacher',
    status: 'pending',
    university: 'Université Claude Bernard Lyon 1',
    specialty: 'Cardiologie',
    academicLevel: 'Maître de conférences (MCU-PH)',
    createdAt: '2026-10-18T11:00:00Z',
  },
  approved: {
    id: 'usr_approved_04',
    email: 'youssef.mansouri@medhq.edu',
    firstName: 'Youssef',
    lastName: 'Mansouri',
    role: 'student',
    status: 'approved',
    university: 'Faculté de Médecine Paris Cité',
    specialty: 'Médecine Interne',
    academicLevel: 'DFASM2 (5e année)',
    createdAt: '2026-09-01T08:30:00Z',
  },
  refused: {
    id: 'usr_refused_05',
    email: 'dossier.incomplet@etu-med.fr',
    firstName: 'Nadia',
    lastName: 'Khelifi',
    role: 'student',
    status: 'refused',
    university: 'Université de Montpellier',
    specialty: 'Pédiatrie',
    statusReason:
      'Le justificatif universitaire transmis est expiré ou illisible. Veuillez soumettre votre certificat de scolarité de l’année en cours.',
    createdAt: '2026-10-05T16:45:00Z',
  },
  suspended: {
    id: 'usr_suspended_06',
    email: 'compte.suspendu@medhq.edu',
    firstName: 'Karim',
    lastName: 'Ziani',
    role: 'teacher',
    status: 'suspended',
    university: 'Université de Strasbourg',
    specialty: 'Chirurgie Orthopédique',
    statusReason:
      'Votre accès est temporairement suspendu suite à une vérification administrative de vos accréditations hospitalo-universitaires.',
    createdAt: '2026-08-22T10:10:00Z',
  },
};

export const MOCK_APPROVED_TEACHER: User = {
  id: 'tch_01',
  email: 'teacher@medhq.edu',
  firstName: 'Pr. Claire',
  lastName: 'Dubois',
  role: 'teacher',
  status: 'approved',
  avatarUrl: '/src/assets/images/teacher_portrait_1_1794670962193.jpg',
  university: 'Université Claude Bernard Lyon 1 · Hospices Civils de Lyon',
  specialty: 'Cardiologie',
  academicLevel: 'Professeure des Universités (PU-PH)',
  professionalSerialNumber: 'RPPS-10004829134',
  createdAt: '2026-08-10T08:00:00Z',
};

export const MOCK_OPPORTUNITIES: Opportunity[] = [
  {
    id: 'opp_01',
    title: 'Stage de recherche en Imagerie Cardiovasculaire Non Invasive',
    type: 'recherche',
    organization: 'CHU Pitié-Salpêtrière · Unité INSERM',
    location: 'Paris, France',
    specialty: 'Cardiologie',
    authorName: 'Pr. Hélène Laurent',
    authorRole: 'teacher',
    publishedAt: '10 Nov 2026',
    status: 'open',
    summary:
      'Accueil d’un étudiant en DFASM ou Master 2 pour participer à l’analyse d’IRM cardiaques sur une cohorte prospective de 180 patients.',
    imageUrl: '/src/assets/images/opportunity_clinical_research_1794661805202.jpg',
  },
  {
    id: 'opp_02',
    title: 'Tutorat & Rédaction de Cas Cliniques ECOS — Pôle Neurologie',
    type: 'mentorat',
    organization: 'Faculté de Médecine de Lyon Est',
    location: 'Lyon · Hybride',
    specialty: 'Neurologie',
    authorName: 'Mehdi Benkacem',
    authorRole: 'student',
    publishedAt: '08 Nov 2026',
    status: 'open',
    summary:
      'Rejoignez le groupe étudiant encadré par les chefs de clinique pour préparer 24 stations ECOS commentées destinées aux promotions de 4e et 5e année.',
    imageUrl: '/src/assets/images/special_clinical_qcm_1794661805820.jpg',
  },
];

export const MEDICAL_UNIVERSITIES = [
  'Université Paris Cité — Faculté de Médecine',
  'Sorbonne Université — Faculté de Santé',
  'Université Claude Bernard Lyon 1',
  'Aix-Marseille Université — Faculté des Sciences Médicales',
  'Université de Montpellier — Faculté de Médecine',
  'Université de Strasbourg — Faculté de Médecine',
  'Université de Bordeaux — Collège Sciences de la Santé',
  'Université Mohammed V de Rabat — FMPR',
  'Université Hassan II de Casablanca — FMPC',
  'Université de Tunis El Manar — FMT',
  'Université Catholique de Louvain (UCLouvain)',
  'Université de Genève — Faculté de Médecine',
  'Autre faculté accréditée',
];

export const MEDICAL_MAJORS = [
  'Médecine générale',
  'Pharmacie',
  'Médecine dentaire',
  'Maïeutique (Sage-femme)',
  'Sciences infirmières & paramédicales',
  'Biologie médicale & Recherche',
];

export const MEDICAL_SPECIALTIES = [
  'Médecine Générale',
  'Anatomie & Sciences Fondamentales',
  'Cardiologie & Maladies Vasculaires',
  'Neurologie',
  'Médecine Interne',
  'Pédiatrie',
  'Médecine d’Urgence & Réanimation',
  'Pharmacologie Clinique',
  'Chirurgie Générale & Orthopédique',
  'Gynécologie-Obstétrique',
  'Radiologie & Imagerie Médicale',
  'Pneumologie',
];

export const ACADEMIC_LEVELS_STUDENT = [
  'PASS / LAS (1re année)',
  'DFGSM2 (2e année)',
  'DFGSM3 (3e année)',
  'DFASM1 (4e année)',
  'DFASM2 (5e année)',
  'DFASM3 (6e année)',
  'Interne / Résident',
];

export const ACADEMIC_LEVELS_TEACHER = [
  'Chef de Clinique Assistant (CCA)',
  'Praticien Hospitalier (PH)',
  'Maître de Conférences (MCU-PH)',
  'Professeur des Universités (PU-PH)',
  'Tuteur / Moniteur Universitaire accrédité',
];
