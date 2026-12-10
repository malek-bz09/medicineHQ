import type {
  AccountStatus,
  JoinedTeacher,
  MedicalCategory,
  Opportunity,
  ServicePillar,
  Testimonial,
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

export const MOCK_CATEGORIES: MedicalCategory[] = [
  {
    id: 'cat_anat',
    slug: 'anatomie',
    title: 'Anatomie & Neuroanatomie',
    subtitle: 'Sciences fondamentales',
    description:
      'Planches cliniques annotées, coupes topographiques et QCM ciblés pour maîtriser les bases structurales.',
    courseCount: 42,
    qcmCount: 680,
    imageUrl: '/src/assets/images/category_anatomy_1794668368498.jpg',
  },
  {
    id: 'cat_cardio',
    slug: 'cardiologie',
    title: 'Cardiologie & Vasculaire',
    subtitle: 'Spécialité clinique',
    description:
      'Lecture d’ECG, prise en charge des syndromes coronariens, valvulopathies et cas cliniques progressifs.',
    courseCount: 38,
    qcmCount: 540,
    imageUrl: '/src/assets/images/category_featured_cardiology_1794661802726.jpg',
  },
  {
    id: 'cat_neuro',
    slug: 'neurologie',
    title: 'Neurologie Clinique',
    subtitle: 'Spécialité clinique',
    description:
      'Sémiologie neurologique, urgences neurovasculaires, imagerie cérébrale et raisonnements diagnostiques.',
    courseCount: 29,
    qcmCount: 410,
    imageUrl: '/src/assets/images/category_neurology_1794668368656.jpg',
  },
  {
    id: 'cat_pharma',
    slug: 'pharmacologie',
    title: 'Pharmacologie & Thérapeutique',
    subtitle: 'Sciences pharmaceutiques',
    description:
      'Mécanismes d’action, interactions médicamenteuses, posologies hospitalières et protocoles de prescription.',
    courseCount: 34,
    qcmCount: 510,
    imageUrl: '/src/assets/images/category_pharmacology_1794668367414.jpg',
  },
  {
    id: 'cat_urgences',
    slug: 'urgences-reanimation',
    title: 'Médecine d’Urgence & Réanimation',
    subtitle: 'Soins critiques',
    description:
      'Arbres décisionnels en situation aiguë, gaz du sang, hémodynamique et simulations de garde.',
    courseCount: 25,
    qcmCount: 390,
    imageUrl: '/src/assets/images/category_emergencies_1794668369000.jpg',
  },
  {
    id: 'cat_pediatrie',
    slug: 'pediatrie',
    title: 'Pédiatrie & Néonatologie',
    subtitle: 'Spécialité clinique',
    description:
      'Développement de l’enfant, pathologies infectieuses pédiatriques et conduites à tenir en urgence.',
    courseCount: 31,
    qcmCount: 460,
    imageUrl: '/src/assets/images/category_pediatrics_1794668369178.jpg',
  },
  {
    id: 'cat_pneumo',
    slug: 'pneumologie',
    title: 'Pneumologie & Thorax',
    subtitle: 'Spécialité clinique',
    description:
      'Exploration fonctionnelle respiratoire, insuffisance respiratoire aiguë, asthme et BPCO en pratique clinique.',
    courseCount: 27,
    qcmCount: 380,
    imageUrl: '/src/assets/images/showcase_med_collaboration_1794661804729.jpg',
  },
  {
    id: 'cat_imagerie',
    slug: 'imagerie-medicale',
    title: 'Imagerie & Radiologie',
    subtitle: 'Diagnostic clinique',
    description:
      'Lecture systématique de radiographies thoraciques, scanners et IRM intégrés aux dossiers cliniques.',
    courseCount: 22,
    qcmCount: 340,
    imageUrl: '/src/assets/images/hero_medical_learning_1794661804008.jpg',
  },
];

export const MOCK_SERVICE_PILLARS: ServicePillar[] = [
  {
    id: 'srv_education',
    slug: 'education',
    indexLabel: '01',
    title: 'Éducation',
    subtitle: 'Apprendre et progresser avec méthode',
    description:
      "Nos formations reposent sur deux volets complémentaires : un enseignement théorique structuré et une approche pratique interactive. Les modules sont conçus pour répondre aux besoins des étudiants, en tenant compte de leur année d'études et de leur filière.\n\nAccédez à des cours théoriques, des démonstrations pratiques et des banques de QCM corrigées pour renforcer vos connaissances et développer vos compétences cliniques.",
    imageUrl: '/assets/images/services-medhq-illustration.png',
    imageAlt: 'Illustration de l’application MedHQ sur téléphone et de ses outils médicaux',
    highlights: [
      'Un enseignement théorique structuré',
      'Des enseignements pratiques et des démonstrations cliniques',
      'Des QCM et des annales chronométrées',
      'Des cas cliniques et une préparation aux ECOS',
    ],
    points: [
      {
        title: 'Un enseignement théorique structuré',
        description:
          'Des cours magistraux et des synthèses conformes aux référentiels pédagogiques, élaborés par des enseignants hospitalo-universitaires.',
      },
      {
        title: 'Des enseignements pratiques et des démonstrations cliniques',
        description:
          "Des démonstrations cliniques et des gestes techniques adaptés au niveau d'études et à la spécialité de chaque étudiant.",
      },
      {
        title: 'Des QCM et des annales chronométrées',
        description:
          'Un entraînement ciblé par discipline, accompagné de corrections détaillées et de rappels physiopathologiques pour consolider vos acquis.',
      },
      {
        title: 'Des cas cliniques et une préparation aux ECOS',
        description:
          'Des mises en situation inspirées de la pratique clinique pour évaluer, renforcer et valider vos connaissances théoriques et vos compétences pratiques.',
      },
    ],
  },
  {
    id: 'srv_carriere',
    slug: 'carriere',
    indexLabel: '02',
    title: 'Carrière',
    subtitle: 'Stages, recherche et mentorat clinique',
    description:
      'Préparez votre parcours hospitalier et académique : découvrez des offres de stages cliniques, des projets de recherche encadrés et des programmes de mentorat entre étudiants et enseignants.',
    imageUrl: '/src/assets/images/opportunity_clinical_research_1794661805202.jpg',
    imageAlt: 'Centre hospitalo-universitaire moderne dédié aux stages et à la recherche clinique',
    highlights: [
      'Accès direct aux offres de stages hospitaliers et projets de recherche',
      'Mentorat clinique et préparation aux épreuves pratiques avec des praticiens',
      'Opportunités publiées en temps réel par les facultés et la communauté',
    ],
    points: [
      {
        title: 'Stages hospitaliers & externes',
        description:
          'Consultez les offres de stages cliniques publiées directement par les services et praticiens.',
      },
      {
        title: 'Projets de recherche encadrés',
        description:
          'Participez à des études cliniques, mémoires ou travaux de Master au sein d’équipes universitaires.',
      },
      {
        title: 'Mentorat & tutorat clinique',
        description:
          'Échangez avec des chefs de clinique et internes pour orienter votre choix de spécialité.',
      },
      {
        title: 'Réseau académique authentifié',
        description:
          'Chaque intervenant et chaque annonce sont vérifiés afin de garantir des opportunités fiables.',
      },
    ],
  },
];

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

export const MOCK_TESTIMONIALS: Testimonial[] = [
  {
    id: 'test_01',
    authorName: 'Salma El Amrani',
    roleLabel: 'Externe en DFASM2 (5e année)',
    userType: 'student',
    institution: 'Faculté de Médecine Paris Cité',
    specialty: 'Cardiologie',
    outcomeMetric: '+28 % de réussite aux QCM d’ECG',
    quote:
      'Avant mes stages en cardiologie, je peinais à relier les cours théoriques à l’interprétation rapide d’un tracé. Les séries chronométrées et les corrections commentées sur MedHQ m’ont permis de structurer mes révisions et d’aborder mes gardes avec beaucoup plus d’assurance.',
  },
  {
    id: 'test_02',
    authorName: 'Pr. Thierry Vasseur',
    roleLabel: 'Maître de conférences · MCU-PH',
    userType: 'teacher',
    institution: 'Université Claude Bernard Lyon 1',
    specialty: 'Neurologie Clinique',
    outcomeMetric: '140 étudiants encadrés par semestre',
    quote:
      'Publier nos cas cliniques progressifs au sein d’un espace académique vérifié change la qualité des échanges. Je repère immédiatement les notions qui posent difficulté à la promotion et j’oriente les étudiants motivés vers nos projets de recherche clinique.',
  },
  {
    id: 'test_03',
    authorName: 'Thomas Delacroix',
    roleLabel: 'Interne en Médecine d’Urgence',
    userType: 'student',
    institution: 'CHU de Montpellier',
    specialty: 'Urgences & Réanimation',
    outcomeMetric: 'Stage recherche obtenu via MedHQ',
    quote:
      'J’ai trouvé mon stage d’initiation à la recherche directement via la rubrique Opportunités, tout en utilisant les banques de cas cliniques pour préparer mes stations ECOS. Le fait que chaque intervenant soit authentifié inspire une vraie confiance.',
  },
];

export const MOCK_JOINED_TEACHERS: JoinedTeacher[] = [
  {
    id: 'tch_01',
    fullName: 'Pr. Claire Dubois',
    academicTitle: 'Professeure des Universités · PU-PH',
    specialty: 'Cardiologie & Vasculaire',
    institution: 'Hospices Civils de Lyon',
    avatarUrl: '/src/assets/images/teacher_portrait_1_1794670962193.jpg',
  },
  {
    id: 'tch_02',
    fullName: 'Pr. Jean-Luc Moreau',
    academicTitle: 'Chef de Service · PU-PH',
    specialty: 'Neurologie Clinique',
    institution: 'CHU Pitié-Salpêtrière · Paris',
    avatarUrl: '/src/assets/images/teacher_portrait_2_1794670962736.jpg',
  },
  {
    id: 'tch_03',
    fullName: 'Dr. Amira El Mansouri',
    academicTitle: 'Cheffe de Clinique · CCA',
    specialty: 'Pédiatrie & Sémiologie',
    institution: 'Faculté de Médecine de Rabat',
    avatarUrl: '/src/assets/images/teacher_portrait_3_1794670963193.jpg',
  },
  {
    id: 'tch_04',
    fullName: 'Dr. Luc Moreau',
    academicTitle: 'MCU-PH · Urgences & Réanimation',
    specialty: 'Médecine d’Urgence & Réanimation',
    institution: 'HEGP · Paris',
    avatarUrl: '/src/assets/images/teacher_portrait_4_1794670963521.jpg',
  },
  {
    id: 'tch_05',
    fullName: 'Pr. Isabelle Garnier',
    academicTitle: 'PU-PH · Pédiatrie Générale',
    specialty: 'Pédiatrie & Néonatologie',
    institution: 'Hôpital Necker · Paris',
    avatarUrl: '/src/assets/images/teacher_portrait_5_1794671165278.jpg',
  },
  {
    id: 'tch_06',
    fullName: 'Pr. Tariq Benjelloun',
    academicTitle: 'Professeur · Anatomie & Chirurgie',
    specialty: 'Anatomie & Chirurgie',
    institution: 'FMPC · Casablanca',
    avatarUrl: '/src/assets/images/teacher_portrait_6_1794671165712.jpg',
  },
  {
    id: 'tch_07',
    fullName: 'Dr. Camille Lefèvre',
    academicTitle: 'MCU-PH · Pharmacologie Clinique',
    specialty: 'Pharmacologie & Thérapeutique',
    institution: 'CHU de Bordeaux',
    avatarUrl: '/src/assets/images/teacher_portrait_7_1794671165575.jpg',
  },
  {
    id: 'tch_08',
    fullName: 'Pr. Rachid Aris',
    academicTitle: 'Chef de Service · Pneumologie',
    specialty: 'Pneumologie & Médecine Interne',
    institution: 'CHU de Montpellier',
    avatarUrl: '/src/assets/images/teacher_portrait_8_1794671166714.jpg',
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
