/**
 * Static landing copy (spec §1, §9; D-24): what the platform offers, sign up,
 * sign in. No course, QCM or opportunity data is shown to visitors.
 */

export type LandingOffer = {
  id: 'theory' | 'practice' | 'qcm' | 'opportunities';
  title: string;
  subtitle: string;
  description: string;
};

export type LandingService = {
  slug: 'education' | 'carriere';
  indexLabel: string;
  title: string;
  subtitle: string;
  description: string;
  imageUrl: string;
  imageAlt: string;
  note: string;
  cta: string;
  points: { title: string; description: string }[];
};

export type LandingPillar = { index: string; title: string; subtitle: string };

export interface LandingTranslations {
  hero: {
    badge: string;
    title: string;
    titleParts: [string, string, string];
    subtitle: string;
    signUpStudent: string;
    signUpTeacher: string;
    haveAccount: string;
    signIn: string;
    videoLabel: string;
    playVideo: string;
    pauseVideo: string;
  };
  offers: {
    titlePrefix: string;
    titleHighlight: string;
    subtitle: string;
    items: LandingOffer[];
  };
  services: {
    titleLine1: string;
    titleLine2: string;
    subtitle: string;
    tabEducation: string;
    tabCareer: string;
    items: LandingService[];
  };
  why: {
    title: string;
    subtitle: string;
    showPoint: (n: number) => string;
    pillars: LandingPillar[];
  };
  teachers: {
    tag: string;
    title: string;
    desc: string;
    cta: string;
    signIn: string;
  };
}

const EDUCATION_IMAGE = '/src/assets/images/showcase_med_collaboration_1794661804729.jpg';
const CAREER_IMAGE = '/src/assets/images/opportunity_clinical_research_1794661805202.jpg';

export const LANDING_STRINGS_FR: LandingTranslations = {
  hero: {
    badge: 'Plateforme universitaire · Étudiants & Enseignants en médecine',
    title: 'Apprenez. Pratiquez. Partagez votre savoir.',
    titleParts: ['Apprenez.', 'Pratiquez.', 'Partagez votre savoir.'],
    subtitle:
      'MedHQ réunit étudiants et enseignants en médecine : suivez des cours théoriques et pratiques, entraînez-vous avec les QCM corrigés, et partagez votre expertise.',
    signUpStudent: 'S’inscrire comme étudiant',
    signUpTeacher: 'S’inscrire comme enseignant',
    haveAccount: 'Déjà inscrit ?',
    signIn: 'Se connecter',
    videoLabel: 'Démonstration de la plateforme MedHQ',
    playVideo: 'Lire la démonstration',
    pauseVideo: 'Mettre la démonstration en pause',
  },
  offers: {
    titlePrefix: 'Ce que vous trouverez ',
    titleHighlight: 'sur MedHQ',
    subtitle:
      'Après la validation de votre compte par notre équipe, tout le contenu est accessible depuis votre espace.',
    items: [
      {
        id: 'theory',
        title: 'Cours théoriques',
        subtitle: 'Toutes les années',
        description:
          'Chapitres structurés en vidéos, supports, articles et QCM, rédigés par des enseignants vérifiés.',
      },
      {
        id: 'practice',
        title: 'Cours pratiques',
        subtitle: 'Selon votre année',
        description:
          'Démonstrations et gestes ciblés, ouverts aux étudiants à partir de l’année indiquée sur chaque cours.',
      },
      {
        id: 'qcm',
        title: 'Banque de QCM',
        subtitle: 'Score et corrections',
        description:
          'Chaque QCM des cours publiés est aussi disponible seul, avec votre score et l’explication de chaque réponse.',
      },
      {
        id: 'opportunities',
        title: 'Opportunités',
        subtitle: 'Modérées par l’équipe',
        description:
          'Stages, séminaires, emplois et missions publiés par la communauté et vérifiés avant leur mise en ligne.',
      },
    ],
  },
  services: {
    titleLine1: 'Deux services complémentaires',
    titleLine2: 'au cœur de MedHQ',
    subtitle:
      'Une plateforme dédiée à votre formation médicale et à l’évolution de votre parcours clinique.',
    tabEducation: 'Formation Médicale',
    tabCareer: 'Carrière & Opportunités',
    items: [
      {
        slug: 'education',
        indexLabel: '01',
        title: 'Éducation',
        subtitle: 'Apprendre et pratiquer avec méthode',
        description:
          'Les cours s’articulent autour de deux catégories complémentaires, théorique et pratique ; les cours pratiques sont réservés aux étudiants de l’année requise.',
        imageUrl: EDUCATION_IMAGE,
        imageAlt: 'Enseignante et étudiants en médecine autour d’un support clinique',
        note: 'Cours théoriques, cours pratiques et QCM corrigés, avec le suivi de votre progression.',
        cta: 'Commencer ma formation',
        points: [
          {
            title: 'Volet théorique structuré',
            description: 'Chapitres et leçons rédigés par des enseignants vérifiés.',
          },
          {
            title: 'Volet pratique',
            description: 'Démonstrations ciblées selon votre année d’études.',
          },
          {
            title: 'QCM corrigés',
            description: 'Score immédiat et explication de chaque réponse.',
          },
          {
            title: 'Reprendre où vous en étiez',
            description: 'Votre progression est enregistrée leçon par leçon.',
          },
        ],
      },
      {
        slug: 'carriere',
        indexLabel: '02',
        title: 'Carrière',
        subtitle: 'Stages, séminaires et emplois',
        description:
          'Étudiants et enseignants validés publient des opportunités ; chaque annonce est relue par un administrateur avant d’être visible.',
        imageUrl: CAREER_IMAGE,
        imageAlt: 'Centre hospitalo-universitaire dédié aux stages et à la recherche clinique',
        note: 'Les opportunités sont visibles par les membres connectés.',
        cta: 'Créer mon compte',
        points: [
          {
            title: 'Stages',
            description: 'Offres de stage partagées par la communauté.',
          },
          {
            title: 'Séminaires',
            description: 'Formations et événements à ne pas manquer.',
          },
          {
            title: 'Emplois & missions',
            description: 'Postes et missions freelance dans le domaine médical.',
          },
          {
            title: 'Annonces vérifiées',
            description: 'Chaque annonce est approuvée par l’équipe avant publication.',
          },
        ],
      },
    ],
  },
  why: {
    title: 'Ce qui rend MedHQ différent',
    subtitle: 'Conçu spécifiquement pour le cursus médical, sans contenu non vérifié.',
    showPoint: (n) => `Afficher le point ${n}`,
    pillars: [
      {
        index: '01',
        title: 'Parcours théorique, pratique & QCM',
        subtitle:
          'Cours structurés, démonstrations pratiques ciblées par année et QCM avec corrections argumentées pour ancrer chaque notion.',
      },
      {
        index: '02',
        title: 'Comptes et cours vérifiés',
        subtitle:
          'Chaque étudiant et enseignant est validé sur justificatif, et chaque cours est relu par un administrateur avant publication.',
      },
      {
        index: '03',
        title: 'Révisions & opportunités au même endroit',
        subtitle:
          'Vos cours, vos QCM et les opportunités de la communauté médicale réunis sur une seule plateforme.',
      },
    ],
  },
  teachers: {
    tag: 'Espace Enseignants & Praticiens',
    title: 'Partagez votre expertise médicale auprès de la prochaine génération',
    desc: 'Créez des cours théoriques et pratiques, concevez des QCM d’entraînement et soumettez-les à la validation de l’équipe.',
    cta: 'Rejoindre l’équipe pédagogique',
    signIn: 'Déjà inscrit ? Se connecter',
  },
};

export const LANDING_STRINGS_AR: LandingTranslations = {
  hero: {
    badge: 'منصة جامعية · لطلاب وأساتذة الطب',
    title: 'تعلّم. تدرّب. وشارك معارفك الطبية.',
    titleParts: ['تعلّم.', 'تدرّب.', 'وشارك معارفك الطبية.'],
    subtitle:
      'تجمع MedHQ بين طلاب الطب وأساتذته: تابع دورات نظرية وتطبيقية، وتدرّب مع أسئلة QCM مصححة، وشارك خبراتك الأكاديمية.',
    signUpStudent: 'التسجيل كطالب',
    signUpTeacher: 'التسجيل كأستاذ',
    haveAccount: 'لديك حساب بالفعل؟',
    signIn: 'تسجيل الدخول',
    videoLabel: 'فيديو تعريفي لمنصة MedHQ',
    playVideo: 'تشغيل فيديو العرض',
    pauseVideo: 'إيقاف فيديو العرض مؤقتاً',
  },
  offers: {
    titlePrefix: 'ما ستجده ',
    titleHighlight: 'على MedHQ',
    subtitle: 'بعد أن يقبل فريقنا حسابك، يصبح كل المحتوى متاحًا من فضائك.',
    items: [
      {
        id: 'theory',
        title: 'دورات نظرية',
        subtitle: 'لكل السنوات',
        description: 'فصول منظمة من فيديوهات ودعائم ومقالات وأسئلة QCM، يعدّها أساتذة موثقون.',
      },
      {
        id: 'practice',
        title: 'دورات تطبيقية',
        subtitle: 'حسب سنتك الدراسية',
        description: 'عروض وتقنيات موجهة، متاحة للطلاب ابتداءً من السنة المحددة في كل دورة.',
      },
      {
        id: 'qcm',
        title: 'بنك أسئلة QCM',
        subtitle: 'النتيجة والتصحيح',
        description:
          'كل اختبار QCM في الدورات المنشورة متاح أيضًا بمفرده، مع نتيجتك وشرح كل إجابة.',
      },
      {
        id: 'opportunities',
        title: 'الفرص',
        subtitle: 'يراجعها الفريق',
        description: 'تربصات وملتقيات ووظائف ومهام ينشرها المجتمع ويتحقق منها الفريق قبل نشرها.',
      },
    ],
  },
  services: {
    titleLine1: 'خدمتان متكاملتان',
    titleLine2: 'في قلب MedHQ',
    subtitle: 'منظومة مكرسة لتعليمك الطبي وتطوير مسارك السريري.',
    tabEducation: 'التعليم الطبي',
    tabCareer: 'المسار المهني والفرص',
    items: [
      {
        slug: 'education',
        indexLabel: '01',
        title: 'التعليم الطبي',
        subtitle: 'تعلّم وتدرّب بمنهجية',
        description:
          'تتمحور الدورات حول فئتين متكاملتين، نظرية وتطبيقية؛ والدورات التطبيقية مخصصة لطلاب السنة المطلوبة.',
        imageUrl: EDUCATION_IMAGE,
        imageAlt: 'أستاذة وطلاب طب حول دعامة سريرية',
        note: 'دورات نظرية وتطبيقية وأسئلة QCM مصححة، مع متابعة تقدمك.',
        cta: 'ابدأ التعلم الآن',
        points: [
          { title: 'جانب نظري منظم', description: 'فصول ودروس يعدّها أساتذة موثقون.' },
          { title: 'جانب تطبيقي', description: 'عروض موجهة حسب سنتك الدراسية.' },
          { title: 'أسئلة QCM مصححة', description: 'نتيجة فورية وشرح لكل إجابة.' },
          { title: 'استأنف من حيث توقفت', description: 'يُحفظ تقدمك درسًا بدرس.' },
        ],
      },
      {
        slug: 'carriere',
        indexLabel: '02',
        title: 'المسار المهني',
        subtitle: 'تربصات وملتقيات ووظائف',
        description: 'ينشر الطلاب والأساتذة المقبولون الفرص، ويراجع مشرف كل إعلان قبل ظهوره.',
        imageUrl: CAREER_IMAGE,
        imageAlt: 'مركز استشفائي جامعي مخصص للتربصات والبحث السريري',
        note: 'الفرص متاحة للأعضاء المسجلين.',
        cta: 'إنشاء حسابي',
        points: [
          { title: 'تربصات', description: 'عروض تربص يشاركها المجتمع.' },
          { title: 'ملتقيات', description: 'تكوينات وفعاليات لا تفوّتها.' },
          { title: 'وظائف ومهام', description: 'مناصب ومهام حرة في المجال الطبي.' },
          { title: 'إعلانات موثقة', description: 'يوافق الفريق على كل إعلان قبل نشره.' },
        ],
      },
    ],
  },
  why: {
    title: 'ما يميز MedHQ',
    subtitle: 'مُصممة خصيصاً للمسار الأكاديمي الطبي، بدون محتوى غير موثق.',
    showPoint: (n) => `عرض النقطة ${n}`,
    pillars: [
      {
        index: '01',
        title: 'مسارات نظرية وتطبيقية وأسئلة QCM',
        subtitle:
          'دورات منظمة، وعروض تطبيقية موجهة حسب السنة، وأسئلة QCM بتصحيح مفصل لترسيخ المفاهيم.',
      },
      {
        index: '02',
        title: 'حسابات ودورات موثقة',
        subtitle: 'يُقبل كل طالب وأستاذ بعد التحقق من وثائقه، ويراجع مشرف كل دورة قبل نشرها.',
      },
      {
        index: '03',
        title: 'المراجعة والفرص في مكان واحد',
        subtitle: 'دوراتك وأسئلتك وفرص المجتمع الطبي مجتمعة في منصة واحدة.',
      },
    ],
  },
  teachers: {
    tag: 'فضاء الأساتذة والممارسين',
    title: 'شارك خبرتك الطبية مع أطباء الغد',
    desc: 'أنشئ دورات نظرية وتطبيقية، وصمم أسئلة QCM تدريبية، وقدّمها لمراجعة الفريق.',
    cta: 'الانضمام إلى هيئة التدريس',
    signIn: 'لديك حساب بالفعل؟ تسجيل الدخول',
  },
};
