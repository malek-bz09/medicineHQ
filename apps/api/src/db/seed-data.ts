/**
 * Seed reference data. Fields, universities and majors are PLACEHOLDERS until
 * the team provides the real lists (spec §14); slugs stay stable so the real
 * lists can update names in place.
 */

type Named = { slug: string; nameFr: string; nameAr: string };

export const SEED_FIELDS: Named[] = [
  { slug: 'anatomie', nameFr: 'Anatomie', nameAr: 'علم التشريح' },
  { slug: 'physiologie', nameFr: 'Physiologie', nameAr: 'علم وظائف الأعضاء' },
  { slug: 'biochimie', nameFr: 'Biochimie', nameAr: 'الكيمياء الحيوية' },
  { slug: 'semiologie', nameFr: 'Sémiologie', nameAr: 'علم الأعراض' },
  { slug: 'cardiologie', nameFr: 'Cardiologie', nameAr: 'طب القلب' },
  { slug: 'pneumologie', nameFr: 'Pneumologie', nameAr: 'طب الرئة' },
  { slug: 'pediatrie', nameFr: 'Pédiatrie', nameAr: 'طب الأطفال' },
  { slug: 'chirurgie', nameFr: 'Chirurgie', nameAr: 'الجراحة' },
];

export const SEED_UNIVERSITIES: Named[] = [
  { slug: 'alger-1', nameFr: 'Université d’Alger 1', nameAr: 'جامعة الجزائر 1' },
  { slug: 'oran-1', nameFr: 'Université d’Oran 1', nameAr: 'جامعة وهران 1' },
  { slug: 'constantine-3', nameFr: 'Université de Constantine 3', nameAr: 'جامعة قسنطينة 3' },
  { slug: 'annaba', nameFr: 'Université d’Annaba', nameAr: 'جامعة عنابة' },
  { slug: 'tlemcen', nameFr: 'Université de Tlemcen', nameAr: 'جامعة تلمسان' },
];

export const SEED_MAJORS: Named[] = [
  { slug: 'medecine', nameFr: 'Médecine', nameAr: 'الطب' },
  { slug: 'pharmacie', nameFr: 'Pharmacie', nameAr: 'الصيدلة' },
  { slug: 'chirurgie-dentaire', nameFr: 'Chirurgie dentaire', nameAr: 'جراحة الأسنان' },
];

/** Fixed by spec v3 §5 (D-30). */
export const SEED_OPPORTUNITY_LABELS: Named[] = [
  { slug: 'freelance', nameFr: 'Freelance', nameAr: 'عمل حر' },
  { slug: 'internship', nameFr: 'Stage', nameAr: 'تربص' },
  { slug: 'seminar', nameFr: 'Séminaire', nameAr: 'ملتقى' },
  { slug: 'job', nameFr: 'Emploi', nameAr: 'وظيفة' },
  { slug: 'other', nameFr: 'Autre', nameAr: 'أخرى' },
];

/**
 * Labels from spec v2 that v3 dropped (D-30: volunteering and conference now
 * fall under "other"). The seed deletes them only while no opportunity uses them.
 */
export const RETIRED_OPPORTUNITY_LABEL_SLUGS = ['volunteering', 'conference'] as const;

export const SAMPLE_COURSE = {
  slug: 'exemple-introduction-semiologie-cardiaque',
  title: 'Introduction à la sémiologie cardiaque',
  description: 'Cours d’exemple : un article et un QCM de cinq questions.',
  fieldSlug: 'semiologie',
  article: {
    title: 'Les bruits du cœur',
    body: '# Les bruits du cœur\n\nB1 correspond à la fermeture des valves auriculo-ventriculaires, B2 à la fermeture des valves sigmoïdes.',
  },
  qcmTitle: 'QCM — Bruits du cœur',
  questions: [
    {
      text: 'B1 correspond à la fermeture de quelles valves ?',
      kind: 'single' as const,
      explanation: 'B1 marque la fermeture des valves mitrale et tricuspide.',
      options: [
        { text: 'Mitrale et tricuspide', isCorrect: true },
        { text: 'Aortique et pulmonaire', isCorrect: false },
        { text: 'Aortique et mitrale', isCorrect: false },
      ],
    },
    {
      text: 'B2 correspond à la fermeture de quelles valves ?',
      kind: 'single' as const,
      explanation: 'B2 marque la fermeture des valves aortique et pulmonaire.',
      options: [
        { text: 'Mitrale et tricuspide', isCorrect: false },
        { text: 'Aortique et pulmonaire', isCorrect: true },
      ],
    },
    {
      text: 'Quels foyers d’auscultation sont classiques ?',
      kind: 'multiple' as const,
      explanation: 'Les foyers aortique, pulmonaire, tricuspide et mitral.',
      options: [
        { text: 'Aortique', isCorrect: true },
        { text: 'Mitral', isCorrect: true },
        { text: 'Hépatique', isCorrect: false },
        { text: 'Tricuspide', isCorrect: true },
      ],
    },
    {
      text: 'La systole se situe entre :',
      kind: 'single' as const,
      explanation: 'La systole ventriculaire va de B1 à B2.',
      options: [
        { text: 'B1 et B2', isCorrect: true },
        { text: 'B2 et B1', isCorrect: false },
      ],
    },
    {
      text: 'Quels signes orientent vers un souffle organique ?',
      kind: 'multiple' as const,
      explanation:
        'Intensité forte, irradiation et frémissement orientent vers un souffle organique.',
      options: [
        { text: 'Frémissement palpable', isCorrect: true },
        { text: 'Irradiation', isCorrect: true },
        { text: 'Variation avec la position uniquement', isCorrect: false },
      ],
    },
  ],
};

/**
 * Paid practical demo course (spec §7 Paid courses, D-27): Year 3 and above,
 * opened per learner by an admin grant.
 */
export const SAMPLE_PAID_COURSE = {
  slug: 'exemple-lecture-ecg-pratique',
  title: 'Lecture de l’ECG en pratique',
  description: 'Cours pratique payant d’exemple (3e année et plus) : un article.',
  fieldSlug: 'cardiologie',
  academicYear: 3,
  priceDzd: 2500,
  article: {
    title: 'Méthode de lecture d’un ECG',
    body: '# Méthode de lecture d’un ECG\n\nRythme, fréquence, axe, onde P, espace PR, QRS, segment ST, onde T, QT.',
  },
};
