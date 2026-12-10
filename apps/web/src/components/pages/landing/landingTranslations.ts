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

export interface ServicePointCopy {
  label: string;
  description: string;
}

export interface ServiceSpotlightCopy {
  indexLabel: string;
  title: string;
  subtitle: string;
  hoverDescription: string;
  pointsHeading: string;
  points: ServicePointCopy[];
}

export type LandingPillar = { index: string; title: string; subtitle: string };

export interface LandingTranslations {
  hero: {
    title: string;
    titleParts: [string, string, string];
    subtitle: string;
    signUpStudent: string;
    signUpTeacher: string;
    haveAccount: string;
    signIn: string;
    imageAlt: string;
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
    educationCta: string;
    careerCta: string;
    education: ServiceSpotlightCopy;
    carriere: ServiceSpotlightCopy;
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

export const LANDING_STRINGS_FR: LandingTranslations = {
  hero: {
    title: "La médecine s'apprend. La pratique fait la différence.",
    titleParts: [
      "La médecine s'apprend.",
      'La pratique fait la différence.',
      "La médecine s'apprend.\nLa pratique fait la différence.",
    ],
    subtitle:
      "MedHQ connecte étudiants et enseignants en médecine au sein d'un espace d'apprentissage collaboratif. Révisez, entraînez-vous avec des QCM et partagez vos connaissances pour progresser ensemble.",
    signUpStudent: 'S’inscrire comme étudiant',
    signUpTeacher: 'S’inscrire comme enseignant',
    haveAccount: 'Déjà inscrit ?',
    signIn: 'Se connecter',
    imageAlt: 'Interface pédagogique MedHQ sur un ordinateur portable et un smartphone',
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
      'Une approche intégrée pour votre formation médicale et votre évolution professionnelle.',
    educationCta: 'Commencer ma formation',
    careerCta: 'Explorer les opportunités',
    education: {
      indexLabel: '01',
      title: 'Éducation',
      subtitle: 'Apprendre et progresser efficacement',
      hoverDescription:
        'Des formations adaptées à votre année d’études et à votre spécialité, alliant théorie et pratique pour renforcer vos connaissances et compétences cliniques.',
      pointsHeading: 'Nos formations comprennent :',
      points: [
        {
          label: 'Cours théoriques',
          description: 'cours et synthèses conformes aux référentiels pédagogiques.',
        },
        {
          label: 'Pratique clinique',
          description: 'démonstrations et apprentissage des gestes techniques.',
        },
        {
          label: 'QCM et annales',
          description: 'entraînements chronométrés avec corrections détaillées.',
        },
        {
          label: 'Cas cliniques et ECOS',
          description: 'simulations pour développer vos compétences théoriques et pratiques.',
        },
      ],
    },
    carriere: {
      indexLabel: '02',
      title: 'Carrière',
      subtitle: 'Stages, recherche et mentorat clinique',
      hoverDescription:
        'Développez votre parcours hospitalier et académique grâce à des opportunités adaptées à vos ambitions et à un accompagnement par des professionnels expérimentés.',
      pointsHeading: 'Nos services comprennent :',
      points: [
        {
          label: 'Stages hospitaliers',
          description:
            'offres de stages cliniques auprès de nos établissements et praticiens partenaires.',
        },
        {
          label: 'Recherche scientifique',
          description: 'participation à des études cliniques, mémoires et projets universitaires.',
        },
        {
          label: 'Mentorat clinique',
          description:
            'conseils de médecins et d’enseignants pour orienter votre parcours et votre choix de spécialité.',
        },
        {
          label: 'Réseau académique',
          description: 'accès à des annonces vérifiées et à des opportunités fiables.',
        },
      ],
    },
  },
  why: {
    title: 'Ce qui rend MedHQ différent',
    subtitle:
      'Révisez avec des contenus fiables, créés et validés par des professionnels de santé.',
    showPoint: (n) => `Afficher le point ${n}`,
    pillars: [
      {
        index: '01',
        title: 'Une validation académique rigoureuse',
        subtitle:
          'Chaque profil est examiné et authentifié sur pièces justificatives avant toute publication, pour garantir l’excellence et la fiabilité de chaque cours.',
      },
      {
        index: '02',
        title: 'Votre parcours médical, au même endroit',
        subtitle:
          'Cours universitaires, préparation aux ECOS, tutorat entre promotions, projets de recherche et stages cliniques : tout ce qui construit votre carrière, réuni sur MedHQ.',
      },
      {
        index: '03',
        title: 'Un parcours complet : théorie, pratique et QCM',
        subtitle:
          'Des cours magistraux, des démonstrations pratiques adaptées à chaque filière et des QCM progressifs pour tester vos connaissances et consolider vos acquis.',
      },
    ],
  },
  teachers: {
    tag: 'Espace Enseignants & Praticiens',
    title: 'Transmettez votre savoir, formez les médecins de demain.',
    desc: 'Partagez votre expérience en proposant des cours théoriques et pratiques, créez des séries de QCM et faites découvrir aux étudiants des opportunités de stage.',
    cta: 'Rejoindre l’équipe pédagogique',
    signIn: 'Déjà inscrit ? Se connecter',
  },
};

export const LANDING_STRINGS_AR: LandingTranslations = {
  hero: {
    title: 'الطب يُكتسب بالعلم، وتُصقل مهاراته بالممارسة.',
    titleParts: [
      'الطب يُكتسب بالعلم،',
      'وتُصقل مهاراته بالممارسة.',
      'الطب يُكتسب بالعلم،\nوتُصقل مهاراته بالممارسة.',
    ],
    subtitle:
      'تجمع MedHQ طلبة الطب والأساتذة في فضاء تعليمي تفاعلي يتيح لهم تطوير معارفهم، والتدرّب من خلال الأسئلة متعددة الخيارات، وتبادل الخبرات من أجل التقدّم معًا.',
    signUpStudent: 'التسجيل كطالب',
    signUpTeacher: 'التسجيل كأستاذ',
    haveAccount: 'لديك حساب بالفعل؟',
    signIn: 'تسجيل الدخول',
    imageAlt: 'واجهة MedHQ التعليمية على حاسوب محمول وهاتف ذكي',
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
    subtitle: 'منظومة متكاملة لدعم تكوينكم الطبي وتطوير مسيرتكم المهنية.',
    educationCta: 'ابدأ تكويني',
    careerCta: 'استكشف الفرص',
    education: {
      indexLabel: '01',
      title: 'التعليم',
      subtitle: 'تعلّم وتطوّر بفعالية',
      hoverDescription:
        'برامج تكوينية تجمع بين التعليم النظري والتطبيق العملي، وتتكيف مع المستوى الدراسي وتخصص كل طالب لتعزيز معارفه ومهاراته السريرية.',
      pointsHeading: 'تشمل برامجنا:',
      points: [
        {
          label: 'الدروس النظرية',
          description: 'محاضرات وملخصات وفق المعايير التعليمية المعتمدة.',
        },
        {
          label: 'التطبيقات السريرية',
          description: 'عروض توضيحية وتدريب على المهارات الطبية.',
        },
        {
          label: 'أسئلة QCM ومواضيع سابقة',
          description: 'تدريبات موقّتة مع تصحيحات مفصّلة.',
        },
        {
          label: 'الحالات السريرية وECOS',
          description: 'محاكاة عملية لتطوير المعارف والمهارات السريرية.',
        },
      ],
    },
    carriere: {
      indexLabel: '02',
      title: 'المسار المهني',
      subtitle: 'التربصات، البحث العلمي والتوجيه السريري',
      hoverDescription:
        'طوّروا مساركم الاستشفائي والأكاديمي من خلال فرص تتناسب مع طموحاتكم، وبمرافقة مهنيين وأساتذة ذوي خبرة.',
      pointsHeading: 'تشمل خدماتنا:',
      points: [
        {
          label: 'التربصات الاستشفائية',
          description: 'فرص للتدريب السريري لدى المؤسسات والأطباء الشركاء.',
        },
        {
          label: 'البحث العلمي',
          description: 'المشاركة في الدراسات السريرية ومذكرات التخرج والمشاريع الجامعية.',
        },
        {
          label: 'التوجيه السريري',
          description: 'الاستفادة من نصائح الأطباء والأساتذة لتحديد مساركم واختيار تخصصكم.',
        },
        {
          label: 'الشبكة الأكاديمية',
          description: 'الوصول إلى إعلانات موثوقة وفرص منتقاة.',
        },
      ],
    },
  },
  why: {
    title: 'ما يميز MedHQ',
    subtitle: 'راجع دروسك بمحتوى موثوق، أعدّه واعتمده مهنيّو الصحة.',
    showPoint: (n) => `عرض النقطة ${n}`,
    pillars: [
      {
        index: '01',
        title: 'اعتماد أكاديمي صارم',
        subtitle:
          'لا يُنشر أي ملف قبل مراجعته والتحقق منه بالوثائق الثبوتية، لضمان تميّز كل درس وموثوقيته.',
      },
      {
        index: '02',
        title: 'مسارك الطبي في مكان واحد',
        subtitle:
          'الدروس الجامعية، والتحضير لـ ECOS، والتوجيه بين الدفعات، والمشاريع البحثية، والتربصات السريرية: كل ما يبني مسيرتك المهنية، في MedHQ.',
      },
      {
        index: '03',
        title: 'مسار تعليمي متكامل: دروس نظرية، تطبيقات وأسئلة QCM',
        subtitle:
          'محاضرات نظرية، وشروحات تطبيقية حسب التخصص، وأسئلة اختيار من متعدد بمستويات متدرجة لاختبار معارفكم وترسيخ مكتسباتكم.',
      },
    ],
  },
  teachers: {
    tag: 'فضاء الأساتذة والممارسين',
    title: 'شاركوا خبرتكم وساهموا في تكوين أطباء المستقبل.',
    desc: 'ساهموا في تعليم طلبة الطب من خلال تقديم الدروس النظرية والتطبيقية، وإعداد مجموعات من أسئلة الاختيار المتعدد، وإتاحة فرص التدريب والتربص.',
    cta: 'الانضمام إلى هيئة التدريس',
    signIn: 'لديك حساب بالفعل؟ تسجيل الدخول',
  },
};
