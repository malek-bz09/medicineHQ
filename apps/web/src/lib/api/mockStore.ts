'use client';

import { MOCK_OPPORTUNITIES } from '@/services/mocks/mockData';
import { computeCourseProgress } from './progress';
import type {
  BookPublication,
  Course,
  CourseQuestionAnswer,
  Enrollment,
  LiveSession,
  MonthlyRevenuePoint,
  Opportunity,
  PayoutRecord,
  PracticalTraining,
  ProfessionalTraining,
  Quiz,
  QuizAttemptHistoryEntry,
  QuizAttemptSummary,
  RevenueTransaction,
} from './types';

export const mockDelay = (ms = 20) => new Promise((resolve) => setTimeout(resolve, ms));

const STORAGE_ENROLLMENTS_KEY = 'medhq_student_enrollments_v2';
const STORAGE_QUIZ_ATTEMPTS_KEY = 'medhq_student_quiz_attempts_v1';
const STORAGE_QUIZ_ATTEMPT_HISTORY_KEY = 'medhq_student_quiz_attempt_history_v1';
const STORAGE_OPPORTUNITIES_KEY = 'medhq_student_opportunities_v1';
const STORAGE_COURSE_QNA_KEY = 'medhq_student_course_qna_v1';
const STORAGE_QNA_REPLIES_KEY = 'medhq_creator_qna_replies_v1';
const STORAGE_COURSES_KEY = 'medhq_courses_v1';
const STORAGE_QUIZZES_KEY = 'medhq_quizzes_v1';
const STORAGE_LIVE_SESSIONS_KEY = 'medhq_creator_live_sessions_v1';
const STORAGE_BOOKS_KEY = 'medhq_creator_books_v1';
const STORAGE_PRACTICAL_KEY = 'medhq_creator_practical_trainings_v1';
const STORAGE_PROFESSIONAL_KEY = 'medhq_creator_professional_trainings_v1';
const STORAGE_REVENUE_KEY = 'medhq_creator_revenue_v1';

export const SEED_COURSES: Course[] = [
  {
    id: 'crs_cardio_ecg',
    slug: 'cardiologie-ecg-syndromes-coronariens',
    title: 'Lecture systématique d’ECG & Syndromes coronariens',
    subtitle: 'Maîtrisez l’analyse ECG de garde et la prise en charge aiguë en USIC.',
    description:
      'Un module pratique conçu et publié par l’équipe hospitalo-universitaire de cardiologie pour les externes : de la reconnaissance rapide des sus-décalages du segment ST aux troubles de conduction complexes, avec protocoles d’urgence et fiches de garde téléchargeables.',
    objectives: [
      'Appliquer une grille de lecture ECG rigoureuse en moins de 90 secondes.',
      'Différencier SCA ST+, SCA non ST+ et diagnostics différentiels (péricardite, Brugada).',
      'Prescrire le bilan biologique et la stratégie antithrombotique initiale.',
    ],
    coverUrl: '/src/assets/images/category_featured_cardiology_1794661802726.jpg',
    academicModule: 'Appareil Cardiovasculaire',
    specialty: 'Cardiologie',
    courseType: 'practical',
    academicYear: 'DFASM2 (5e année)',
    uploadedByRole: 'teacher',
    teacherId: 'tch_01',
    teacherName: 'Pr. Claire Dubois',
    teacherTitle: 'Professeure des Universités · PU-PH',
    teacherInstitution: 'Hospices Civils de Lyon',
    teacherAvatarUrl: '/src/assets/images/teacher_portrait_1_1794670962193.jpg',
    isFree: true,
    priceAmount: 0,
    currency: '€',
    durationMinutes: 195,
    modulesCount: 2,
    lessonsCount: 5,
    qcmCount: 35,
    reviewsEnabled: true,
    reviews: [
      {
        id: 'rev_ecg_1',
        studentName: 'Salma Benali',
        studentYear: 'DFASM2 (5e année)',
        rating: 5,
        comment:
          'La méthode en 90 secondes m’a énormément aidée dès ma première garde aux urgences cardiologiques. Les schémas de miroirs sont limpides.',
        createdAt: '08 Nov 2026',
      },
      {
        id: 'rev_ecg_2',
        studentName: 'Lucas Martin',
        studentYear: 'DFASM2 (5e année)',
        rating: 5,
        comment:
          'Supports très synthétiques et cas cliniques directement transposables au lit du patient.',
        createdAt: '02 Nov 2026',
      },
    ],
    supports: [
      {
        id: 'sup_ecg_1',
        title: 'Grille de lecture ECG 12 dérivations (Format poche)',
        format: 'PDF · 2 pages',
        sizeLabel: '620 Ko',
        description: 'Fiche plastifiable pour les gardes aux urgences et en USIC.',
        uploadedBy: 'Pr. Claire Dubois',
      },
      {
        id: 'sup_ecg_2',
        title: 'Algorithme SCA ST+ & Doses antiagrégantes',
        format: 'PDF · 6 pages',
        sizeLabel: '1,4 Mo',
        description: 'Protocole complet validé par le collège de cardiologie.',
        uploadedBy: 'Pr. Claire Dubois',
      },
    ],
    qna: [
      {
        id: 'qna_ecg_1',
        courseId: 'crs_cardio_ecg',
        lessonId: 'les_ecg_2',
        authorName: 'Mehdi Alaoui',
        authorYear: 'DFASM2 (5e année)',
        question:
          'Devant un SCA ST+ inférieur en DII, DIII, aVF, faut-il enregistrer V3R-V4R systématiquement même en l’absence d’hypotension ?',
        askedAt: '09 Nov 2026',
        answer: {
          responderName: 'Pr. Claire Dubois',
          responderRole: 'Enseignante · PU-PH Cardiologie',
          content:
            'Oui, absolument. L’extension au ventricule droit peut être initialement normotensive et décompenser brutalement après administration de dérivés nitrés. L’enregistrement de V3R-V4R et V7-V8-V9 est systématique.',
          answeredAt: '10 Nov 2026',
        },
      },
      {
        id: 'qna_ecg_2',
        courseId: 'crs_cardio_ecg',
        lessonId: 'les_ecg_3',
        authorName: 'Camille Moreau',
        authorYear: 'DFASM2 (5e année)',
        question:
          'Comment distinguer rapidement une repolarisation précoce bénigne d’une péricardite aiguë ?',
        askedAt: '11 Nov 2026',
        answer: {
          responderName: 'Pr. Claire Dubois',
          responderRole: 'Enseignante · PU-PH Cardiologie',
          content:
            'Le contexte clinique (fièvre, douleur positionnelle, frottement), l’existence d’un sous-décalage du segment PQ et le ratio hauteur ST / amplitude onde T en V6 (> 0,25 en faveur d’une péricardite) orientent clairement le diagnostic.',
          answeredAt: '11 Nov 2026',
        },
      },
      {
        id: 'qna_ecg_3',
        courseId: 'crs_cardio_ecg',
        lessonId: 'les_ecg_4',
        authorName: 'Sami Belkacem',
        authorYear: 'DFASM2 (5e année)',
        question:
          'En cas de sus-décalage ST isolé en aVR avec sous-décalage diffus dans >= 6 dérivations, doit-on activer le plateau de coronarographie comme un SCA ST+ ?',
        askedAt: '16 Nov 2026',
      },
    ],
    modules: [
      {
        id: 'mod_ecg_1',
        courseId: 'crs_cardio_ecg',
        order: 1,
        title: 'Module 1 · Méthode de lecture ECG et repolarisation',
        description: 'Axe électrique, rythme, intervalle PR/QT et anomalies du segment ST.',
        durationMinutes: 95,
        lessons: [
          {
            id: 'les_ecg_1',
            moduleId: 'mod_ecg_1',
            courseId: 'crs_cardio_ecg',
            order: 1,
            title: 'Vidéo : Lecture chronométrée d’un tracé ECG 12 dérivations',
            type: 'video',
            durationMinutes: 24,
            summary:
              'Démonstration commentée au chevet du patient pour vérifier fréquence, rythme, axe, PR, QRS et repolarisation sans omission.',
            videoDurationLabel: '24 min · HD',
            videoChapters: [
              { time: '00:00', title: 'Étalonnage 25 mm/s et vérification des électrodes' },
              { time: '06:15', title: 'Calcul rapide de la fréquence et axe de QRS' },
              { time: '14:40', title: 'Pièges classiques de la repolarisation précordiale' },
            ],
            supportIds: ['sup_ecg_1'],
          },
          {
            id: 'les_ecg_2',
            moduleId: 'mod_ecg_1',
            courseId: 'crs_cardio_ecg',
            order: 2,
            title: 'Diaporama : Territoires coronariens et images en miroir',
            type: 'slides',
            durationMinutes: 20,
            summary:
              'Support visuel synthétique reliant chaque dérivation ECG à la vascularisation coronaire correspondante.',
            slides: [
              {
                title: '1. Territoire antéro-septo-apical (IVA)',
                points: [
                  'Dérivations V1 à V4 (et parfois V5–V6 si étendu).',
                  'Rechercher un miroir inférieur en DII, DIII, aVF.',
                  'Complications précoces : insuffisance cardiaque aiguë, BBD.',
                ],
                note: 'Toujours vérifier la cinétique septale à l’ETT après revascularisation.',
              },
              {
                title: '2. Territoire inférieur (CD ou Cx)',
                points: [
                  'Dérivations DII, DIII, aVF.',
                  'Réaliser systématiquement V3R–V4R (extension VD) et V7–V8–V9.',
                  'Attention aux bradycardies sinusales et BAV nodaux.',
                ],
                note: 'Contre-indication stricte des dérivés nitrés en cas d’atteinte du ventricule droit.',
              },
              {
                title: '3. Critères de Sgarbossa sur BBG',
                points: [
                  'Sus-ST concordant ≥ 1 mm dans au moins une dérivation.',
                  'Sous-ST concordant ≥ 1 mm en V1, V2 ou V3.',
                  'Sus-ST discordant ≥ 5 mm (ou ratio ST/S ≤ -0.25).',
                ],
              },
            ],
          },
          {
            id: 'les_ecg_3',
            moduleId: 'mod_ecg_1',
            courseId: 'crs_cardio_ecg',
            order: 3,
            title: 'Article clinique : Diagnostic différentiel d’un sus-décalage ST',
            type: 'article',
            durationMinutes: 18,
            summary:
              'Distinction pratique entre SCA ST+, péricardite aiguë, repolarisation précoce et syndrome de Takotsubo.',
            articleSections: [
              {
                heading: 'Analyser la morphologie du segment ST et la diffusion',
                paragraphs: [
                  'Un sus-décalage convexe vers le haut (onde de Pardee) systématisé à un territoire artériel avec image en miroir oriente d’emblée vers une occlusion coronacienne aiguë.',
                  'À l’inverse, un sus-décalage concave vers le haut, diffus sans miroir et accompagné d’un sous-décalage du segment PQ évoque une péricardite aiguë, surtout chez un sujet jeune fébrile avec douleur thoracique positionnelle.',
                ],
                clinicalPearl:
                  'Ne jamais exclure un SCA sur une troponine initiale normale si la douleur évolue depuis moins de 2 heures.',
              },
              {
                heading: 'Pièges à rechercher systématiquement',
                paragraphs: [
                  'Chez le sujet âgé ou diabétique, la présentation peut être atypique (dyspnée isolée, malaise vagal, douleur épigastrique). L’enregistrement de dérivations postérieures et droites doit devenir un réflexe.',
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'mod_ecg_2',
        courseId: 'crs_cardio_ecg',
        order: 2,
        title: 'Module 2 · Protocoles USIC et cas de garde',
        description: 'Fiches réflexes thérapeutiques et conduite en soins intensifs.',
        durationMinutes: 100,
        lessons: [
          {
            id: 'les_ecg_4',
            moduleId: 'mod_ecg_2',
            courseId: 'crs_cardio_ecg',
            order: 4,
            title: 'Fiche PDF : Algorithme de prise en charge du SCA ST+',
            type: 'file',
            durationMinutes: 15,
            summary:
              'Checklist de poche prête pour les gardes aux urgences : délais angioplastie vs fibrinolyse et posologies.',
            fileMeta: {
              name: 'MedHQ_Algorithme_SCA_ST_Plus_USIC.pdf',
              format: 'PDF · 6 pages',
              sizeLabel: '1,4 Mo',
              previewSummary:
                'Synthèse opérationnelle des délais de revascularisation (< 120 min pour coronarographie), doses de charge antiagrégantes et surveillance rythmique.',
              highlights: [
                'Tableau posologique Aspirine + Inhibiteur P2Y12',
                'Contre-indications absolues de la fibrinolyse',
                'Grille de surveillance post-coronarographie 24h',
              ],
            },
            supportIds: ['sup_ecg_2'],
          },
          {
            id: 'les_ecg_5',
            moduleId: 'mod_ecg_2',
            courseId: 'crs_cardio_ecg',
            order: 5,
            title: 'Vidéo : Cas clinique complet · Choc cardiogénique post-infarctus',
            type: 'video',
            durationMinutes: 22,
            summary:
              'Analyse complète d’un dossier de garde : ECG initial, orientation en salle de coronarographie et surveillance post-revascularisation.',
            videoDurationLabel: '22 min · HD',
            videoChapters: [
              { time: '00:00', title: 'Présentation clinique et signes de bas débit' },
              { time: '09:10', title: 'Décision de revascularisation en urgence' },
              { time: '16:30', title: 'Complications mécaniques à dépister à l’ETT' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'crs_neuro_urgences',
    slug: 'neurologie-urgences-avc-imagerie',
    title: 'Urgences neurovasculaires, AVC & Imagerie cérébrale',
    subtitle: 'Du déficit brutal à la décision de thrombolyse ou thrombectomie.',
    description:
      'Maîtrisez la sémiologie topographique des accidents vasculaires cérébraux, le score NIHSS et la lecture rapide du scanner sans injection et de l’IRM de diffusion.',
    objectives: [
      'Coter un score NIHSS fiable au lit du patient.',
      'Identifier les contre-indications à la thrombolyse intraveineuse.',
      'Reconnaître le mismatch diffusion/FLAIR à l’IRM cérébrale.',
    ],
    coverUrl: '/src/assets/images/category_neurology_1794668368656.jpg',
    academicModule: 'Système Nerveux & Neurologie',
    specialty: 'Neurologie',
    courseType: 'practical',
    academicYear: 'DFASM2 (5e année)',
    uploadedByRole: 'teacher',
    teacherId: 'tch_02',
    teacherName: 'Pr. Jean-Luc Moreau',
    teacherTitle: 'Chef de Service · PU-PH',
    teacherInstitution: 'CHU Pitié-Salpêtrière · Paris',
    teacherAvatarUrl: '/src/assets/images/teacher_portrait_2_1794670962736.jpg',
    isFree: false,
    priceAmount: 49,
    currency: '€',
    durationMinutes: 240,
    modulesCount: 2,
    lessonsCount: 4,
    qcmCount: 40,
    reviewsEnabled: true,
    reviews: [
      {
        id: 'rev_neuro_1',
        studentName: 'Yanis Khelifi',
        studentYear: 'DFASM2 (5e année)',
        rating: 5,
        comment:
          'Excellente mise en situation sur le NIHSS et la lecture de l’IRM en diffusion.',
        createdAt: '06 Nov 2026',
      },
    ],
    supports: [
      {
        id: 'sup_neuro_1',
        title: 'Check-list Thrombolyse IV & Thrombectomie',
        format: 'PDF · 4 pages',
        sizeLabel: '980 Ko',
        description: 'Seuils tensionnels, glycémiques et grille complète du score NIHSS.',
        uploadedBy: 'Pr. Jean-Luc Moreau',
      },
    ],
    qna: [
      {
        id: 'qna_neuro_1',
        courseId: 'crs_neuro_urgences',
        lessonId: 'les_neuro_1',
        authorName: 'Inès Boughanmi',
        authorYear: 'DFASM2 (5e année)',
        question:
          'En cas d’AVC du réveil sans horaire de début précis, quelle séquence IRM permet de poser l’indication de thrombolyse ?',
        askedAt: '05 Nov 2026',
        answer: {
          responderName: 'Pr. Jean-Luc Moreau',
          responderRole: 'Enseignant · PU-PH Neurologie',
          content:
            'On recherche un mismatch DWI/FLAIR : hypersignal franc en séquence de diffusion (DWI) associé à une absence de traduction en séquence FLAIR, ce qui date l’ischémie à moins de 4h30.',
          answeredAt: '06 Nov 2026',
        },
      },
    ],
    modules: [
      {
        id: 'mod_neuro_1',
        courseId: 'crs_neuro_urgences',
        order: 1,
        title: 'Module 1 · Évaluation clinique initiale & NIHSS',
        description: 'Examen neurologique ciblé en filière neurovasculaire.',
        durationMinutes: 120,
        lessons: [
          {
            id: 'les_neuro_1',
            moduleId: 'mod_neuro_1',
            courseId: 'crs_neuro_urgences',
            order: 1,
            title: 'Vidéo : Simulation d’alerte thrombolyse et cotation NIHSS',
            type: 'video',
            durationMinutes: 28,
            summary:
              'Passage en revue étape par étape des 11 items du score NIHSS sur un cas simulé d’hémiplégie gauche.',
            videoDurationLabel: '28 min · HD',
            videoChapters: [
              { time: '00:00', title: 'Heure de début vs dernier moment vu asymptomatique' },
              { time: '09:30', title: 'Cotation champ visuel, oculomotricité et négligence' },
              { time: '20:10', title: 'Critères d’alerte radiologique immédiate' },
            ],
            supportIds: ['sup_neuro_1'],
          },
          {
            id: 'les_neuro_2',
            moduleId: 'mod_neuro_1',
            courseId: 'crs_neuro_urgences',
            order: 2,
            title: 'Article : Topographie des syndromes sylvien et vertébro-basilaire',
            type: 'article',
            durationMinutes: 22,
            summary:
              'Corrélation anatomo-clinique des déficits corticaux, sous-corticaux et des syndromes alternes du tronc cérébral.',
            articleSections: [
              {
                heading: 'AVC sylvien superficiel vs profond',
                paragraphs: [
                  'L’atteinte sylvienne superficielle associe classiquement un déficit brachio-facial controlatéral, une hémianopsie latérale homonyme et, selon l’hémisphère atteint, une aphasie (hémisphère dominant) ou une héminégligence (hémisphère mineur).',
                  'L’atteinte profonde touche la capsule interne et donne une hémiplégie motrice pure proportionnelle sans trouble phasique ni déficit visuel.',
                ],
                clinicalPearl:
                  'Un déficit brutal isolé avec céphalée en coup de tonnerre doit faire éliminer une hémorragie sous-arachnoïdienne avant tout autre geste.',
              },
            ],
          },
        ],
      },
      {
        id: 'mod_neuro_2',
        courseId: 'crs_neuro_urgences',
        order: 2,
        title: 'Module 2 · Imagerie multimodale & décision thérapeutique',
        description: 'Lecture d’IRM de diffusion, FLAIR, T2* et angioscanner.',
        durationMinutes: 120,
        lessons: [
          {
            id: 'les_neuro_3',
            moduleId: 'mod_neuro_2',
            courseId: 'crs_neuro_urgences',
            order: 3,
            title: 'Diaporama : Sémiologie IRM de l’AVC à la phase hyperaiguë',
            type: 'slides',
            durationMinutes: 25,
            summary:
              'Comparaison des séquences DWI, ADC, FLAIR, T2* (SWI) et TOF artériel.',
            slides: [
              {
                title: '1. Séquence Diffusion (DWI) & Cartographie ADC',
                points: [
                  'Hypersignal DWI + chute de l’ADC dès les premières minutes.',
                  'Traduit l’œdème cytotoxique ischémique.',
                ],
              },
              {
                title: '2. Séquence FLAIR (< 4h30 vs > 4h30)',
                points: [
                  'Absence d’hypersignal FLAIR devant un hypersignal DWI = mismatch DWI/FLAIR.',
                  'Permet d’envisager une thrombolyse en cas d’AVC du réveil.',
                ],
              },
            ],
          },
          {
            id: 'les_neuro_4',
            moduleId: 'mod_neuro_2',
            courseId: 'crs_neuro_urgences',
            order: 4,
            title: 'Fiche PDF : Check-list Thrombolyse IV & Thrombectomie',
            type: 'file',
            durationMinutes: 15,
            summary:
              'Tableau complet des seuils tensionnels (< 185/110 mmHg), glycémiques et bilans biologiques requis.',
            fileMeta: {
              name: 'Checklist_Thrombolyse_AVC_MedHQ.pdf',
              format: 'PDF · 4 pages',
              sizeLabel: '980 Ko',
              previewSummary:
                'Protocole validé incluant calcul de dose d’altéplase/ténectéplase et surveillance post-geste.',
              highlights: [
                'Seuils tensionnels pré et post-thrombolyse',
                'Indications de thrombectomie jusqu’à 24h',
              ],
            },
          },
        ],
      },
    ],
  },
  {
    id: 'crs_anat_cranienne',
    slug: 'anatomie-neuroanatomie-tronc-cerebral',
    title: 'Neuroanatomie topographique & Nerfs crâniens',
    subtitle: 'Bases structurales indispensables du tronc cérébral et des voies longues.',
    description:
      'Cours théorique fondamental structuré par coupes axiales du bulbe, du pont et du mésencéphale, reliant noyaux des nerfs crâniens et faisceaux ascendants/descendants.',
    objectives: [
      'Localiser les noyaux des 12 paires crâniennes sur coupes axiales.',
      'Comprendre les syndromes alternes par vascularisation du tronc cérébral.',
      'Maîtriser les voies pyramidales et lemniscales.',
    ],
    coverUrl: '/src/assets/images/category_anatomy_1794668368498.jpg',
    academicModule: 'Anatomie & Organogenèse',
    specialty: 'Anatomie',
    courseType: 'theoretical',
    academicYear: 'DFGSM2 (2e année)',
    uploadedByRole: 'teacher',
    teacherId: 'tch_06',
    teacherName: 'Pr. Tariq Benjelloun',
    teacherTitle: 'Professeur · Anatomie & Chirurgie',
    teacherInstitution: 'FMPC · Casablanca',
    teacherAvatarUrl: '/src/assets/images/teacher_portrait_6_1794671165712.jpg',
    isFree: true,
    priceAmount: 0,
    currency: '€',
    durationMinutes: 165,
    modulesCount: 2,
    lessonsCount: 3,
    qcmCount: 45,
    reviewsEnabled: false,
    reviews: [],
    supports: [
      {
        id: 'sup_anat_1',
        title: 'Planches axiales du tronc cérébral (Schémas muets + corrigés)',
        format: 'PDF · 8 pages',
        sizeLabel: '2,1 Mo',
        description: 'Supports de révision d’anatomie topographique préparés pour les TD.',
        uploadedBy: 'Pr. Tariq Benjelloun',
      },
    ],
    qna: [
      {
        id: 'qna_anat_1',
        courseId: 'crs_anat_cranienne',
        lessonId: 'les_anat_1',
        authorName: 'Youssef Mansouri',
        authorYear: 'DFASM2 (5e année)',
        question:
          'Le noyau du nerf trochléaire (IV) décusse-t-il avant ou après sa sortie du tronc cérébral ?',
        askedAt: '01 Nov 2026',
        answer: {
          responderName: 'Pr. Tariq Benjelloun',
          responderRole: 'Enseignant · Anatomie',
          content:
            'Les fibres du nerf IV décussent à l’intérieur du tronc cérébral juste avant d’émerger à la face dorsale du mésencéphale sous les colliculi inférieurs.',
          answeredAt: '02 Nov 2026',
        },
      },
    ],
    modules: [
      {
        id: 'mod_anat_1',
        courseId: 'crs_anat_cranienne',
        order: 1,
        title: 'Module 1 · Organisation générale du tronc cérébral',
        description: 'Mésencéphale, pont et moelle allongée.',
        durationMinutes: 90,
        lessons: [
          {
            id: 'les_anat_1',
            moduleId: 'mod_anat_1',
            courseId: 'crs_anat_cranienne',
            order: 1,
            title: 'Article : Règle des 4 pour mémoriser les noyaux du tronc cérébral',
            type: 'article',
            durationMinutes: 20,
            summary:
              'Méthode mnémotechnique structurée distinguant structures médianes (M) et latérales (S).',
            articleSections: [
              {
                heading: 'Les 4 structures médianes (règle des M)',
                paragraphs: [
                  'De dedans en dehors près de la ligne médiane : voie Motrice (cortico-spinale), Lemniscus Médian (sensibilité proprioceptive), Faisceau Longitudinal Médian (oculomotricité) et noyaux Moteurs purs (III, IV, VI, XII).',
                ],
                clinicalPearl:
                  'Tous les nerfs crâniens dont le numéro divise 12 (3, 4, 6, 12) ont un noyau médian (sauf XI qui est spinal).',
              },
            ],
            supportIds: ['sup_anat_1'],
          },
          {
            id: 'les_anat_2',
            moduleId: 'mod_anat_1',
            courseId: 'crs_anat_cranienne',
            order: 2,
            title: 'Diaporama : Coupes annotées des étages bulbaire, pontique et pédonculaire',
            type: 'slides',
            durationMinutes: 25,
            summary: 'Planches anatomiques comparatives avec repères IRM.',
            slides: [
              {
                title: '1. Étage mésencéphalique (Colliculus supérieur)',
                points: [
                  'Pied du pédoncule cérébral : voie pyramidale.',
                  'Substance noire (locus niger) et noyau rouge.',
                  'Noyau du nerf oculomoteur (III) en avant de l’aqueduc de Sylvius.',
                ],
              },
              {
                title: '2. Étage bulbaire latéral (Syndrome de Wallenberg)',
                points: [
                  'Atteinte de l’artère cérébelleuse postéro-inférieure (PICA).',
                  'Noyau ambigu (IX–X) : dysphagie, dysphonie.',
                  'Faisceau spino-thalamique : thermo-algésie croisée.',
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'mod_anat_2',
        courseId: 'crs_anat_cranienne',
        order: 2,
        title: 'Module 2 · Atlas interne & fiches de synthèse',
        description: 'Récapitulatif des orifices de la base du crâne et trajets.',
        durationMinutes: 75,
        lessons: [
          {
            id: 'les_anat_3',
            moduleId: 'mod_anat_2',
            courseId: 'crs_anat_cranienne',
            order: 3,
            title: 'Fiche PDF : Tableau complet des 12 paires crâniennes & foramens',
            type: 'file',
            durationMinutes: 15,
            summary:
              'Synthèse téléchargeable réalisée par le département d’anatomie : origine apparente, orifice crânien et examen clinique.',
            fileMeta: {
              name: 'Tableau_12_Nerfs_Craniens_MedHQ.pdf',
              format: 'PDF · 5 pages',
              sizeLabel: '1,2 Mo',
              previewSummary:
                'Tableau synoptique associant chaque nerf crânien à ses contingents moteurs, sensitifs, sensoriels et parasympathiques.',
              highlights: [
                'Orifices de sortie de la base du crâne',
                'Manœuvres d’examen clinique au lit du malade',
              ],
            },
          },
        ],
      },
    ],
  },
  {
    id: 'crs_pharma_prescription',
    slug: 'pharmacologie-clinique-prescription-securisee',
    title: 'Pharmacologie clinique & Prescription hospitalière sécurisée',
    subtitle: 'Antibiothérapie, anticoagulants, insuffisance rénale et iatrogénie.',
    description:
      'Cours théorique approfondi couvrant l’adaptation posologique selon le DFG, les interactions du cytochrome P450 et la conciliation médicamenteuse chez le sujet âgé.',
    objectives: [
      'Adapter les posologies d’antibiotiques et d’AOD à la fonction rénale.',
      'Prévenir les interactions majeures des AVK, macrolides et antifongiques azolés.',
      'Rédiger une ordonnance hospitalière sans erreur iatrogène.',
    ],
    coverUrl: '/src/assets/images/category_pharmacology_1794668367414.jpg',
    academicModule: 'Pharmacologie & Thérapeutique',
    specialty: 'Pharmacologie',
    courseType: 'theoretical',
    academicYear: 'DFASM2 (5e année)',
    uploadedByRole: 'admin',
    teacherId: 'tch_07',
    teacherName: 'Dr. Camille Lefèvre',
    teacherTitle: 'MCU-PH · Pharmacologie Clinique',
    teacherInstitution: 'CHU de Bordeaux',
    teacherAvatarUrl: '/src/assets/images/teacher_portrait_7_1794671165575.jpg',
    isFree: false,
    priceAmount: 35,
    currency: '€',
    durationMinutes: 150,
    modulesCount: 1,
    lessonsCount: 3,
    qcmCount: 30,
    reviewsEnabled: false,
    reviews: [],
    supports: [
      {
        id: 'sup_pharma_1',
        title: 'Mémo des inducteurs et inhibiteurs CYP450',
        format: 'PDF · 3 pages',
        sizeLabel: '740 Ko',
        description: 'Répertoire rapide des interactions médicamenteuses majeures.',
        uploadedBy: 'Administration pédagogique MedHQ',
      },
    ],
    qna: [],
    modules: [
      {
        id: 'mod_pharma_1',
        courseId: 'crs_pharma_prescription',
        order: 1,
        title: 'Module 1 · Anticoagulants oraux & adaptation rénale',
        description: 'Comparaison pharmacocinétique AVK vs AOD et gestion des hémorragies.',
        durationMinutes: 150,
        lessons: [
          {
            id: 'les_pharma_1',
            moduleId: 'mod_pharma_1',
            courseId: 'crs_pharma_prescription',
            order: 1,
            title: 'Vidéo : Gestion des surdosages en AVK et antidote des AOD',
            type: 'video',
            durationMinutes: 22,
            summary:
              'Arbre décisionnel en urgence devant une hémorragie grave sous warfarine, apixaban ou dabigatran.',
            videoDurationLabel: '22 min · HD',
            videoChapters: [
              { time: '00:00', title: 'Critères cliniques d’hémorragie grave' },
              { time: '08:45', title: 'Vitamine K + PPSB vs Idarucizumab / Andexanet' },
            ],
            supportIds: ['sup_pharma_1'],
          },
          {
            id: 'les_pharma_2',
            moduleId: 'mod_pharma_1',
            courseId: 'crs_pharma_prescription',
            order: 2,
            title: 'Article : Règles d’adaptation au DFG (Cockcroft vs CKD-EPI)',
            type: 'article',
            durationMinutes: 16,
            summary:
              'Quand privilégier Cockcroft-Gault pour le dosage des médicaments à marge thérapeutique étroite.',
            articleSections: [
              {
                heading: 'Pourquoi la pharmacologie garde Cockcroft-Gault',
                paragraphs: [
                  'La majorité des RCP des anticoagulants oraux directs (dabigatran, rivaroxaban) ont été validés avec la clairance de la créatinine estimée selon Cockcroft-Gault (en mL/min, non indexée à la surface corporelle).',
                ],
                clinicalPearl:
                  'Le dabigatran est contre-indiqué lorsque la clairance selon Cockcroft-Gault est inférieure à 30 mL/min.',
              },
            ],
          },
          {
            id: 'les_pharma_3',
            moduleId: 'mod_pharma_1',
            courseId: 'crs_pharma_prescription',
            order: 3,
            title: 'Fiche PDF : Tableau des inducteurs et inhibiteurs enzymatiques',
            type: 'file',
            durationMinutes: 12,
            summary: 'Mémo synthétique CYP3A4, CYP2C9 et glycoprotéine P.',
            fileMeta: {
              name: 'Memo_Interactions_CYP450_MedHQ.pdf',
              format: 'PDF · 3 pages',
              sizeLabel: '740 Ko',
              previewSummary: 'Liste classée des molécules critiques rencontrées en médecine interne.',
              highlights: [
                'Rifampicine, carbamazépine, millepertuis (inducteurs)',
                'Clarithromycine, voriconazole, ritonavir (inhibiteurs)',
              ],
            },
          },
        ],
      },
    ],
  },
  {
    id: 'crs_urgences_rea',
    slug: 'reanimation-gaz-du-sang-choc',
    title: 'Gaz du sang, états de choc & détresses vitales',
    subtitle: 'Raisonnement acido-basique rapide et remplissage vasculaire guidé.',
    description:
      'Entraînement intensif aux épreuves pratiques de garde : interprétation systématique des gaz du sang, calcul du trou anionique et conduite à tenir devant un choc septique ou anaphylactique.',
    objectives: [
      'Interpréter un gaz du sang avec calcul du trou anionique plasmatique.',
      'Différencier choc hypovolémique, cardiogénique, septique et obstructif.',
      'Démarrer le remplissage vasculaire et les catécholamines sans délai.',
    ],
    coverUrl: '/src/assets/images/category_emergencies_1794668369000.jpg',
    academicModule: 'Urgences & Réanimation',
    specialty: 'Urgences & Réanimation',
    courseType: 'practical',
    academicYear: 'DFASM3 (6e année)',
    uploadedByRole: 'teacher',
    teacherId: 'tch_04',
    teacherName: 'Dr. Luc Moreau',
    teacherTitle: 'MCU-PH · Urgences & Réanimation',
    teacherInstitution: 'HEGP · Paris',
    teacherAvatarUrl: '/src/assets/images/teacher_portrait_4_1794670963521.jpg',
    isFree: false,
    priceAmount: 55,
    currency: '€',
    durationMinutes: 210,
    modulesCount: 1,
    lessonsCount: 2,
    qcmCount: 38,
    reviewsEnabled: true,
    reviews: [
      {
        id: 'rev_rea_1',
        studentName: 'Omar Benhaddou',
        studentYear: 'DFASM3 (6e année)',
        rating: 5,
        comment: 'Indispensable avant de prendre des gardes en réanimation ou au SAU.',
        createdAt: '03 Nov 2026',
      },
    ],
    supports: [
      {
        id: 'sup_rea_1',
        title: 'Formulaire acido-basique & trou anionique',
        format: 'PDF · 2 pages',
        sizeLabel: '540 Ko',
        description: 'Formule de Winter, trou anionique corrigé à l’albumine et gazométrie.',
        uploadedBy: 'Dr. Luc Moreau',
      },
    ],
    qna: [],
    modules: [
      {
        id: 'mod_rea_1',
        courseId: 'crs_urgences_rea',
        order: 1,
        title: 'Module 1 · Interprétation des gaz du sang & lactatémie',
        description: 'Méthode en 4 étapes et cas cliniques de décompensation.',
        durationMinutes: 210,
        lessons: [
          {
            id: 'les_rea_1',
            moduleId: 'mod_rea_1',
            courseId: 'crs_urgences_rea',
            order: 1,
            title: 'Vidéo : Démarche diagnostique devant une acidose métabolique',
            type: 'video',
            durationMinutes: 26,
            summary: 'Calcul de la compensation respiratoire attendue (formule de Winter) et trou anionique.',
            videoDurationLabel: '26 min · HD',
            videoChapters: [
              { time: '00:00', title: 'Lecture pH, PaCO2, HCO3-' },
              { time: '11:20', title: 'Trou anionique élevé vs normal (hyperchlorémique)' },
            ],
            supportIds: ['sup_rea_1'],
          },
          {
            id: 'les_rea_2',
            moduleId: 'mod_rea_1',
            courseId: 'crs_urgences_rea',
            order: 2,
            title: 'Diaporama : Premiers gestes devant un choc septique (Hour-1 Bundle)',
            type: 'slides',
            durationMinutes: 20,
            summary: 'Lactates, hémocultures, antibiothérapie probabiliste et noradrénaline.',
            slides: [
              {
                title: 'Objectifs de la première heure',
                points: [
                  'Mesurer le lactate artériel initial.',
                  'Prélever 2 paires d’hémocultures avant antibiothérapie (sans retarder > 45 min).',
                  'Cristalloïdes 30 mL/kg en cas d’hypotension ou lactate ≥ 4 mmol/L.',
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'crs_pediatrie_semio',
    slug: 'pediatrie-fievre-nourrisson-ecos',
    title: 'Fièvre du nourrisson, déshydratation & stations ECOS pédiatriques',
    subtitle: 'Savoir repérer les signes de gravité chez le nouveau-né et l’enfant.',
    description:
      'Module pratique orienté ECOS et externes de pédiatrie : évaluation du triangle pédiatrique, conduite devant une fièvre < 3 mois, bronchiolite aiguë et réhydratation orale.',
    objectives: [
      'Appliquer le triangle d’évaluation pédiatrique en 30 secondes.',
      'Identifier les critères d’hospitalisation immédiate du nourrisson fébrile.',
      'Prescrire un soluté de réhydratation orale (SRO) et expliquer aux parents.',
    ],
    coverUrl: '/src/assets/images/category_pediatrics_1794668369178.jpg',
    academicModule: 'Pédiatrie & Développement',
    specialty: 'Pédiatrie',
    courseType: 'practical',
    academicYear: 'DFASM1 (4e année)',
    uploadedByRole: 'teacher',
    teacherId: 'tch_03',
    teacherName: 'Dr. Amira El Mansouri',
    teacherTitle: 'Cheffe de Clinique · CCA',
    teacherInstitution: 'Faculté de Médecine de Rabat',
    teacherAvatarUrl: '/src/assets/images/teacher_portrait_3_1794670963193.jpg',
    isFree: true,
    priceAmount: 0,
    currency: '€',
    durationMinutes: 135,
    modulesCount: 1,
    lessonsCount: 2,
    qcmCount: 28,
    reviewsEnabled: false,
    reviews: [],
    supports: [
      {
        id: 'sup_ped_1',
        title: 'Grille ECOS · Fièvre du nourrisson & Réhydratation orale',
        format: 'PDF · 3 pages',
        sizeLabel: '810 Ko',
        description: 'Fiche pratique pédiatrique validée par l’équipe enseignante.',
        uploadedBy: 'Dr. Amira El Mansouri',
      },
    ],
    qna: [],
    modules: [
      {
        id: 'mod_ped_1',
        courseId: 'crs_pediatrie_semio',
        order: 1,
        title: 'Module 1 · Évaluation rapide et urgences du nourrisson',
        description: 'Sémiologie d’alerte et communication avec les parents.',
        durationMinutes: 135,
        lessons: [
          {
            id: 'les_ped_1',
            moduleId: 'mod_ped_1',
            courseId: 'crs_pediatrie_semio',
            order: 1,
            title: 'Article : Conduite à tenir devant une fièvre chez le nourrisson < 3 mois',
            type: 'article',
            durationMinutes: 18,
            summary: 'Bilan infectieux complet systématique avant 6 semaines et critères de gravité.',
            articleSections: [
              {
                heading: 'Règle d’or avant 1 mois (et jusqu’à 3 mois)',
                paragraphs: [
                  'Tout nouveau-né de moins de 28 jours présentant une température ≥ 38 °C doit être hospitalisé pour bilan infectieux complet (hémocultures, ECBU, ponction lombaire) et antibiothérapie intraveineuse probabiliste.',
                ],
                clinicalPearl:
                  'Un teint gris, des marbrures ou un temps de recoloration cutanée > 3 s imposent un remplissage immédiat.',
              },
            ],
            supportIds: ['sup_ped_1'],
          },
          {
            id: 'les_ped_2',
            moduleId: 'mod_ped_1',
            courseId: 'crs_pediatrie_semio',
            order: 2,
            title: 'Diaporama : Critères de gravité de la bronchiolite aiguë',
            type: 'slides',
            durationMinutes: 14,
            summary: 'Signes respiratoires, saturation cible, nutrition et consignes de surveillance.',
            slides: [
              {
                title: 'Critères d’hospitalisation immédiate',
                points: [
                  'Âge < 2 mois ou prématurité (< 36 SA).',
                  'Saturation SpO2 < 92 % en air ambiant ou apnées.',
                  'Prise alimentaire < 50 % des rations habituelles sur 3 repas.',
                ],
              },
            ],
          },
        ],
      },
    ],
  },
];

export const SEED_QUIZZES: Quiz[] = [
  {
    id: 'quiz_cardio_ecg',
    title: 'ECG de garde & Syndromes coronariens aigus',
    specialty: 'Cardiologie',
    academicYear: 'DFASM2 (5e année)',
    courseId: 'crs_cardio_ecg',
    description:
      'Évaluez votre rapidité diagnostique devant des tracés d’urgence, les territoires coronariens et les décisions thérapeutiques initiales.',
    difficulty: 'Clinique avancé',
    estimatedMinutes: 12,
    questionsCount: 4,
    questions: [
      {
        id: 'q_ecg_1',
        quizId: 'quiz_cardio_ecg',
        order: 1,
        clinicalContext:
          'Un homme de 58 ans, tabagique actif, consulte aux urgences pour une douleur thoracique constrictive irradiant dans la mâchoire depuis 50 minutes. L’ECG montre un sus-décalage du segment ST à 4 mm en DII, DIII et aVF avec sous-décalage en DI et aVL.',
        stem: 'Quel geste complémentaire ECG devez-vous réaliser immédiatement avant toute prescription de dérivés nitrés ?',
        options: [
          { id: 'a', text: 'Enregistrer les dérivations droites (V3R, V4R) et postérieures (V7, V8, V9)' },
          { id: 'b', text: 'Attendre le dosage de troponine ultrasensible à H+1' },
          { id: 'c', text: 'Réaliser un test d’effort sous-maximal sur tapis' },
          { id: 'd', text: 'Administrer un bêtabloquant intraveineux en bolus d’emblée' },
        ],
        correctOptionId: 'a',
        explanation:
          'Devant un SCA ST+ inférieur (DII, DIII, aVF), il faut systématiquement rechercher une extension au ventricule droit (V3R, V4R) et postérieure (V7–V9). L’atteinte du ventricule droit contre-indique formellement les dérivés nitrés en raison du risque de collapsus sévère.',
      },
      {
        id: 'q_ecg_2',
        quizId: 'quiz_cardio_ecg',
        order: 2,
        clinicalContext:
          'Une patiente de 64 ans présente une douleur rétro-sternale typique avec sus-décalage ST en V1–V4. Le centre hospitalier le plus proche disposant d’une salle de coronarographie est situé à 40 minutes.',
        stem: 'Quelle est la stratégie de revascularisation recommandée ?',
        options: [
          { id: 'a', text: 'Fibrinolyse immédiate sans transfert' },
          { id: 'b', text: 'Transfert médicalisé immédiat (SMUR) pour angioplastie primaire' },
          { id: 'c', text: 'Surveillance simple en USC pendant 24h sous héparine seule' },
          { id: 'd', text: 'Coronarographie programmée à 72h si la douleur persiste' },
        ],
        correctOptionId: 'b',
        explanation:
          'Lorsque le délai entre le diagnostic ECG et le passage du guide en salle de coronarographie est estimé inférieur à 120 minutes, l’angioplastie coronaire primaire est la stratégie de référence, associée à la bithérapie antiplaquettaire et l’anticoagulation.',
      },
      {
        id: 'q_ecg_3',
        quizId: 'quiz_cardio_ecg',
        order: 3,
        stem: 'Sur un ECG standard calibré à 25 mm/s, une distance R-R régulière de 4 grands carreaux correspond à une fréquence cardiaque de :',
        options: [
          { id: 'a', text: '60 bpm' },
          { id: 'b', text: '75 bpm' },
          { id: 'c', text: '100 bpm' },
          { id: 'd', text: '150 bpm' },
        ],
        correctOptionId: 'b',
        explanation:
          'À la vitesse standard de 25 mm/s, chaque grand carreau (5 mm) dure 0,20 seconde. La fréquence cardiaque vaut 300 divisé par le nombre de grands carreaux : 300 / 4 = 75 battements par minute.',
      },
      {
        id: 'q_ecg_4',
        quizId: 'quiz_cardio_ecg',
        order: 4,
        stem: 'Quel signe ECG est évocateur d’une péricardite aiguë plutôt que d’un SCA ST+ ?',
        options: [
          { id: 'a', text: 'Sus-décalage convexe vers le haut limité à V1–V3 avec miroir inférieur' },
          { id: 'b', text: 'Sous-décalage du segment PQ associé à un sus-décalage concave diffus sans miroir' },
          { id: 'c', text: 'Onde Q de nécrose profonde en DII, DIII, aVF' },
          { id: 'd', text: 'Allongement isolé de l’intervalle QT corrigé > 500 ms' },
        ],
        correctOptionId: 'b',
        explanation:
          'La péricardite aiguë associe typiquement un sus-décalage du segment ST concave vers le haut, diffus (non systématisé à un territoire coronaire), sans image en miroir, et souvent accompagné d’un sous-décalage du segment PQ.',
      },
    ],
  },
  {
    id: 'quiz_neuro_avc',
    title: 'Urgences neurovasculaires, NIHSS & Imagerie cérébrale',
    specialty: 'Neurologie',
    academicYear: 'DFASM2 (5e année)',
    courseId: 'crs_neuro_urgences',
    description:
      'Cas cliniques progressifs sur la prise en charge aiguë de l’AVC ischémique, la lecture d’IRM et les seuils tensionnels.',
    difficulty: 'Clinique avancé',
    estimatedMinutes: 10,
    questionsCount: 3,
    questions: [
      {
        id: 'q_neuro_1',
        quizId: 'quiz_neuro_avc',
        order: 1,
        clinicalContext:
          'Un patient de 71 ans est amené par les pompiers pour une hémiplégie droite brutale avec aphasie survenue il y a 2 heures. Sa pression artérielle est de 172/94 mmHg et sa glycémie capillaire est à 1,15 g/L. L’IRM confirme un infarctus sylvien gauche sans saignement ni occlusion proximale visible.',
        stem: 'Quelle attitude adoptez-vous concernant la pression artérielle avant la thrombolyse intraveineuse ?',
        options: [
          { id: 'a', text: 'Faire baisser la PA systolique en dessous de 120 mmHg par nicardipine IV' },
          { id: 'b', text: 'Respecter cette pression artérielle (< 185/110 mmHg) et débuter la thrombolyse' },
          { id: 'c', text: 'Contre-indiquer la thrombolyse en raison de l’HTA modérée' },
          { id: 'd', text: 'Administrer un diurétique de l’anse avant tout examen' },
        ],
        correctOptionId: 'b',
        explanation:
          'Avant thrombolyse intraveineuse, la pression artérielle doit être maintenue < 185/110 mmHg. Une PA à 172/94 mmHg doit être respectée afin de préserver la perfusion de la zone de pénombre ischémique.',
      },
      {
        id: 'q_neuro_2',
        quizId: 'quiz_neuro_avc',
        order: 2,
        stem: 'À la phase hyperaiguë d’un AVC ischémique (< 4h30), quel profil IRM observe-t-on classiquement ?',
        options: [
          { id: 'a', text: 'Hypersignal Diffusion (DWI), chute de l’ADC, FLAIR encore normal' },
          { id: 'b', text: 'Hyposignal Diffusion (DWI), hausse de l’ADC, hypersignal FLAIR intense' },
          { id: 'c', text: 'Hyposignal marqué en T2* correspondant à un œdème cytotoxique' },
          { id: 'd', text: 'IRM strictement normale sur toutes les séquences pendant 24h' },
        ],
        correctOptionId: 'a',
        explanation:
          'L’œdème cytotoxique se traduit dès les premières minutes par un hypersignal en diffusion (DWI) avec restriction de l’ADC, tandis que l’hypersignal FLAIR n’apparaît généralement qu’après 4h30.',
      },
      {
        id: 'q_neuro_3',
        quizId: 'quiz_neuro_avc',
        order: 3,
        stem: 'Quel trouble visuel oriente vers une atteinte du territoire sylvien superficiel ?',
        options: [
          { id: 'a', text: 'Cécité monoculaire transitoire isolée' },
          { id: 'b', text: 'Hémianopsie latérale homonyme controlatérale' },
          { id: 'c', text: 'Hémianopsie bitemporale' },
          { id: 'd', text: 'Diplopie binoculaire verticale isolée' },
        ],
        correctOptionId: 'b',
        explanation:
          'Les radiations optiques traversent les lobes temporal et pariétal irrigués par l’artère cérébrale moyenne (sylvienne), entraînant une hémianopsie latérale homonyme controlatérale à la lésion.',
      },
    ],
  },
  {
    id: 'quiz_anat_nerfs',
    title: 'Neuroanatomie : Tronc cérébral & Paires crâniennes',
    specialty: 'Anatomie',
    academicYear: 'DFGSM2 (2e année)',
    courseId: 'crs_anat_cranienne',
    description:
      'Testez vos connaissances sur l’origine apparente, les fonctions et les syndromes alternes des nerfs crâniens.',
    difficulty: 'Fondamental',
    estimatedMinutes: 8,
    questionsCount: 3,
    questions: [
      {
        id: 'q_anat_1',
        quizId: 'quiz_anat_nerfs',
        order: 1,
        stem: 'Quel est le seul nerf crânien dont l’origine apparente est située à la face postérieure (dorsale) du tronc cérébral ?',
        options: [
          { id: 'a', text: 'Le nerf oculomoteur (III)' },
          { id: 'b', text: 'Le nerf trochléaire (IV)' },
          { id: 'c', text: 'Le nerf abducens (VI)' },
          { id: 'd', text: 'Le nerf hypoglosse (XII)' },
        ],
        correctOptionId: 'b',
        explanation:
          'Le nerf trochléaire (IV), qui innerve le muscle oblique supérieur de l’œil, est le seul nerf crânien à émerger à la face dorsale du mésencéphale, sous les colliculi inférieurs, après avoir décussé.',
      },
      {
        id: 'q_anat_2',
        quizId: 'quiz_anat_nerfs',
        order: 2,
        stem: 'Un syndrome de Wallenberg (infarctus rétro-olivaire du bulbe) résulte le plus souvent de l’occlusion de :',
        options: [
          { id: 'a', text: 'L’artère cérébrale antérieure' },
          { id: 'b', text: 'L’artère cérébelleuse postéro-inférieure (PICA) ou de l’artère vertébrale' },
          { id: 'c', text: 'L’artère choroïdienne antérieure' },
          { id: 'd', text: 'L’artère communicante postérieure' },
        ],
        correctOptionId: 'b',
        explanation:
          'La fossette latérale du bulbe est vascularisée par la PICA (ou directement par l’artère vertébrale). Son infarctus provoque vertiges, syndrome de Claude Bernard-Horner homolatéral, troubles de déglutition et anesthésie thermo-algésique croisée.',
      },
      {
        id: 'q_anat_3',
        quizId: 'quiz_anat_nerfs',
        order: 3,
        stem: 'Par quel orifice de la base du crâne sort le nerf facial (VII) après son trajet intrapétreux ?',
        options: [
          { id: 'a', text: 'Le foramen ovale' },
          { id: 'b', text: 'Le foramen stylo-mastoïdien' },
          { id: 'c', text: 'Le foramen rond' },
          { id: 'd', text: 'La fissure orbitaire supérieure' },
        ],
        correctOptionId: 'b',
        explanation:
          'Le nerf facial pénètre dans le méat acoustique interne puis sort de la base du crâne par le foramen stylo-mastoïdien pour se diviser au sein de la glande parotide.',
      },
    ],
  },
  {
    id: 'quiz_pharma_iatrogenie',
    title: 'Pharmacologie clinique & Interactions médicamenteuses',
    specialty: 'Pharmacologie',
    academicYear: 'DFASM2 (5e année)',
    courseId: 'crs_pharma_prescription',
    description:
      'QCM ciblés sur la gestion des anticoagulants, des antibiotiques et de l’insuffisance rénale.',
    difficulty: 'Intermédiaire',
    estimatedMinutes: 8,
    questionsCount: 3,
    questions: [
      {
        id: 'q_pharma_1',
        quizId: 'quiz_pharma_iatrogenie',
        order: 1,
        stem: 'Chez un patient présentant une hémorragie digestive grave sous rivaroxaban, quel paramètre biologique de routine reflète le mieux l’absence d’effet résiduel significatif en attente d’un dosage spécifique ?',
        options: [
          { id: 'a', text: 'Un temps de céphaline activée (TCA) et un taux de prothrombine (TP) strictement normaux (ou activité anti-Xa spécifique)' },
          { id: 'b', text: 'Une numération plaquettaire > 150 G/L' },
          { id: 'c', text: 'Un dosage des D-dimères négatif' },
          { id: 'd', text: 'Un fibrinogène > 4 g/L' },
        ],
        correctOptionId: 'a',
        explanation:
          'Le dosage spécifique de l’activité anti-Xa calibrée pour le rivaroxaban est l’examen de référence, mais en urgence un TP et un TCA strictement normaux permettent généralement d’écarter un surdosage majeur.',
      },
      {
        id: 'q_pharma_2',
        quizId: 'quiz_pharma_iatrogenie',
        order: 2,
        stem: 'Lequel de ces médicaments est un puissant inducteur enzymatique du CYP3A4 susceptible d’annuler l’efficacité d’un contraceptif oral ou d’un AOD ?',
        options: [
          { id: 'a', text: 'La rifampicine' },
          { id: 'b', text: 'L’amoxicilline' },
          { id: 'c', text: 'Le paracétamol' },
          { id: 'd', text: 'L’oméprazole' },
        ],
        correctOptionId: 'a',
        explanation:
          'La rifampicine est un inducteur enzymatique puissant (CYP3A4, CYP2C9, P-gp) qui accélère le métabolisme de nombreux médicaments (AVK, AOD, œstroprogestatifs, corticoïdes).',
      },
      {
        id: 'q_pharma_3',
        quizId: 'quiz_pharma_iatrogenie',
        order: 3,
        stem: 'Quelle classe antalgique doit être évitée chez un patient âgé insuffisant rénal chronique traité par IEC et diurétique de l’anse ?',
        options: [
          { id: 'a', text: 'Le paracétamol à dose standard' },
          { id: 'b', text: 'Les anti-inflammatoires non stéroïdiens (AINS)' },
          { id: 'c', text: 'Le néfopam par voie orale' },
          { id: 'd', text: 'L’application locale de froid' },
        ],
        correctOptionId: 'b',
        explanation:
          'L’association AINS + IEC/ARA2 + diurétique (« triple whammy ») expose à un risque majeur d’insuffisance rénale aiguë fonctionnelle par vasoconstriction de l’artériole afférente et vasodilatation de l’artériole efférente.',
      },
    ],
  },
];

export const SEED_ENROLLMENTS: Enrollment[] = [
  {
    id: 'enr_seed_01',
    courseId: 'crs_cardio_ecg',
    studentId: 'usr_approved_04',
    status: 'access_granted',
    enrolledAt: '2026-11-02T10:00:00Z',
    lastAccessedAt: '2026-12-10T10:00:00Z',
    approvedAt: '2026-11-02T10:00:00Z',
    completedLessonIds: ['les_ecg_1', 'les_ecg_2'],
    lastLessonId: 'les_ecg_3',
    progressPercent: computeCourseProgress(['les_ecg_1', 'les_ecg_2'], 5).percentage,
  },
  {
    id: 'enr_seed_02',
    courseId: 'crs_anat_cranienne',
    studentId: 'usr_approved_04',
    status: 'access_granted',
    enrolledAt: '2026-10-18T14:30:00Z',
    lastAccessedAt: '2026-11-18T14:30:00Z',
    approvedAt: '2026-10-18T14:30:00Z',
    completedLessonIds: ['les_anat_1', 'les_anat_2', 'les_anat_3'],
    lastLessonId: 'les_anat_3',
    progressPercent: computeCourseProgress(['les_anat_1', 'les_anat_2', 'les_anat_3'], 3).percentage,
  },
  {
    id: 'enr_seed_03',
    courseId: 'crs_pharma_prescription',
    studentId: 'usr_approved_04',
    status: 'pending_admin_approval',
    enrolledAt: '2026-11-12T09:15:00Z',
    completedLessonIds: [],
    progressPercent: 0,
  },
];

export const SEED_OPPORTUNITIES: Opportunity[] = [
  ...MOCK_OPPORTUNITIES.map((opp, index) => ({
    ...opp,
    details:
      index === 0
        ? [
            'Participation aux réunions hebdomadaires du laboratoire d’imagerie cardiovasculaire.',
            'Apprentissage de la segmentation IRM myocardique et rédaction d’un abstract pour le congrès annuel.',
            'Encadrement direct par un PU-PH et un chef de clinique de cardiologie.',
          ]
        : [
            'Rédaction collaborative de 6 stations ECOS neurologiques avec grilles de correction standardisées.',
            'Séances d’entraînement en conditions réelles avec les promotions de DFASM1 et DFASM2.',
            'Attestation universitaire de tutorat délivrée en fin de semestre.',
          ],
    requirements:
      index === 0
        ? ['Étudiant en DFASM1, DFASM2 ou Master 2 Santé', 'Intérêt pour la cardiologie et la biostatistique']
        : ['Validé les modules de sémiologie neurologique', 'Disponibilité de 2 heures par semaine'],
    deadline: index === 0 ? '15 Décembre 2026' : '30 Novembre 2026',
    contactEmail: index === 0 ? 'helene.laurent@chu-psl.fr' : 'tutorat.neuro@univ-lyon1.fr',
  })),
  {
    id: 'opp_03',
    title: 'Stage d’externat optionnel en Soins Intensifs Cardiologiques (USIC)',
    type: 'stage',
    organization: 'Hôpital Européen Georges-Pompidou · AP-HP',
    location: 'Paris, France',
    specialty: 'Cardiologie',
    authorName: 'Dr. Luc Moreau',
    authorRole: 'teacher',
    publishedAt: '05 Nov 2026',
    status: 'open',
    summary:
      'Immersion clinique de 6 semaines en USIC : interprétation ECG au lit du malade, échocardiographie d’urgence et participation aux gardes encadrées.',
    imageUrl: '/src/assets/images/category_emergencies_1794668369000.jpg',
    details: [
      'Accueil au sein d’une équipe hospitalo-universitaire de 18 lits de soins intensifs.',
      'Staff quotidien de lecture ECG et coronarographies à 8h30.',
      'Possibilité de valider le stage libre d’externat de DFASM2 ou DFASM3.',
    ],
    requirements: [
      'Étudiant inscrit en DFASM2 ou DFASM3',
      'Validation préalable du module de cardiologie clinique',
    ],
    deadline: '20 Décembre 2026',
    contactEmail: 'usic.stages@hegp.aphp.fr',
  },
  {
    id: 'opp_04',
    title: 'Journées Francophones d’Imagerie & Raisonnement Clinique (JFIRC)',
    type: 'congres',
    organization: 'Collège Hospitalo-Universitaire de Médecine Interne',
    location: 'Montpellier · Présentiel & Visio',
    specialty: 'Médecine Interne',
    authorName: 'Pr. Rachid Aris',
    authorRole: 'teacher',
    publishedAt: '01 Nov 2026',
    status: 'open',
    summary:
      'Tarif exonéré pour les étudiants MedHQ : ateliers pratiques d’échoscopie clinique au lit du patient et symposium sur les urgences diagnostiques.',
    imageUrl: '/src/assets/images/showcase_med_collaboration_1794661804729.jpg',
    details: [
      '2 journées complètes de conférences et d’ateliers en petits groupes (12 étudiants max).',
      'Certificat de participation délivré pour valoriser votre portfolio universitaire.',
    ],
    requirements: [
      'Compte étudiant MedHQ approuvé (toutes années de DFGSM2 à Internat)',
    ],
    deadline: '05 Décembre 2026',
    contactEmail: 'jfirc2026@medhq.edu',
  },
];

export function loadStoredCourses(): Course[] {
  try {
    const raw = localStorage.getItem(STORAGE_COURSES_KEY);
    if (!raw) {
      const seeded = SEED_COURSES.map((c) => ({
        ...c,
        publishStatus: c.publishStatus ?? ('published' as const),
        enrolledStudentsCount:
          c.enrolledStudentsCount ?? (c.teacherId === 'tch_01' ? 184 : 96),
      }));
      localStorage.setItem(STORAGE_COURSES_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return JSON.parse(raw) as Course[];
  } catch {
    return [...SEED_COURSES];
  }
}

export function saveStoredCourses(courses: Course[]): void {
  try {
    localStorage.setItem(STORAGE_COURSES_KEY, JSON.stringify(courses));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadStoredQuizzes(): Quiz[] {
  try {
    const raw = localStorage.getItem(STORAGE_QUIZZES_KEY);
    if (!raw) {
      const seeded = SEED_QUIZZES.map((q) => ({
        ...q,
        teacherId: q.teacherId ?? (q.courseId === 'crs_cardio_ecg' ? 'tch_01' : 'tch_02'),
      }));
      localStorage.setItem(STORAGE_QUIZZES_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return JSON.parse(raw) as Quiz[];
  } catch {
    return [...SEED_QUIZZES];
  }
}

export function saveStoredQuizzes(quizzes: Quiz[]): void {
  try {
    localStorage.setItem(STORAGE_QUIZZES_KEY, JSON.stringify(quizzes));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadStoredEnrollments(): Enrollment[] {
  try {
    const raw = localStorage.getItem(STORAGE_ENROLLMENTS_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_ENROLLMENTS_KEY, JSON.stringify(SEED_ENROLLMENTS));
      return [...SEED_ENROLLMENTS];
    }
    return JSON.parse(raw) as Enrollment[];
  } catch {
    return [...SEED_ENROLLMENTS];
  }
}

export function saveStoredEnrollments(enrollments: Enrollment[]): void {
  try {
    localStorage.setItem(STORAGE_ENROLLMENTS_KEY, JSON.stringify(enrollments));
  } catch {
    // Ignore storage quota errors
  }
}

function loadQnaReplyOverrides(): Record<string, NonNullable<CourseQuestionAnswer['answer']>> {
  try {
    const raw = localStorage.getItem(STORAGE_QNA_REPLIES_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, NonNullable<CourseQuestionAnswer['answer']>>;
  } catch {
    return {};
  }
}

export function loadStoredCourseQuestions(courseId: string): CourseQuestionAnswer[] {
  const courses = loadStoredCourses();
  const matchedCourse = courses.find((c) => c.id === courseId);
  const baseQuestions = matchedCourse?.qna || [];
  const replies = loadQnaReplyOverrides();

  let custom: CourseQuestionAnswer[] = [];
  try {
    const raw = localStorage.getItem(STORAGE_COURSE_QNA_KEY);
    if (raw) {
      const map = JSON.parse(raw) as Record<string, CourseQuestionAnswer[]>;
      custom = map[courseId] || [];
    }
  } catch {
    custom = [];
  }

  return [...custom, ...baseQuestions].map((item) =>
    replies[item.id] ? { ...item, answer: replies[item.id] } : item
  );
}

export function saveStoredCourseQuestion(question: CourseQuestionAnswer): void {
  try {
    const raw = localStorage.getItem(STORAGE_COURSE_QNA_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, CourseQuestionAnswer[]>) : {};
    const current = map[question.courseId] || [];
    map[question.courseId] = [question, ...current];
    localStorage.setItem(STORAGE_COURSE_QNA_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function saveStoredQuestionReply(
  questionId: string,
  answer: NonNullable<CourseQuestionAnswer['answer']>
): void {
  try {
    const current = loadQnaReplyOverrides();
    current[questionId] = answer;
    localStorage.setItem(STORAGE_QNA_REPLIES_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadQuizAttempts(): Record<string, QuizAttemptSummary> {
  try {
    const raw = localStorage.getItem(STORAGE_QUIZ_ATTEMPTS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, QuizAttemptSummary>;
  } catch {
    return {};
  }
}

export function loadQuizAttemptHistory(): QuizAttemptHistoryEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_QUIZ_ATTEMPT_HISTORY_KEY);
    if (raw) {
      return JSON.parse(raw) as QuizAttemptHistoryEntry[];
    }

    const latestMap = loadQuizAttempts();
    const entries = Object.entries(latestMap).map(([quizId, summary]) => ({
      id: `qhist_seed_${quizId}`,
      quizId,
      studentId: 'current_student',
      ...summary,
    }));

    if (entries.length > 0) {
      localStorage.setItem(STORAGE_QUIZ_ATTEMPT_HISTORY_KEY, JSON.stringify(entries));
    }

    return entries;
  } catch {
    return [];
  }
}

export function saveQuizAttempt(quizId: string, summary: QuizAttemptSummary): void {
  const current = loadQuizAttempts();
  current[quizId] = summary;

  const history = loadQuizAttemptHistory();
  const entry: QuizAttemptHistoryEntry = {
    id: `qatt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    quizId,
    studentId: 'current_student',
    ...summary,
  };

  try {
    localStorage.setItem(STORAGE_QUIZ_ATTEMPTS_KEY, JSON.stringify(current));
    localStorage.setItem(STORAGE_QUIZ_ATTEMPT_HISTORY_KEY, JSON.stringify([entry, ...history]));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadStoredOpportunities(): Opportunity[] {
  try {
    const raw = localStorage.getItem(STORAGE_OPPORTUNITIES_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_OPPORTUNITIES_KEY, JSON.stringify(SEED_OPPORTUNITIES));
      return [...SEED_OPPORTUNITIES];
    }
    return JSON.parse(raw) as Opportunity[];
  } catch {
    return [...SEED_OPPORTUNITIES];
  }
}

export function saveStoredOpportunities(opportunities: Opportunity[]): void {
  try {
    localStorage.setItem(STORAGE_OPPORTUNITIES_KEY, JSON.stringify(opportunities));
  } catch {
    // Ignore storage quota errors
  }
}

/* -------------------------------------------------------------------------- */
/* Creator / Teacher Seeds & Persistence Helpers                              */
/* -------------------------------------------------------------------------- */

export const SEED_LIVE_SESSIONS: LiveSession[] = [
  {
    id: 'live_01',
    title: 'Atelier ECG en direct : Cas critiques d’USIC & pièges de garde',
    specialty: 'Cardiologie',
    academicYear: 'DFASM2 (5e année)',
    courseId: 'crs_cardio_ecg',
    scheduledDate: '2026-11-24',
    scheduledTime: '18:30',
    durationMinutes: 60,
    maxParticipants: 80,
    registeredCount: 62,
    meetingUrl: 'https://visio.medhq.edu/salle/cardio-ecg-01',
    description:
      'Lecture commentée de 8 tracés d’urgence en temps réel avec vote interactif et questions ouvertes.',
    status: 'scheduled',
    teacherId: 'tch_01',
    teacherName: 'Pr. Claire Dubois',
  },
  {
    id: 'live_02',
    title: 'Table ronde ECOS : Douleur thoracique aiguë aux urgences',
    specialty: 'Cardiologie',
    academicYear: 'DFASM3 (6e année)',
    courseId: 'crs_cardio_ecg',
    scheduledDate: '2026-11-28',
    scheduledTime: '19:00',
    durationMinutes: 75,
    maxParticipants: 50,
    registeredCount: 41,
    meetingUrl: 'https://visio.medhq.edu/salle/ecos-thorax-02',
    description:
      'Simulation chronométrée de 2 stations ECOS complètes avec grille d’évaluation commentée.',
    status: 'scheduled',
    teacherId: 'tch_01',
    teacherName: 'Pr. Claire Dubois',
  },
  {
    id: 'live_03',
    title: 'Webinaire : Antithrombotiques en post-SCA · Nouvelles recommandations',
    specialty: 'Cardiologie',
    academicYear: 'Interne / Résident',
    scheduledDate: '2026-11-10',
    scheduledTime: '20:00',
    durationMinutes: 60,
    maxParticipants: 120,
    registeredCount: 108,
    meetingUrl: 'https://visio.medhq.edu/replay/antithrombotiques',
    description:
      'Revue synthétique des durées de bithérapie antiplaquettaire et gestion du risque hémorragique.',
    status: 'completed',
    teacherId: 'tch_01',
    teacherName: 'Pr. Claire Dubois',
  },
];

export const SEED_BOOKS: BookPublication[] = [
  {
    id: 'book_01',
    title: 'Atlas de Poche : Interprétation de l’ECG aux Urgences',
    subtitle: '120 tracés annotés avec arbres décisionnels immédiats',
    specialty: 'Cardiologie',
    academicYear: 'DFASM2 (5e année)',
    format: 'Print & PDF',
    pagesCount: 196,
    isbn: '978-2-490812-04-2',
    summary:
      'Ouvrage de référence conçu pour les gardes hospitalières et la préparation des épreuves dématérialisées nationales.',
    isFree: false,
    priceAmount: 29,
    currency: '€',
    status: 'published',
    salesCount: 74,
    teacherId: 'tch_01',
    teacherName: 'Pr. Claire Dubois',
    publishedAt: '14 Oct 2026',
  },
  {
    id: 'book_02',
    title: 'Mémento Thérapeutique des Troubles du Rythme',
    subtitle: 'Protocoles IV, cardioversion et surveillance rythmique',
    specialty: 'Cardiologie',
    academicYear: 'DFASM3 (6e année)',
    format: 'PDF',
    pagesCount: 88,
    isbn: '978-2-490812-11-0',
    summary:
      'Manuel numérique condensant les algorithmes de prise en charge des tachycardies à QRS fins/larges et bradycardies.',
    isFree: true,
    priceAmount: 0,
    currency: '€',
    status: 'published',
    salesCount: 215,
    teacherId: 'tch_01',
    teacherName: 'Pr. Claire Dubois',
    publishedAt: '02 Nov 2026',
  },
];

export const SEED_PRACTICAL_TRAININGS: PracticalTraining[] = [
  {
    id: 'prac_01',
    title: 'Workshop Échoscopie Cardiaque Ciblée (FAST & Écho pleuro-pulmonaire)',
    specialty: 'Cardiologie',
    academicYear: 'DFASM3 (6e année)',
    location: 'Centre de Simulation SIMULYON · Lyon',
    sessionDate: '2026-12-06',
    durationHours: 6,
    seatsTotal: 16,
    seatsBooked: 13,
    isFree: false,
    priceAmount: 95,
    currency: '€',
    objectives:
      'Acquérir les 4 fenêtres échocardiographiques d’urgence et évaluer la fonction VG globale et le péricarde sur mannequin haute fidélité.',
    status: 'published',
    teacherId: 'tch_01',
    teacherName: 'Pr. Claire Dubois',
  },
  {
    id: 'prac_02',
    title: 'Atelier ECOS : Annonce diagnostique & Gestes d’urgence coronarienne',
    specialty: 'Cardiologie',
    academicYear: 'DFASM2 (5e année)',
    location: 'Hospices Civils de Lyon · Pavillon Cardiovasculaire',
    sessionDate: '2026-12-14',
    durationHours: 4,
    seatsTotal: 20,
    seatsBooked: 18,
    isFree: false,
    priceAmount: 60,
    currency: '€',
    objectives:
      'Entraînement pratique en petits groupes de 4 externes sur 5 scénarios standardisés avec débriefing vidéo.',
    status: 'published',
    teacherId: 'tch_01',
    teacherName: 'Pr. Claire Dubois',
  },
];

export const SEED_PROFESSIONAL_TRAININGS: ProfessionalTraining[] = [
  {
    id: 'pro_01',
    title: 'DPC Cardiologie Aiguë : Optimisation des filières SCA & choc cardiogénique',
    specialty: 'Cardiologie',
    targetAudience: 'Médecins urgentistes, cardiologues hospitaliers & internes DES',
    format: 'Hybride',
    cmeCreditsHours: 12,
    durationHours: 14,
    isFree: false,
    priceAmount: 240,
    currency: '€',
    summary:
      'Programme certifiant validant l’obligation DPC annuelle : e-learning cas complexes + journée de mise en pratique sur simulateur hémodynamique.',
    enrolledCount: 28,
    status: 'published',
    teacherId: 'tch_01',
    teacherName: 'Pr. Claire Dubois',
  },
  {
    id: 'pro_02',
    title: 'Lecture avancée de l’ECG d’effort et holter rythmique en cabinet',
    specialty: 'Cardiologie',
    targetAudience: 'Médecins généralistes & praticiens en médecine du sport',
    format: 'E-learning',
    cmeCreditsHours: 7,
    durationHours: 8,
    isFree: false,
    priceAmount: 140,
    currency: '€',
    summary:
      'Critères d’ischémie silencieuse, repérage des extra-systolies à risque et indications d’orientation spécialisée.',
    enrolledCount: 19,
    status: 'draft',
    teacherId: 'tch_01',
    teacherName: 'Pr. Claire Dubois',
  },
];

export interface StoredRevenueState {
  monthlySeries: MonthlyRevenuePoint[];
  transactions: RevenueTransaction[];
  payouts: PayoutRecord[];
}

export const SEED_REVENUE_STATE: StoredRevenueState = {
  monthlySeries: [
    { month: 'Juin', coursesRevenue: 620, trainingsRevenue: 480, booksRevenue: 290, total: 1390 },
    { month: 'Juil', coursesRevenue: 710, trainingsRevenue: 540, booksRevenue: 319, total: 1569 },
    { month: 'Août', coursesRevenue: 540, trainingsRevenue: 420, booksRevenue: 232, total: 1192 },
    { month: 'Sept', coursesRevenue: 980, trainingsRevenue: 840, booksRevenue: 435, total: 2255 },
    { month: 'Oct', coursesRevenue: 1140, trainingsRevenue: 1080, booksRevenue: 551, total: 2771 },
    { month: 'Nov', coursesRevenue: 1320, trainingsRevenue: 1245, booksRevenue: 609, total: 3174 },
  ],
  transactions: [
    {
      id: 'tx_01',
      date: '16 Nov 2026',
      itemTitle: 'DPC Cardiologie Aiguë : Optimisation des filières SCA',
      itemType: 'professional',
      buyerName: 'Dr. Hicham Berrada',
      grossAmount: 240,
      netAmount: 204,
      status: 'paid',
    },
    {
      id: 'tx_02',
      date: '15 Nov 2026',
      itemTitle: 'Workshop Échoscopie Cardiaque Ciblée',
      itemType: 'practical',
      buyerName: 'Clara Deschamps',
      grossAmount: 95,
      netAmount: 80.75,
      status: 'paid',
    },
    {
      id: 'tx_03',
      date: '14 Nov 2026',
      itemTitle: 'Atlas de Poche : Interprétation de l’ECG aux Urgences',
      itemType: 'book',
      buyerName: 'Mehdi Alaoui',
      grossAmount: 29,
      netAmount: 24.65,
      status: 'paid',
    },
    {
      id: 'tx_04',
      date: '13 Nov 2026',
      itemTitle: 'Atelier ECOS : Annonce diagnostique & Gestes d’urgence',
      itemType: 'practical',
      buyerName: 'Lucas Martin',
      grossAmount: 60,
      netAmount: 51,
      status: 'pending',
    },
    {
      id: 'tx_05',
      date: '11 Nov 2026',
      itemTitle: 'DPC Cardiologie Aiguë : Optimisation des filières SCA',
      itemType: 'professional',
      buyerName: 'Dr. Sophie Renard',
      grossAmount: 240,
      netAmount: 204,
      status: 'paid',
    },
    {
      id: 'tx_06',
      date: '09 Nov 2026',
      itemTitle: 'Atlas de Poche : Interprétation de l’ECG aux Urgences',
      itemType: 'book',
      buyerName: 'Inès Boughanmi',
      grossAmount: 29,
      netAmount: 24.65,
      status: 'paid',
    },
  ],
  payouts: [
    {
      id: 'pay_01',
      requestedAt: '01 Nov 2026',
      amount: 2350,
      methodLabel: 'Virement SEPA · FR76 •••• 4829',
      reference: 'VIR-MHQ-2026-1101',
      status: 'completed',
    },
    {
      id: 'pay_02',
      requestedAt: '01 Oct 2026',
      amount: 1915,
      methodLabel: 'Virement SEPA · FR76 •••• 4829',
      reference: 'VIR-MHQ-2026-1001',
      status: 'completed',
    },
  ],
};

export function loadStoredLiveSessions(): LiveSession[] {
  try {
    const raw = localStorage.getItem(STORAGE_LIVE_SESSIONS_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_LIVE_SESSIONS_KEY, JSON.stringify(SEED_LIVE_SESSIONS));
      return [...SEED_LIVE_SESSIONS];
    }
    return JSON.parse(raw) as LiveSession[];
  } catch {
    return [...SEED_LIVE_SESSIONS];
  }
}

export function saveStoredLiveSessions(items: LiveSession[]): void {
  try {
    localStorage.setItem(STORAGE_LIVE_SESSIONS_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadStoredBooks(): BookPublication[] {
  try {
    const raw = localStorage.getItem(STORAGE_BOOKS_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_BOOKS_KEY, JSON.stringify(SEED_BOOKS));
      return [...SEED_BOOKS];
    }
    return JSON.parse(raw) as BookPublication[];
  } catch {
    return [...SEED_BOOKS];
  }
}

export function saveStoredBooks(items: BookPublication[]): void {
  try {
    localStorage.setItem(STORAGE_BOOKS_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadStoredPracticalTrainings(): PracticalTraining[] {
  try {
    const raw = localStorage.getItem(STORAGE_PRACTICAL_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_PRACTICAL_KEY, JSON.stringify(SEED_PRACTICAL_TRAININGS));
      return [...SEED_PRACTICAL_TRAININGS];
    }
    return JSON.parse(raw) as PracticalTraining[];
  } catch {
    return [...SEED_PRACTICAL_TRAININGS];
  }
}

export function saveStoredPracticalTrainings(items: PracticalTraining[]): void {
  try {
    localStorage.setItem(STORAGE_PRACTICAL_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadStoredProfessionalTrainings(): ProfessionalTraining[] {
  try {
    const raw = localStorage.getItem(STORAGE_PROFESSIONAL_KEY);
    if (!raw) {
      localStorage.setItem(
        STORAGE_PROFESSIONAL_KEY,
        JSON.stringify(SEED_PROFESSIONAL_TRAININGS)
      );
      return [...SEED_PROFESSIONAL_TRAININGS];
    }
    return JSON.parse(raw) as ProfessionalTraining[];
  } catch {
    return [...SEED_PROFESSIONAL_TRAININGS];
  }
}

export function saveStoredProfessionalTrainings(items: ProfessionalTraining[]): void {
  try {
    localStorage.setItem(STORAGE_PROFESSIONAL_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadStoredRevenueState(): StoredRevenueState {
  try {
    const raw = localStorage.getItem(STORAGE_REVENUE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_REVENUE_KEY, JSON.stringify(SEED_REVENUE_STATE));
      return { ...SEED_REVENUE_STATE };
    }
    return JSON.parse(raw) as StoredRevenueState;
  } catch {
    return { ...SEED_REVENUE_STATE };
  }
}

export function saveStoredRevenueState(state: StoredRevenueState): void {
  try {
    localStorage.setItem(STORAGE_REVENUE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}
