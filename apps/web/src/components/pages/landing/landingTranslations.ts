import type { MedicalCategory } from '@/types';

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

export interface LandingTranslations {
  hero: {
    title: string;
    titleParts: [string, string, string];
    subtitle: string;
    ctaLearn: string;
    ctaDiscover: string;
  };
  categories: {
    titlePrefix: string;
    titleHighlight: string;
    subtitle: string;
    loading: string;
    empty: string;
    retry: string;
    modulesLabel: string;
    qcmLabel: string;
    viewCategory: string;
    modalNote: string;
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
    tag: string;
    title: string;
    step1Title: string;
    step1Desc: string;
    step2Title: string;
    step2Desc: string;
    step3Title: string;
    step3Desc: string;
  };
  opportunities: {
    title: string;
    subtitle: string;
    filterAll: string;
    filterInternship: string;
    filterJob: string;
    filterResearch: string;
    viewAll: string;
    apply: string;
    deadline: string;
    postOpportunity: string;
  };
  teachers: {
    tag: string;
    title: string;
    desc: string;
    cta: string;
    showcasePrefix: string;
    showcaseSuffix: string;
  };
  testimonials: {
    titlePrefix: string;
    titleSuffix: string;
  };
  cta: {
    title: string;
    subtitle: string;
    button: string;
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
    ctaLearn: 'Commencer à apprendre',
    ctaDiscover: 'Découvrir',
  },
  categories: {
    titlePrefix: 'Explorez les cours par catégorie ',
    titleHighlight: 'médicale ou spécialité',
    subtitle:
      'Sélectionnez une discipline pour consulter les modules disponibles et le volume de QCM d’entraînement.',
    loading: 'Chargement des spécialités médicales...',
    empty: 'Aucune spécialité disponible pour le moment.',
    retry: 'Réessayer',
    modulesLabel: 'Modules disponibles',
    qcmLabel: 'Banque de QCM',
    viewCategory: 'Consulter la spécialité',
    modalNote:
      'L’accès complet aux cours et QCM nécessite un compte vérifié et validé par notre équipe académique.',
  },
  services: {
    titleLine1: 'Deux services complémentaires',
    titleLine2: 'au cœur de MedHQ',
    subtitle:
      'Une approche intégrée pour votre formation médicale et votre évolution professionnelle',
    educationCta: 'Commencez ma formation',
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
          description:
            'participation à des études cliniques, mémoires et projets universitaires.',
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
    tag: 'Rigueur académique & clinique',
    title: 'Ce qui rend MedHQ différent',
    step1Title: 'Une validation académique rigoureuse',
    step1Desc:
      'Chaque profil est examiné et authentifié sur pièces justificatives avant toute publication, pour garantir l’excellence et la fiabilité de chaque cours.',
    step2Title: 'Votre parcours médical, au même endroit',
    step2Desc:
      'Cours universitaires, préparation aux ECOS, tutorat entre promotions, projets de recherche et stages cliniques : tout ce qui construit votre carrière, réuni sur MedHQ.',
    step3Title: 'Un parcours complet : théorie, pratique et QCM',
    step3Desc:
      'Des cours magistraux, des démonstrations pratiques adaptées à chaque filière et des QCM progressifs pour tester vos connaissances et consolider vos acquis.',
  },
  opportunities: {
    title: 'Opportunités académiques & cliniques',
    subtitle:
      'Stages, postes d’assistanat, bourses et appels à projets vérifiés pour étudiants et jeunes praticiens.',
    filterAll: 'Toutes',
    filterInternship: 'Stages & Internat',
    filterJob: 'Postes & Assistanat',
    filterResearch: 'Recherche & Bourses',
    viewAll: 'Voir toutes les opportunités',
    apply: 'Postuler',
    deadline: 'Date limite',
    postOpportunity: 'Publier une opportunité',
  },
  teachers: {
    tag: 'Espace Enseignants & Praticiens',
    title: 'Transmettez votre savoir, formez les médecins de demain.',
    desc: 'Partagez votre expérience en proposant des cours théoriques et pratiques, créez des séries de QCM et faites découvrir aux étudiants des opportunités de stage.',
    cta: 'Rejoindre l’équipe pédagogique',
    showcasePrefix: 'Des praticiens d’excellence ',
    showcaseSuffix: 'déjà engagés sur MedHQ',
  },
  testimonials: {
    titlePrefix: 'Retours de la communauté ',
    titleSuffix: 'étudiante et enseignante',
  },
  cta: {
    title: 'Rejoignez l’espace d’apprentissage de référence en médecine',
    subtitle:
      'Accédez dès maintenant aux cours structurés, aux séries de QCM d’entraînement et aux opportunités académiques.',
    button: 'Créer mon compte MedHQ',
  },
};

export const LANDING_STRINGS_AR: LandingTranslations = {
  hero: {
    title: 'الطب يُكتسب بالعلم، وتُصقل مهاراته بالممارسة.',
    titleParts: [
      'الطب يُكتسب بالعلم،',
      'وتُصقل مهاراته بالممارسة.',
      'الطب يُكتسب بالعلم، وتُصقل مهاراته بالممارسة.',
    ],
    subtitle:
      'تجمع MedHQ طلبة الطب والأساتذة في فضاء تعليمي تفاعلي يتيح لهم تطوير معارفهم، والتدرّب من خلال الأسئلة متعددة الخيارات، وتبادل الخبرات من أجل التقدّم معًا',
    ctaLearn: 'ابدأ التعلم الآن',
    ctaDiscover: 'اكتشف المنصة',
  },
  categories: {
    titlePrefix: 'استكشف الدورات حسب ',
    titleHighlight: 'التخصص أو الفئة الطبية',
    subtitle:
      'اختر تخصصاً للاطلاع على الوحدات التعليمية المتوفرة وبنك أسئلة التدريب التفاعلية المعتمدة.',
    loading: 'جاري تحميل التخصصات الطبية...',
    empty: 'لا توجد تخصصات متوفرة حالياً.',
    retry: 'إعادة المحاولة',
    modulesLabel: 'وحدات متوفرة',
    qcmLabel: 'أسئلة تدريبية',
    viewCategory: 'عرض التفاصيل',
    modalNote:
      'يتطلب الوصول الكامل إلى الدورات والأسئلة حساباً موثقاً من قبل الفريق الأكاديمي للجامعة.',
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
          label: 'دروس النظرية',
          description: ' محاضرات وملخصات وفق المعايير التعليمية المعتمدة.',
        },
        {
          label:  'تطبيقات سريرية:  .',
          description: 'عروض توضيحية وتدريب على المهارات الطبية .',
        },
        {
          label: '  أسئلة QCM ومواضيع سابقة',
          description: ' تدريبات موقّتة مع تصحيحات مفصّلة.',
        },
        {
          label: 'حالات السريرية وECOS',
          description: ' محاكاة عملية لتطوير المعارف والمهارات السريرية.',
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
          description: 'الوصول إلى إعلانات موثوقة وفرص منتقاة',
        },
      ],
    },
  },
  why: {
    tag: 'الدقة الأكاديمية والأثر السريري',
    title: 'ما يميز MedHQ',
    step1Title: 'اعتماد أكاديمي صارم',
    step1Desc:
      'لا يُنشر أي ملف قبل مراجعته والتحقق منه بالوثائق الثبوتية، لضمان تميّز كل درس وموثوقيته.',
    step2Title: 'مسارك الطبي في مكان واحد',
    step2Desc:
      'الدروس الجامعية، والتحضير لـ ECOS، والتوجيه بين الدفعات، والمشاريع البحثية، والتربصات السريرية: كل ما يبني مسيرتك المهنية، في MedHQ.',
    step3Title: 'مسار تعليمي متكامل: دروس نظرية، تطبيقات وأسئلة QCM',
    step3Desc:
      'محاضرات نظرية، وشروحات تطبيقية حسب التخصص، وأسئلة اختيار من متعدد بمستويات متدرجة لاختبار معارفكم وترسيخ مكتسباتكم',
  },
  opportunities: {
    title: 'الفرص الأكاديمية والسريرية',
    subtitle:
      'تربصات، وظائف مساعدين، منح ومشاريع بحثية موثوقة لطلاب الطب والأطباء المقيمين والشباب.',
    filterAll: 'الكل',
    filterInternship: 'تربصات وإقامة',
    filterJob: 'وظائف ومساعدين',
    filterResearch: 'أبحاث ومنح',
    viewAll: 'عرض كافة الفرص',
    apply: 'تقديم طلب',
    deadline: 'آخر أجل',
    postOpportunity: 'نشر فرصة',
  },
  teachers: {
    tag: 'فضاء الأساتذة والممارسين',
    title: 'شاركوا خبرتكم وساهموا في تكوين أطباء المستقبل.',
    desc: 'ساهموا في تعليم طلبة الطب من خلال تقديم الدروس النظرية والتطبيقية، وإعداد مجموعات من أسئلة الاختيار المتعدد، وإتاحة فرص التدريب والتربص',
    cta: 'الانضمام إلى هيئة التدريس',
    showcasePrefix: 'نخبة من الأطباء والأساتذة ',
    showcaseSuffix: 'المنضمين إلى MedHQ',
  },
  testimonials: {
    titlePrefix: 'آراء مجتمع ',
    titleSuffix: 'الطلاب والأساتذة',
  },
  cta: {
    title: 'انضم إلى المنصة الرائدة في تعليم وتطوير الطب',
    subtitle:
      'احصل الآن على دورات سريرية منظمة، وبنوك أسئلة تدريبية متكاملة، وفرص أكاديمية واعدة.',
    button: 'إنشاء حساب MedHQ مجاناً',
  },
};

const ARABIC_CATEGORIES_MAP: Record<string, { title: string; subtitle: string; description: string }> = {
  cardiologie: {
    title: 'أمراض القلب والأوعية الدموية',
    subtitle: 'تخصص سريري',
    description: 'قراءة تخطيط القلب الكهربائي (ECG)، والتكفل بالمتلازمات التاجية، واعتلال الصمامات وحالات سريرية تدرجية.',
  },
  neurologie: {
    title: 'طب الأعصاب السريري',
    subtitle: 'تخصص سريري',
    description: 'السيميولوجيا العصبية، طوارئ الأوعية الدماغية، التصوير الدماغي والاستدلال التشخيصي المتقدم.',
  },
  pharmacologie: {
    title: 'علم الأدوية والعلاج',
    subtitle: 'العلوم الصيدلانية',
    description: 'آليات التأثير، التداخلات الدوائية، الجرعات الاستشفائية وبروتوكولات الوصفات الطبية الدقيقة.',
  },
  'urgences-reanimation': {
    title: 'طب الطوارئ والإنعاش',
    subtitle: 'العناية المركزة',
    description: 'أشجار اتخاذ القرار في الحالات الحادة، غازات الدم، الديناميكا الدموية ومحاكاة المناوبات المستعجلة.',
  },
  pediatrie: {
    title: 'طب الأطفال وحديثي الولادة',
    subtitle: 'تخصص سريري',
    description: 'تطور ونمو الطفل، الأمراض المعدية لدى الأطفال والإجراءات الفورية في الحالات المستعجلة.',
  },
  pneumologie: {
    title: 'أمراض الصدر والجهاز التنفسي',
    subtitle: 'تخصص سريري',
    description: 'الفحوص الوظيفية التنفسية، القصور التنفسي الحاد، الربو ومرض الانسداد الرئوي المزمن.',
  },
  'imagerie-medicale': {
    title: 'التصوير الطبي والأشعة',
    subtitle: 'التشخيص السريري',
    description: 'القراءة المنهجية للأشعة السينية للصدر، والأشعة المقطعية والرنين المغناطيسي المدمج في الملفات السريرية.',
  },
};

export function localizeCategories(categories: MedicalCategory[], isAr: boolean): MedicalCategory[] {
  if (!isAr) return categories;
  return categories.map((cat) => {
    const translation = ARABIC_CATEGORIES_MAP[cat.slug];
    if (!translation) return cat;
    return {
      ...cat,
      title: translation.title,
      subtitle: translation.subtitle,
      description: translation.description,
    };
  });
}
