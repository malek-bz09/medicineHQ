import type { MedicalCategory, Opportunity, ServicePillar, Testimonial } from '@/types';

export interface LandingTranslations {
  hero: {
    badge: string;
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
    tabEducation: string;
    tabCareer: string;
    ctaExploreCourses: string;
    ctaOpportunities: string;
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
    badge: 'Plateforme universitaire · Étudiants & Enseignants en médecine',
    title: 'Apprenez. Pratiquez. Partagez votre savoir.',
    titleParts: ['Apprenez.', 'Pratiquez.', 'Partagez votre savoir.'],
    subtitle:
      'MedHQ réunit étudiants et enseignants en médecine : apprenez par la pratique, entraînez-vous avec les QCM, et partagez votre expertise.',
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
    tabEducation: 'Formation Médicale',
    tabCareer: 'Carrière & Opportunités',
    ctaExploreCourses: 'Explorer les modules',
    ctaOpportunities: 'Consulter les opportunités',
  },
  why: {
    tag: 'Rigueur académique & clinique',
    title: 'Ce qui rend MedHQ différent',
    step1Title: 'Pédagogie médicale duale',
    step1Desc:
      'Une articulation rigoureuse entre fondements théoriques et démonstrations pratiques adaptées au niveau de chaque promotion.',
    step2Title: 'Validation par des pairs hospitalo-universitaires',
    step2Desc:
      'Chaque ressource, cas clinique et série de QCM est revue et certifiée par des enseignants hospitalo-universitaires en exercice.',
    step3Title: 'Écosystème académique complet',
    step3Desc:
      'De la préparation des examens facultaires jusqu’à la candidature à des stages cliniques et opportunités de recherche.',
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
    title: 'Partagez votre expertise médicale auprès de la prochaine génération',
    desc: 'Créez des cours théoriques et pratiques, concevez des séries de QCM d’entraînement et diffusez vos opportunités de stage auprès d’étudiants motivés.',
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
    badge: 'منصة جامعية · لطلاب وأساتذة الطب',
    title: 'تعلّم. تدرّب. وشارك معارفك الطبية.',
    titleParts: ['تعلّم.', 'تدرّب.', 'وشارك معارفك الطبية.'],
    subtitle:
      'تجمع MedHQ بين طلاب الطب وأساتذته: تعلّم بالممارسة السريرية، وتدرّب مع بنك أسئلة QCM التفاعلي، وشارك خبراتك الأكاديمية.',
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
    tabEducation: 'التعليم الطبي',
    tabCareer: 'المسار المهني والفرص',
    ctaExploreCourses: 'استكشف الوحدات التعليمية',
    ctaOpportunities: 'تصفح الفرص المتاحة',
  },
  why: {
    tag: 'الدقة الأكاديمية والأثر السريري',
    title: 'ما يميز MedHQ',
    step1Title: 'بيداغوجيا طبية مزدوجة',
    step1Desc:
      'ربط منهجي دقيق بين الأسس النظرية والعروض السريرية التطبيقية الملائمة لمستوى كل دفعة جامعية.',
    step2Title: 'تدقيق ومراجعة من أساتذة استشفائيين',
    step2Desc:
      'كل محتوى تدريبي وحالة سريرية وبنك أسئلة مراجعة يخضع لتدقيق أساتذة استشفائيين ممارسين ومعتمدين.',
    step3Title: 'منظومة أكاديمية متكاملة',
    step3Desc:
      'من التحضير للامتحانات الجامعية وحتى التقدم للتربصات السريرية والوظائف والمشاريع البحثية المرموقة.',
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
    title: 'شارك خبرتك الطبية الأكاديمية مع أطباء الغد',
    desc: 'أنشئ دورات نظرية وتطبيقية تفاعلية، وصمم بنوك أسئلة تدريبية، وانشر فرص التربص الميداني للطلاب الطموحين.',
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

export function localizeServices(services: ServicePillar[], isAr: boolean): ServicePillar[] {
  if (!isAr) return services;
  return services.map((s) => {
    if (s.slug === 'education') {
      return {
        ...s,
        title: 'التعليم الطبي',
        subtitle: 'تعلّم وتدرّب بمنهجية سريرية دقيقة',
        description:
          'تتمحور الدورات حول جانبين متكاملين — نظري وعملي — مع عروض توضيحية موجهة بدقة حسب سنة وتخصص الطلاب.',
      };
    }
    if (s.slug === 'carriere') {
      return {
        ...s,
        title: 'المسار المهني',
        subtitle: 'انطلق في مسارك الاستشفائي الجامعي بثقة',
        description:
          'استفد من شبكة حصرية من الفرص الموثوقة: تربصات سريرية متميزة، مناصب إقامة ومساعدين، مشاريع بحثية ومنح أكاديمية.',
      };
    }
    return s;
  });
}
