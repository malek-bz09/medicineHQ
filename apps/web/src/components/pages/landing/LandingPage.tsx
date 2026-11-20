'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { useNavigate } from '@/i18n/navigation';
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  BriefcaseMedical,
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  MapPin,
  Plus,
  Quote,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import { resolveAssetUrl } from '@/assets/media';
import { Footer, Navbar, PageContainer } from '@/components/layout';
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  GravityStarsBackground,
  MedicalCategoryIcon,
  Modal,
  Spinner,
  Tabs,
} from '@/components/ui';
import { useAuthModal } from '@/context/AuthModalContext';
import { useAuth } from '@/hooks/useAuth';
import { landingService } from '@/services/landingService';
import type {
  JoinedTeacher,
  MedicalCategory,
  Opportunity,
  ServicePillar,
  Testimonial,
} from '@/types';
import { OpportunityModal } from './OpportunityModal';
import {
  LANDING_STRINGS_AR,
  LANDING_STRINGS_FR,
  localizeCategories,
  localizeServices,
} from './landingTranslations';

const OPPORTUNITY_TYPE_LABELS_FR: Record<Opportunity['type'], string> = {
  stage: 'Stage clinique',
  recherche: 'Recherche',
  mentorat: 'Tutorat & ECOS',
  congres: 'Congrès',
};

const OPPORTUNITY_TYPE_LABELS_AR: Record<Opportunity['type'], string> = {
  stage: 'تربص سريري',
  recherche: 'بحث علمي',
  mentorat: 'تأطير وتدريب',
  congres: 'مؤتمر طبي',
};

const SPECIAL_PILLARS_FR: Array<{
  index: string;
  title: string;
  subtitle: string;
  icon: typeof Stethoscope;
}> = [
  {
    index: '01',
    title: 'Parcours théorique, pratique & QCM progressifs',
    subtitle:
      'Cours magistraux validés, démonstrations pratiques ciblées par filière et séries de QCM chronométrées avec corrections argumentées pour ancrer chaque notion clinique.',
    icon: Stethoscope,
  },
  {
    index: '02',
    title: 'Validation académique & enseignants vérifiés',
    subtitle:
      'Chaque profil étudiant et praticien hospitalo-universitaire est vérifié sur justificatif avant publication, garantissant des cours fiables et un encadrement sérieux.',
    icon: ShieldCheck,
  },
  {
    index: '03',
    title: 'Tout-en-un : révisions & opportunités hospitalières',
    subtitle:
      'Retrouvez vos modules universitaires, la préparation aux ECOS, le tutorat entre promotions, les projets de recherche et les stages cliniques sur une seule plateforme.',
    icon: Building2,
  },
];

const SPECIAL_PILLARS_AR: Array<{
  index: string;
  title: string;
  subtitle: string;
  icon: typeof Stethoscope;
}> = [
  {
    index: '01',
    title: 'مسارات نظرية، عملية وبنوك أسئلة تصاعدية',
    subtitle:
      'دورات أكاديمية معتمدة، عروض توضيحية سريرية موجهة وبنوك أسئلة موقوتة بتصحيح تحليلي دقيق لترسيخ المفاهيم.',
    icon: Stethoscope,
  },
  {
    index: '02',
    title: 'اعتماد أكاديمي وأساتذة جامعيون موثقون',
    subtitle:
      'يتم التحقق من كل حساب طالب أو أستاذ استشفائي بالوثائق الرسمية، مما يضمن مصداقية المحتوى والتأطير.',
    icon: ShieldCheck,
  },
  {
    index: '03',
    title: 'منصة شاملة: مراجعات وفرص استشفائية',
    subtitle:
      'اجمع بين مقرراتك الجامعية، التحضير للامتحانات السريرية، مشاريع البحث، وتربصات المستشفيات في مكان واحد.',
    icon: Building2,
  },
];

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, status } = useAuth();
  const { openAuthModal } = useAuthModal();
  const prefersReducedMotion = useReducedMotion();
  const locale = useLocale();
  const isAr = locale === 'ar';
  const t = isAr ? LANDING_STRINGS_AR : LANDING_STRINGS_FR;
  const specialPillars = isAr ? SPECIAL_PILLARS_AR : SPECIAL_PILLARS_FR;
  const opportunityTypeLabels = isAr ? OPPORTUNITY_TYPE_LABELS_AR : OPPORTUNITY_TYPE_LABELS_FR;

  const [categories, setCategories] = useState<MedicalCategory[]>([]);
  const [services, setServices] = useState<ServicePillar[]>([]);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [joinedTeachers, setJoinedTeachers] = useState<JoinedTeacher[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeServiceTab, setActiveServiceTab] = useState<'education' | 'carriere'>('education');
  const [virtualWhyStep, setVirtualWhyStep] = useState<number>(0);
  const [isWhyPaused, setIsWhyPaused] = useState<boolean>(false);
  const [selectedCategory, setSelectedCategory] = useState<MedicalCategory | null>(null);
  const [selectedOpportunity, setSelectedOpportunity] = useState<Opportunity | null>(null);
  const [isAddOpportunityOpen, setIsAddOpportunityOpen] = useState(false);

  const whyDragStartXRef = useRef<number | null>(null);
  const totalWhy = specialPillars.length;
  const activeWhyIndex = ((virtualWhyStep % totalWhy) + totalWhy) % totalWhy;

  useEffect(() => {
    if (prefersReducedMotion || isWhyPaused) return;
    const timer = window.setInterval(() => {
      setVirtualWhyStep((prev) => prev + 1);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [prefersReducedMotion, isWhyPaused]);

  const prevWhySlide = () => setVirtualWhyStep((prev) => prev - 1);
  const nextWhySlide = () => setVirtualWhyStep((prev) => prev + 1);
  const goToWhyIndex = (targetIdx: number) => {
    const diff = (targetIdx - activeWhyIndex + totalWhy) % totalWhy;
    if (diff === 0) return;
    setVirtualWhyStep((prev) => prev + (diff === 2 ? -1 : diff));
  };

  const carouselRef = useRef<HTMLDivElement>(null);
  const teachersCarouselRef = useRef<HTMLDivElement>(null);
  const testimonialsMobileRef = useRef<HTMLDivElement>(null);
  const isTestimonialsPausedRef = useRef(false);
  const resumeTestimonialsTimerRef = useRef<number | null>(null);

  const pauseTestimonialsAutoScroll = () => {
    isTestimonialsPausedRef.current = true;
    if (resumeTestimonialsTimerRef.current) {
      window.clearTimeout(resumeTestimonialsTimerRef.current);
      resumeTestimonialsTimerRef.current = null;
    }
  };

  const resumeTestimonialsAutoScroll = () => {
    if (resumeTestimonialsTimerRef.current) {
      window.clearTimeout(resumeTestimonialsTimerRef.current);
    }
    resumeTestimonialsTimerRef.current = window.setTimeout(() => {
      isTestimonialsPausedRef.current = false;
    }, 2400);
  };

  useEffect(() => {
    if (prefersReducedMotion || testimonials.length <= 1) return;
    const container = testimonialsMobileRef.current;
    if (!container) return;

    let activeIndex = 0;
    const intervalId = window.setInterval(() => {
      if (isTestimonialsPausedRef.current) return;
      const cards = container.querySelectorAll<HTMLElement>('[data-testimonial-card="true"]');
      if (cards.length <= 1) return;
      activeIndex = (activeIndex + 1) % cards.length;
      const targetCard = cards[activeIndex];
      if (!targetCard) return;

      const centeredLeft =
        activeIndex === 0
          ? 0
          : targetCard.offsetLeft - (container.clientWidth - targetCard.clientWidth) / 2;

      container.scrollTo({
        left: Math.max(0, centeredLeft),
        behavior: 'smooth',
      });
    }, 3000);

    return () => {
      window.clearInterval(intervalId);
      if (resumeTestimonialsTimerRef.current) {
        window.clearTimeout(resumeTestimonialsTimerRef.current);
      }
    };
  }, [prefersReducedMotion, testimonials.length]);

  const scrollCategories = (direction: 'left' | 'right') => {
    const container = carouselRef.current;
    if (!container) return;
    const distance = Math.max(260, Math.round(container.clientWidth * 0.55));
    container.scrollBy({
      left: direction === 'left' ? -distance : distance,
      behavior: 'smooth',
    });
  };

  const scrollTeachers = (direction: 'left' | 'right') => {
    const container = teachersCarouselRef.current;
    if (!container) return;
    const distance = Math.max(240, Math.round(container.clientWidth * 0.55));
    container.scrollBy({
      left: direction === 'left' ? -distance : distance,
      behavior: 'smooth',
    });
  };

  const fetchLandingData = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [cats, srvs, opps, teachers, tests] = await Promise.all([
        landingService.getCategories(),
        landingService.getServicePillars(),
        landingService.getOpportunities(),
        landingService.getJoinedTeachers(),
        landingService.getTestimonials(),
      ]);
      setCategories(cats);
      setServices(srvs);
      setOpportunities(opps);
      setJoinedTeachers(teachers);
      setTestimonials(tests);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Impossible de charger les données de la plateforme.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchLandingData();
  }, [fetchLandingData]);

  const handleStartLearning = () => {
    if (user && status === 'approved') {
      navigate('/learn');
    } else if (user) {
      navigate('/onboarding');
    } else {
      openAuthModal('signup', 'student');
    }
  };

  const handleDiscover = () => {
    const el = document.getElementById('opportunites');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const displayedCategories = localizeCategories(categories, isAr);
  const displayedServices = localizeServices(services, isAr);

  const activeService =
    displayedServices.find((s) => s.slug === activeServiceTab) || displayedServices[0];

  return (
    <div className="min-h-screen flex flex-col bg-surface-canvas">
      <Navbar />

      <main className="flex-1">
        {/* 1. HERO SECTION */}
        <section className="relative pt-0 px-[var(--space-3)] sm:px-[var(--space-4)] lg:px-[var(--space-5)] pb-[var(--space-6)] sm:pb-[var(--space-8)]">
          <div className="relative w-full rounded-[var(--radius-xl)] overflow-hidden border border-line-subtle shadow-[var(--shadow-soft)] min-h-[360px] sm:min-h-[395px] lg:min-h-[435px] flex items-end bg-surface-deep">
            <img
              src={resolveAssetUrl('/src/assets/images/hero_medical_learning_1794661804008.jpg')}
              alt="Étudiants en médecine analysant des clichés d'imagerie médicale"
              loading="eager"
              decoding="async"
              fetchPriority="high"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
            {/* Contrast Filter in Brand Navy (#1D4077) */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-brand-navy/92 via-brand-navy/75 to-brand-navy/40"
            />

            <div className="relative z-10 mx-auto w-full max-w-[var(--container-max)] px-[var(--space-4)] sm:px-[var(--space-6)] lg:px-[var(--space-8)] pt-[var(--space-8)] pb-[var(--space-6)] sm:pb-[var(--space-8)] lg:pb-[var(--space-10)]">
              <div className="max-w-3xl">
                <div className="inline-flex items-center max-w-full rounded-[var(--radius-full)] bg-surface-primary/14 backdrop-blur-md border border-brand-sky/35 px-[var(--space-3)] sm:px-[var(--space-4)] py-1.5 shadow-[var(--shadow-layer)] mb-[var(--space-3)] sm:mb-[var(--space-4)]">
                  <p className="text-xs sm:text-sm font-semibold text-ink-inverse tracking-wide leading-snug">
                    {t.hero.badge}
                  </p>
                </div>

                <h1 className="text-hero font-extrabold text-ink-inverse leading-[1.12] tracking-tight">
                  {t.hero.title}
                </h1>

                <p className="mt-[var(--space-3)] sm:mt-[var(--space-4)] text-sm sm:text-lg text-ink-inverse leading-relaxed max-w-2xl">
                  {t.hero.subtitle}
                </p>

                <div className="mt-[var(--space-5)] sm:mt-[var(--space-6)] flex flex-wrap items-center gap-[var(--space-3)]">
                  <Button
                    variant="inverse"
                    size="md"
                    rightIcon={<ArrowRight className={`h-4 w-4 ${isAr ? 'rotate-180' : ''}`} />}
                    onClick={handleStartLearning}
                    className="origami-grad-light !text-brand-navy hover:opacity-95 !border-transparent shadow-[var(--shadow-layer)] sm:!min-h-[48px] sm:!px-[var(--space-6)] sm:text-base"
                  >
                    {t.hero.ctaLearn}
                  </Button>
                  <Button
                    variant="outline"
                    size="md"
                    className="!bg-surface-primary/10 !text-ink-inverse !border-brand-sky/50 hover:!bg-surface-primary/20 sm:!min-h-[48px] sm:!px-[var(--space-6)] sm:text-base"
                    onClick={handleDiscover}
                  >
                    {t.hero.ctaDiscover}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. MEDICAL CATEGORIES & SPECIALTIES SECTION */}
        <section
          id="categories"
          className="relative scroll-mt-[80px] pt-[var(--space-6)] sm:pt-[var(--space-8)] pb-[var(--space-12)] sm:pb-[var(--space-16)] overflow-hidden"
        >
          <PageContainer className="relative z-10">
            <div className="max-w-2xl mb-[var(--space-8)]">
              <h2 className="text-2xl sm:text-3xl font-bold leading-snug">
                <span className="text-ink-primary">{t.categories.titlePrefix}</span>
                <span className="text-ink-muted font-medium">{t.categories.titleHighlight}</span>
              </h2>
              <p className="mt-[var(--space-2)] text-base text-ink-secondary">
                {t.categories.subtitle}
              </p>
            </div>

            {isLoading ? (
              <div className="py-[var(--space-12)] flex flex-col items-center justify-center gap-[var(--space-3)]">
                <Spinner size="lg" />
                <p className="text-sm text-ink-muted">
                  {t.categories.loading}
                </p>
              </div>
            ) : loadError ? (
              <Alert
                variant="danger"
                title={isAr ? 'تعذر التحميل' : 'Chargement interrompu'}
                action={
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<RefreshCw className="h-4 w-4" />}
                    onClick={() => void fetchLandingData()}
                  >
                    {t.categories.retry}
                  </Button>
                }
              >
                {loadError}
              </Alert>
            ) : displayedCategories.length === 0 ? (
              <Card variant="layered" padding="lg" className="text-center">
                <p className="text-base font-semibold text-ink-primary">
                  {t.categories.empty}
                </p>
              </Card>
            ) : (
              <div className="flex flex-col gap-[var(--space-4)]">
                {/* Edge-blur Carousel Viewport */}
                <div className="relative -mx-[var(--space-4)] sm:-mx-[var(--space-6)] lg:-mx-[var(--space-8)] overflow-hidden">
                  {/* Left & Right Blurry Edge Overlays */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 z-20 w-12 sm:w-24 backdrop-blur-md bg-surface-canvas/20 carousel-blur-left"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 right-0 z-20 w-12 sm:w-24 backdrop-blur-md bg-surface-canvas/20 carousel-blur-right"
                  />

                  <div
                    ref={carouselRef}
                    className="no-scrollbar flex items-stretch gap-[var(--space-4)] overflow-x-auto scroll-smooth snap-x snap-mandatory py-[var(--space-2)] px-[var(--space-10)] sm:px-[var(--space-16)]"
                    role="region"
                    aria-label={t.categories.titlePrefix}
                  >
                    {displayedCategories.map((cat) => (
                      <Card
                        key={cat.id}
                        variant="interactive"
                        padding="none"
                        onClick={() => setSelectedCategory(cat)}
                        className="group relative overflow-hidden flex flex-col justify-between w-[215px] sm:w-[235px] min-h-[296px] shrink-0 snap-start cursor-pointer !bg-brand-sky/20 border-brand-sky/45 hover:border-brand-azure"
                      >
                        {cat.imageUrl && (
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-300 ease-out"
                          >
                            <img
                              src={resolveAssetUrl(cat.imageUrl)}
                              alt=""
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover scale-105 group-hover:scale-100 group-focus-within:scale-100 transition-transform duration-500 ease-out"
                            />
                            <div className="absolute inset-0 bg-brand-navy/65" />
                            <div className="absolute inset-0 bg-gradient-to-t from-surface-deepest/90 via-brand-navy/60 to-brand-azure/45" />
                          </div>
                        )}

                        <div className="relative z-10 p-[var(--space-5)] flex flex-col h-full justify-between gap-[var(--space-4)]">
                          <div>
                            <p className="text-xs font-medium mb-[var(--space-1)] text-brand-navy/80 group-hover:text-brand-sky group-focus-within:text-brand-sky origami-transition">
                              {cat.subtitle}
                            </p>
                            <h3 className="text-lg font-bold leading-snug text-brand-navy group-hover:text-ink-inverse group-focus-within:text-ink-inverse origami-transition">
                              {cat.title}
                            </h3>

                            {/* Unhovered Medical Icon <-> Hovered Description */}
                            <div className="relative mt-[var(--space-4)] min-h-[84px]">
                              <div className="flex items-start text-brand-navy/85 opacity-100 group-hover:opacity-0 group-focus-within:opacity-0 transition-opacity duration-200 ease-out pointer-events-none">
                                <MedicalCategoryIcon
                                  slug={cat.slug}
                                  title={cat.title}
                                  size={48}
                                />
                              </div>
                              <p className="absolute inset-0 text-xs leading-relaxed text-ink-inverse-muted opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:translate-y-0 transition-all duration-300 ease-out">
                                {cat.description}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-[var(--space-2)] pt-[var(--space-3)] border-t border-brand-navy/15 group-hover:border-brand-sky/25 group-focus-within:border-brand-sky/25 origami-transition">
                            <div className="flex items-center gap-[var(--space-1)] text-xs font-medium tabular-nums text-brand-navy/85 group-hover:text-ink-inverse-muted group-focus-within:text-ink-inverse-muted origami-transition">
                              <span>{cat.courseCount} {isAr ? 'دورات' : 'cours'}</span>
                              <span aria-hidden="true">·</span>
                              <span>{cat.qcmCount} {isAr ? 'أسئلة QCM' : 'QCM'}</span>
                            </div>

                            <Button
                              variant="ghost"
                              size="sm"
                              aria-label={isAr ? `استكشاف ${cat.title}` : `Découvrir ${cat.title}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedCategory(cat);
                              }}
                              className="!px-1 !min-h-[36px] !bg-transparent !border-0 hover:!bg-transparent shadow-none !text-brand-navy group-hover:!text-ink-inverse group-focus-within:!text-ink-inverse origami-transition"
                            >
                              <ArrowRight className={`h-5 w-5 ${isAr ? 'rotate-180' : ''}`} strokeWidth={1.75} />
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>

                {/* Carousel Controls */}
                <div className="flex items-center justify-center gap-[var(--space-3)]">
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label="Catégories précédentes"
                    onClick={() => scrollCategories('left')}
                    className="!px-2 !bg-transparent hover:!bg-transparent !text-brand-navy hover:!text-brand-azure"
                  >
                    <ChevronLeft className="h-5 w-5" strokeWidth={1.75} />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label="Catégories suivantes"
                    onClick={() => scrollCategories('right')}
                    className="!px-2 !bg-transparent hover:!bg-transparent !text-brand-navy hover:!text-brand-azure"
                  >
                    <ChevronRight className="h-5 w-5" strokeWidth={1.75} />
                  </Button>
                </div>
              </div>
            )}
          </PageContainer>
        </section>

        {/* 3. SERVICES SECTION: ÉDUCATION & CARRIÈRE */}
        <section
          id="services"
          className="relative scroll-mt-[80px] py-[var(--space-12)] sm:py-[var(--space-16)] bg-surface-primary border-y border-line-subtle overflow-hidden"
        >
          <PageContainer className="relative z-10">
            <div className="text-center max-w-2xl mx-auto mb-[var(--space-6)] md:mb-[var(--space-10)]">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-ink-primary leading-tight">
                {t.services.titleLine1}
                <br className="hidden sm:inline" />{' '}
                <span className="text-ink-muted font-medium">{t.services.titleLine2}</span>
              </h2>
              <p className="mt-[var(--space-2)] text-sm sm:text-base text-ink-secondary">
                {isAr
                  ? 'منظومة متكاملة مكرسة لتعليمك الطبي وتطوير مسارك السريري.'
                  : 'Une architecture dédiée à votre formation médicale et à l’évolution de votre carrière clinique.'}
              </p>

              <div className="mt-[var(--space-4)] md:mt-[var(--space-6)] flex justify-center">
                <Tabs
                  activeId={activeServiceTab}
                  onChange={(id) => setActiveServiceTab(id as 'education' | 'carriere')}
                  items={[
                    {
                      id: 'education',
                      label: t.services.tabEducation,
                      icon: <GraduationCap className="h-4 w-4" strokeWidth={1.75} />,
                    },
                    {
                      id: 'carriere',
                      label: t.services.tabCareer,
                      icon: <BriefcaseMedical className="h-4 w-4" strokeWidth={1.75} />,
                    },
                  ]}
                />
              </div>
            </div>

            {activeService ? (
              (() => {
                const isCarriere = activeService.slug === 'carriere';
                const serviceImage = resolveAssetUrl(
                  activeService.imageUrl ||
                    '/src/assets/images/showcase_med_collaboration_1794661804729.jpg'
                );
                const serviceAlt =
                  activeService.imageAlt ||
                  'Collaboration entre enseignants et étudiants en médecine sur MedHQ';
                const servicePoints =
                  activeService.points && activeService.points.length > 0
                    ? activeService.points
                    : activeService.highlights.map((text, index) => ({
                        title: `Point clé 0${index + 1}`,
                        description: text,
                      }));
                return (
                  <LayoutGroup id="services-harmonized-showcase">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-[var(--space-5)] lg:gap-[var(--space-8)] items-stretch">
                      {/* EXPLANATION + CTA COLUMN (Left on Éducation, swipes Right on Carrière) */}
                      <motion.div
                        key="services-explanation-col"
                        layout={!prefersReducedMotion}
                        transition={
                          prefersReducedMotion
                            ? { duration: 0 }
                            : {
                                layout: {
                                  duration: 0.55,
                                  ease: [0.22, 1, 0.36, 1],
                                },
                              }
                        }
                        className={[
                          'order-2 lg:col-span-4 flex flex-col justify-between gap-[var(--space-4)] lg:py-[var(--space-2)] min-w-0',
                          isCarriere ? 'lg:order-3' : 'lg:order-1',
                        ].join(' ')}
                      >
                        <AnimatePresence mode="wait" initial={false}>
                          <motion.div
                            key={activeService.slug}
                            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
                            transition={{ duration: prefersReducedMotion ? 0 : 0.25 }}
                            className="flex flex-col justify-between h-full gap-[var(--space-4)] lg:gap-[var(--space-6)]"
                          >
                            <div>
                              <span className="text-xs font-bold font-[var(--font-mono)] tracking-wide text-brand-azure uppercase">
                                {activeService.indexLabel} · {activeService.title}
                              </span>
                              <h3 className="mt-1 text-lg sm:text-xl lg:text-2xl font-bold text-ink-primary leading-snug">
                                {activeService.subtitle}
                              </h3>
                              <p className="mt-[var(--space-2)] lg:mt-[var(--space-3)] text-xs sm:text-sm lg:text-base text-ink-secondary leading-relaxed">
                                {activeService.description}
                              </p>
                            </div>

                            <div className="pt-[var(--space-3)] lg:pt-[var(--space-4)] border-t border-line-subtle flex flex-col items-start gap-[var(--space-3)]">
                              <p className="hidden lg:block text-xs text-ink-muted leading-relaxed">
                                {isCarriere
                                  ? (isAr
                                      ? 'استفد من الفرص الموثوقة المنشورة من قبل كليات الطب والأطباء الشركاء.'
                                      : 'Accédez aux offres vérifiées publiées par nos facultés et praticiens partenaires.')
                                  : (isAr
                                      ? 'احصل على دورات نظرية وتطبيقية وبنوك أسئلة QCM مصححة بالتفصيل.'
                                      : 'Accédez aux cours théoriques, démonstrations pratiques et banques de QCM corrigés.')}
                              </p>
                              <Button
                                variant="primary"
                                size="md"
                                rightIcon={<ArrowRight className={`h-4 w-4 ${isAr ? 'rotate-180' : ''}`} />}
                                onClick={() => {
                                  if (isCarriere) {
                                    const el = document.getElementById('opportunites');
                                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                                  } else {
                                    handleStartLearning();
                                  }
                                }}
                                className="w-full sm:w-auto lg:w-full"
                              >
                                {isCarriere
                                  ? (isAr ? 'استكشف الفرص المتاحة' : 'Explorer les opportunités de carrière')
                                  : (isAr ? 'ابدأ التعلم الآن' : 'Commencer ma formation')}
                              </Button>
                            </div>
                          </motion.div>
                        </AnimatePresence>
                      </motion.div>

                      {/* MIDDLE COLUMN ON PC (FIRST ON MOBILE): Centered Rounded Picture Frame */}
                      <div className="order-1 lg:order-2 lg:col-span-4 flex">
                        <div className="relative w-full rounded-[var(--radius-xl)] overflow-hidden border border-line-subtle bg-surface-secondary shadow-[var(--shadow-soft)] h-[144px] sm:h-[200px] lg:h-full lg:min-h-[380px]">
                          <AnimatePresence mode="wait" initial={false}>
                            <motion.img
                              key={activeService.slug}
                              src={serviceImage}
                              alt={serviceAlt}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 1.03 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.99 }}
                              transition={{
                                duration: prefersReducedMotion ? 0 : 0.32,
                                ease: [0.22, 1, 0.36, 1],
                              }}
                              className="h-full w-full object-cover object-[center_30%]"
                            />
                          </AnimatePresence>
                        </div>
                      </div>

                      {/* CHECK-MARKED POINTS COLUMN (Right on Éducation, swipes Left on Carrière) */}
                      <motion.div
                        key="services-points-col"
                        layout={!prefersReducedMotion}
                        transition={
                          prefersReducedMotion
                            ? { duration: 0 }
                            : {
                                layout: {
                                  duration: 0.55,
                                  ease: [0.22, 1, 0.36, 1],
                                },
                              }
                        }
                        className={[
                          'order-3 lg:col-span-4 flex flex-col justify-center lg:py-[var(--space-2)] min-w-0',
                          isCarriere ? 'lg:order-1' : 'lg:order-3',
                        ].join(' ')}
                      >
                        <AnimatePresence mode="wait" initial={false}>
                          <motion.ul
                            key={activeService.slug}
                            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
                            transition={{ duration: prefersReducedMotion ? 0 : 0.25 }}
                            className="grid grid-cols-2 lg:grid-cols-1 gap-x-[var(--space-3)] gap-y-[var(--space-3)] lg:gap-[var(--space-4)]"
                          >
                            {servicePoints.map((point) => (
                              <li key={point.title} className="flex items-start gap-[var(--space-2)] min-w-0">
                                <Check
                                  className="mt-0.5 h-4 w-4 shrink-0 text-brand-azure"
                                  strokeWidth={2}
                                  aria-hidden="true"
                                />
                                <div className="min-w-0">
                                  <h4 className="text-xs sm:text-sm font-bold text-ink-primary leading-snug">
                                    {point.title}
                                  </h4>
                                  <p className="mt-0.5 text-[11px] sm:text-xs text-ink-muted leading-relaxed">
                                    {point.description}
                                  </p>
                                </div>
                              </li>
                            ))}
                          </motion.ul>
                        </AnimatePresence>
                      </motion.div>
                    </div>
                  </LayoutGroup>
                );
              })()
            ) : (
              <Card variant="layered" padding="lg" className="flex items-center justify-center py-[var(--space-12)]">
                <Spinner />
              </Card>
            )}
          </PageContainer>
        </section>

        {/* 4. PROMOTIONAL SECTION: WHAT MAKES MEDHQ DIFFERENT (3-Card Auto-Swiping Carousel) */}
        <section className="relative py-[var(--space-12)] sm:py-[var(--space-16)] origami-grad-light overflow-hidden">
          <PageContainer className="relative z-10">
            <div className="text-center max-w-2xl mx-auto mb-[var(--space-8)] lg:mb-[var(--space-10)]">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-brand-navy">
                {t.why.title}
              </h2>
              <p className="mt-[var(--space-2)] text-sm sm:text-base text-brand-navy/85">
                {isAr
                  ? 'مُصممة خصيصاً للمسار الأكاديمي الطبي، بدون محتوى غير موثق.'
                  : 'Conçu spécifiquement pour le cursus médical, sans contenu non vérifié.'}
              </p>
            </div>

            <div
              className="relative mx-auto w-full max-w-[910px]"
              onMouseEnter={() => setIsWhyPaused(true)}
              onMouseLeave={() => setIsWhyPaused(false)}
              onPointerDown={(e) => {
                whyDragStartXRef.current = e.clientX;
              }}
              onPointerUp={(e) => {
                if (whyDragStartXRef.current === null) return;
                const delta = e.clientX - whyDragStartXRef.current;
                whyDragStartXRef.current = null;
                if (delta > 36) prevWhySlide();
                else if (delta < -36) nextWhySlide();
              }}
              role="region"
              aria-roledescription="carousel"
              aria-label={t.why.title}
            >
              {/* Cardless Stage: Large Crisp Center Pillar & Blurry Flanking Pillars Lower/Behind */}
              <div className="relative h-[300px] sm:h-[345px] md:h-[365px] w-full overflow-x-clip select-none [mask-image:linear-gradient(to_right,transparent_0%,black_10%,black_90%,transparent_100%)]">
                {[-2, -1, 0, 1, 2].map((slot) => {
                  const vStep = virtualWhyStep + slot;
                  const itemIdx = ((vStep % totalWhy) + totalWhy) % totalWhy;
                  const item = specialPillars[itemIdx];
                  const isCenter = slot === 0;
                  const isEdge = Math.abs(slot) === 2;
                  const PillarIcon = item.icon;

                  const xOffset = `${slot * 88 - 50}%`;

                  return (
                    <motion.div
                      key={vStep}
                      initial={false}
                      animate={{
                        x: xOffset,
                        y: isCenter ? 0 : isEdge ? 26 : 22,
                        scale: isCenter ? 1 : isEdge ? 0.64 : 0.74,
                        opacity: isEdge ? 0 : isCenter ? 1 : 0.42,
                        filter: isCenter ? 'blur(0px)' : isEdge ? 'blur(6px)' : 'blur(3.5px)',
                      }}
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { duration: 0.55, ease: [0.22, 1, 0.36, 1] }
                      }
                      style={{
                        zIndex: isCenter ? 20 : isEdge ? 1 : 10,
                        pointerEvents: isEdge ? 'none' : 'auto',
                      }}
                      onClick={() => {
                        if (slot === -1) prevWhySlide();
                        else if (slot === 1) nextWhySlide();
                      }}
                      className={[
                        'absolute left-1/2 top-3 sm:top-5 w-[252px] sm:w-[295px] md:w-[330px] flex flex-col items-center text-center px-2',
                        !isCenter && !isEdge ? 'cursor-pointer' : '',
                      ].join(' ')}
                    >
                      <PillarIcon
                        className="h-11 w-11 sm:h-14 sm:w-14 text-brand-navy mb-2.5 sm:mb-[var(--space-3)] shrink-0"
                        strokeWidth={1.6}
                        aria-hidden="true"
                      />
                      <h3 className="text-[15px] sm:text-lg md:text-xl font-bold text-brand-navy leading-snug mb-1.5 sm:mb-[var(--space-2)]">
                        {item.title}
                      </h3>
                      <p className="text-xs sm:text-sm md:text-[15px] text-brand-navy/90 leading-relaxed max-w-[244px] sm:max-w-[305px]">
                        {item.subtitle}
                      </p>
                    </motion.div>
                  );
                })}
              </div>

              {/* Strictly 3 Indicator Dots (No Arrows) */}
              <div className="-mt-4 sm:-mt-6 md:-mt-8 relative z-30 flex items-center justify-center gap-2">
                {specialPillars.map((pillar, idx) => {
                  const active = idx === activeWhyIndex;
                  return (
                    <button
                      key={pillar.index}
                      type="button"
                      aria-label={`Afficher le point ${idx + 1}`}
                      aria-current={active ? 'true' : undefined}
                      onClick={() => goToWhyIndex(idx)}
                      className={[
                        'h-2 rounded-full transition-all duration-300 cursor-pointer',
                        active
                          ? 'w-6 bg-brand-navy'
                          : 'w-2 bg-brand-navy/30 hover:bg-brand-navy/55',
                      ].join(' ')}
                    />
                  );
                })}
              </div>
            </div>
          </PageContainer>
        </section>

        {/* 5. OPPORTUNITIES TEASER SECTION (Dynamic list from teachers & students) */}
        <section
          id="opportunites"
          className="relative scroll-mt-[80px] py-[var(--space-12)] sm:py-[var(--space-16)] bg-surface-primary border-y border-line-subtle overflow-hidden"
        >
          <PageContainer className="relative z-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-[var(--space-4)] mb-[var(--space-8)]">
              <div className="max-w-2xl">
                <h2 className="text-2xl sm:text-3xl font-bold text-ink-primary">
                  {t.opportunities.title}
                </h2>
                <p className="mt-[var(--space-2)] text-base text-ink-secondary">
                  {t.opportunities.subtitle}
                </p>
              </div>
              <Button
                variant="secondary"
                size="md"
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={() => setIsAddOpportunityOpen(true)}
              >
                {t.opportunities.postOpportunity}
              </Button>
            </div>

            {isLoading ? (
              <div className="py-[var(--space-10)] flex justify-center">
                <Spinner size="md" />
              </div>
            ) : opportunities.length === 0 ? (
              <Card variant="layered" padding="lg" className="text-center">
                <p className="text-base font-semibold text-ink-primary">
                  {isAr ? 'لا توجد فرص منشورة حالياً.' : 'Aucune opportunité publiée pour l’instant.'}
                </p>
                <p className="mt-1 text-sm text-ink-muted">
                  {isAr
                    ? 'كن أول من يشارك فرصة تدريبية أو مشروعاً بحثياً.'
                    : 'Soyez le premier enseignant ou étudiant à partager un stage ou un projet.'}
                </p>
                <div className="mt-[var(--space-4)]">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setIsAddOpportunityOpen(true)}
                  >
                    {t.opportunities.postOpportunity}
                  </Button>
                </div>
              </Card>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-[var(--space-6)]">
                {opportunities.slice(0, 4).map((opp) => (
                  <Card
                    key={opp.id}
                    variant="interactive"
                    padding="sm"
                    className="flex flex-col sm:flex-row gap-[var(--space-4)] items-stretch"
                  >
                    <div className="sm:w-44 h-44 sm:h-auto rounded-[var(--radius-sm)] overflow-hidden bg-surface-secondary shrink-0 border border-line-subtle">
                      {opp.imageUrl ? (
                        <img
                          src={resolveAssetUrl(opp.imageUrl)}
                          alt={opp.title}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="h-full w-full origami-grad-light flex items-center justify-center text-brand-navy">
                          <Stethoscope className="h-8 w-8" aria-hidden="true" />
                        </div>
                      )}
                    </div>

                    <div className="flex-1 flex flex-col justify-between py-1 min-w-0">
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-[var(--space-2)]">
                          <Badge variant="info">
                            {opportunityTypeLabels[opp.type]}
                          </Badge>
                          <span className="text-xs text-ink-muted">
                            {opp.publishedAt}
                          </span>
                        </div>

                        <h3 className="text-lg font-bold text-ink-primary leading-snug">
                          {opp.title}
                        </h3>

                        <div className="mt-[var(--space-1)] flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
                          <span>{opp.organization}</span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3" aria-hidden="true" />
                            {opp.location}
                          </span>
                        </div>

                        <p className="mt-[var(--space-3)] text-sm text-ink-secondary line-clamp-2 leading-relaxed">
                          {opp.summary}
                        </p>
                      </div>

                      <div className="mt-[var(--space-4)] pt-[var(--space-3)] border-t border-line-subtle flex items-center justify-between gap-3">
                        <span className="text-xs text-ink-muted truncate">
                          {isAr ? 'نُشر بواسطة' : 'Par'} {opp.authorName} ·{' '}
                          {opp.authorRole === 'teacher'
                            ? (isAr ? 'أستاذ' : 'Enseignant')
                            : (isAr ? 'طالب' : 'Étudiant')}
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedOpportunity(opp)}
                        >
                          {isAr ? 'عرض التفاصيل' : 'Consulter'}
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </PageContainer>
        </section>

        {/* 6. FOR TEACHERS CTA BANNER */}
        <section
          id="enseignants"
          className="scroll-mt-[80px] py-[var(--space-12)] sm:py-[var(--space-16)]"
        >
          <PageContainer>
            <div className="relative rounded-[var(--radius-xl)] overflow-hidden origami-grad-deep p-[var(--space-8)] sm:p-[var(--space-12)] lg:p-[var(--space-16)] text-center shadow-[var(--shadow-soft)]">
              <GravityStarsBackground
                starsCount={75}
                starsSize={2.2}
                starsOpacity={0.85}
                glowIntensity={16}
                movementSpeed={0.3}
                mouseInfluence={150}
                mouseGravity="attract"
                gravityStrength={80}
                className="absolute inset-0 text-brand-sky"
              />
              <div className="relative z-10 max-w-2xl mx-auto">
                <p className="text-xs sm:text-sm font-semibold text-ink-inverse-muted tracking-wide mb-[var(--space-3)]">
                  {t.teachers.tag}
                </p>
                <h2 className="text-3xl sm:text-4xl font-extrabold text-ink-inverse leading-tight">
                  {t.teachers.title}
                </h2>
                <p className="mt-[var(--space-4)] text-base sm:text-lg text-ink-inverse-muted leading-relaxed">
                  {t.teachers.desc}
                </p>

                <div className="mt-[var(--space-8)] flex flex-wrap items-center justify-center gap-[var(--space-3)]">
                  <Button
                    variant="inverse"
                    size="lg"
                    rightIcon={<ArrowRight className={`h-4 w-4 ${isAr ? 'rotate-180' : ''}`} />}
                    onClick={() => openAuthModal('signup', 'teacher')}
                  >
                    {t.teachers.cta}
                  </Button>
                  <Button
                    variant="outline"
                    size="lg"
                    className="!bg-transparent !text-ink-inverse !border-brand-sky/50 hover:!bg-surface-primary/10"
                    onClick={() => openAuthModal('signin')}
                  >
                    {isAr ? 'لديك حساب بالفعل؟ تسجيل الدخول' : 'Déjà inscrit ? Se connecter'}
                  </Button>
                </div>
              </div>
            </div>
          </PageContainer>
        </section>

        {/* 7. JOINED TEACHERS CIRCLE CAROUSEL SECTION */}
        <section
          id="equipe-enseignante"
          className="scroll-mt-[80px] py-[var(--space-12)] sm:py-[var(--space-16)] bg-surface-primary border-y border-line-subtle"
        >
          <PageContainer>
            <div className="text-center max-w-2xl mx-auto mb-[var(--space-8)]">
              <h2 className="text-2xl sm:text-3xl font-bold leading-snug">
                <span className="text-ink-primary">{t.teachers.showcasePrefix}</span>
                <span className="text-ink-muted font-medium">{t.teachers.showcaseSuffix}</span>
              </h2>
              <p className="mt-[var(--space-2)] text-base text-ink-secondary">
                {isAr
                  ? 'أساتذة جامعيون، رؤساء عيادات وممارسون استشفائيون يشاركون خبراتهم مع طلابنا.'
                  : 'Professeurs des universités, chefs de clinique et praticiens hospitaliers partagent déjà leur savoir avec nos étudiants.'}
              </p>
            </div>

            {isLoading ? (
              <div className="py-[var(--space-10)] flex justify-center">
                <Spinner size="md" />
              </div>
            ) : loadError ? (
              <Alert variant="danger" title="Chargement interrompu">
                {loadError}
              </Alert>
            ) : joinedTeachers.length === 0 ? (
              <Card variant="layered" padding="lg" className="text-center">
                <p className="text-base font-semibold text-ink-primary">
                  Profils enseignants en cours de chargement.
                </p>
              </Card>
            ) : (
              <div className="flex flex-col gap-[var(--space-4)]">
                <div className="relative -mx-[var(--space-4)] sm:-mx-[var(--space-6)] lg:-mx-[var(--space-8)] overflow-hidden">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 z-20 w-10 sm:w-20 backdrop-blur-md bg-surface-primary/25 carousel-blur-left"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 right-0 z-20 w-10 sm:w-20 backdrop-blur-md bg-surface-primary/25 carousel-blur-right"
                  />

                  <div
                    ref={teachersCarouselRef}
                    className="no-scrollbar flex items-start gap-[var(--space-6)] sm:gap-[var(--space-8)] overflow-x-auto scroll-smooth snap-x snap-mandatory py-[var(--space-2)] px-[var(--space-10)] sm:px-[var(--space-16)]"
                    role="region"
                    aria-label="Carrousel des enseignants inscrits"
                  >
                    {joinedTeachers.map((teacher) => (
                      <div
                        key={teacher.id}
                        className="group flex flex-col items-center text-center w-[136px] sm:w-[152px] shrink-0 snap-start"
                      >
                        <div className="h-20 w-20 sm:h-24 sm:w-24 rounded-full overflow-hidden border-2 border-brand-sky/70 shadow-[var(--shadow-layer)] bg-surface-secondary group-hover:border-brand-azure group-hover:scale-105 origami-transition">
                          <img
                            src={resolveAssetUrl(teacher.avatarUrl)}
                            alt={teacher.fullName}
                            width={96}
                            height={96}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover object-top"
                          />
                        </div>
                        <p className="mt-[var(--space-3)] text-sm font-bold text-ink-primary leading-snug">
                          {teacher.fullName}
                        </p>
                        <p className="mt-0.5 text-xs text-ink-muted leading-snug">
                          {teacher.academicTitle}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Carousel Controls */}
                <div className="flex items-center justify-center gap-[var(--space-3)]">
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label="Enseignants précédents"
                    onClick={() => scrollTeachers('left')}
                    className="!px-2 !bg-transparent hover:!bg-transparent !text-brand-navy hover:!text-brand-azure"
                  >
                    <ChevronLeft className="h-5 w-5" strokeWidth={1.75} />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label="Enseignants suivants"
                    onClick={() => scrollTeachers('right')}
                    className="!px-2 !bg-transparent hover:!bg-transparent !text-brand-navy hover:!text-brand-azure"
                  >
                    <ChevronRight className="h-5 w-5" strokeWidth={1.75} />
                  </Button>
                </div>
              </div>
            )}
          </PageContainer>
        </section>

        {/* 8. TESTIMONIALS SECTION (Auto-moving compact cards on mobile, staggered blur-in on desktop) */}
        <section
          id="temoignages"
          className="relative scroll-mt-[80px] py-[var(--space-12)] sm:py-[var(--space-16)] overflow-hidden"
        >
          <PageContainer className="relative z-10">
            <div className="text-center max-w-2xl mx-auto mb-[var(--space-8)]">
              <h2 className="text-2xl sm:text-3xl font-bold leading-snug">
                <span className="text-ink-primary">{t.testimonials.titlePrefix}</span>
                <span className="text-ink-muted font-medium">{t.testimonials.titleSuffix}</span>
              </h2>
              <p className="mt-[var(--space-2)] text-base text-ink-secondary">
                {isAr
                  ? 'تجارب حقيقية في المراجعة السريرية، والتأطير الجامعي والالتحاق بالتربصات الاستشفائية.'
                  : 'Des expériences concrètes de révision clinique, d’encadrement universitaire et d’accès aux stages.'}
              </p>
            </div>

            {isLoading ? (
              <div className="py-[var(--space-10)] flex justify-center">
                <Spinner size="md" />
              </div>
            ) : loadError ? (
              <Alert
                variant="danger"
                title={isAr ? 'تعذر التحميل' : 'Chargement interrompu'}
                action={
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<RefreshCw className="h-4 w-4" />}
                    onClick={() => void fetchLandingData()}
                  >
                    {isAr ? 'إعادة المحاولة' : 'Réessayer'}
                  </Button>
                }
              >
                {loadError}
              </Alert>
            ) : testimonials.length === 0 ? (
              <Card variant="layered" padding="lg" className="text-center">
                <p className="text-base font-semibold text-ink-primary">
                  {isAr ? 'لا توجد شهادات متوفرة حالياً.' : 'Aucun témoignage disponible pour le moment.'}
                </p>
              </Card>
            ) : (
              <>
                {/* Mobile Auto-Moving Compact Carousel */}
                <div className="md:hidden relative -mx-[var(--space-4)] overflow-hidden">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 z-20 w-6 backdrop-blur-sm bg-surface-canvas/25 carousel-blur-left"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 right-0 z-20 w-6 backdrop-blur-sm bg-surface-canvas/25 carousel-blur-right"
                  />

                  <div
                    ref={testimonialsMobileRef}
                    onTouchStart={pauseTestimonialsAutoScroll}
                    onTouchEnd={resumeTestimonialsAutoScroll}
                    onMouseEnter={pauseTestimonialsAutoScroll}
                    onMouseLeave={resumeTestimonialsAutoScroll}
                    className="no-scrollbar flex items-stretch gap-[var(--space-3)] overflow-x-auto scroll-smooth snap-x snap-mandatory px-[var(--space-5)] py-[var(--space-1)]"
                    role="region"
                    aria-label="Témoignages de la communauté"
                  >
                    {testimonials.map((item) => (
                      <div
                        key={item.id}
                        data-testimonial-card="true"
                        className="w-[260px] shrink-0 snap-center"
                      >
                        <Card
                          variant="folded"
                          padding="md"
                          className="h-full flex flex-col justify-between gap-[var(--space-4)]"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-[var(--space-2)] mb-[var(--space-3)]">
                              <Quote
                                className="h-4 w-4 text-brand-azure shrink-0"
                                strokeWidth={1.75}
                                aria-hidden="true"
                              />
                              <span className="text-[11px] font-semibold text-brand-azure text-right">
                                {item.outcomeMetric}
                              </span>
                            </div>

                            <blockquote className="text-xs text-ink-secondary leading-relaxed">
                              « {item.quote} »
                            </blockquote>
                          </div>

                          <div className="pt-[var(--space-3)] border-t border-line-subtle flex items-center gap-[var(--space-2)]">
                            <Avatar name={item.authorName} size="sm" />
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-ink-primary truncate">
                                {item.authorName}
                              </p>
                              <p className="text-[11px] text-ink-muted truncate">
                                {item.roleLabel} · {item.institution}
                              </p>
                            </div>
                          </div>
                        </Card>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Desktop Compact Staggered Blur-In Grid */}
                <div className="hidden md:grid md:grid-cols-3 gap-[var(--space-4)]">
                  {testimonials.map((item, idx) => (
                    <motion.div
                      key={item.id}
                      initial={
                        prefersReducedMotion
                          ? { opacity: 1 }
                          : { opacity: 0, filter: 'blur(14px)', y: 18 }
                      }
                      whileInView={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{
                        duration: 0.65,
                        delay: prefersReducedMotion ? 0 : idx * 0.22,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className="h-full"
                    >
                      <Card
                        variant="folded"
                        padding="md"
                        className="h-full flex flex-col justify-between gap-[var(--space-4)]"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-[var(--space-2)] mb-[var(--space-3)]">
                            <Quote
                              className="h-4 w-4 text-brand-azure shrink-0"
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                            <span className="text-xs font-semibold text-brand-azure text-right">
                              {item.outcomeMetric}
                            </span>
                          </div>

                          <blockquote className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                            « {item.quote} »
                          </blockquote>
                        </div>

                        <div className="pt-[var(--space-3)] border-t border-line-subtle flex items-center gap-[var(--space-3)]">
                          <Avatar name={item.authorName} size="sm" />
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-ink-primary truncate">
                              {item.authorName}
                            </p>
                            <p className="text-xs text-ink-muted truncate">
                              {item.roleLabel} · {item.institution}
                            </p>
                          </div>
                        </div>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              </>
            )}
          </PageContainer>
        </section>
      </main>

      <Footer />

      {/* Category Detail Modal */}
      <Modal
        isOpen={Boolean(selectedCategory)}
        onClose={() => setSelectedCategory(null)}
        title={selectedCategory?.title || ''}
        description={selectedCategory?.subtitle}
        footer={
          <>
            <Button variant="ghost" onClick={() => setSelectedCategory(null)}>
              {isAr ? 'إغلاق' : 'Fermer'}
            </Button>
            <Button
              variant="primary"
              rightIcon={<ArrowRight className={`h-4 w-4 ${isAr ? 'rotate-180' : ''}`} />}
              onClick={() => {
                setSelectedCategory(null);
                handleStartLearning();
              }}
            >
              {isAr ? 'ابدأ هذه المادة' : 'Commencer cette spécialité'}
            </Button>
          </>
        }
      >
        {selectedCategory && (
          <div className="flex flex-col gap-[var(--space-4)]">
            <p className="text-sm text-ink-secondary leading-relaxed">
              {selectedCategory.description}
            </p>
            <div className="grid grid-cols-2 gap-[var(--space-4)]">
              <Card variant="layered" padding="sm">
                <p className="text-xs text-ink-muted">{t.categories.modulesLabel}</p>
                <p className="mt-1 text-2xl font-bold text-ink-primary tabular-nums">
                  {selectedCategory.courseCount}
                </p>
              </Card>
              <Card variant="layered" padding="sm">
                <p className="text-xs text-ink-muted">{t.categories.qcmLabel}</p>
                <p className="mt-1 text-2xl font-bold text-ink-primary tabular-nums">
                  {selectedCategory.qcmCount}
                </p>
              </Card>
            </div>
            <Alert variant="info">
              {t.categories.modalNote}
            </Alert>
          </div>
        )}
      </Modal>

      {/* Opportunity Detail Modal */}
      <Modal
        isOpen={Boolean(selectedOpportunity)}
        onClose={() => setSelectedOpportunity(null)}
        title={selectedOpportunity?.title || ''}
        description={
          selectedOpportunity
            ? `${selectedOpportunity.organization} · ${selectedOpportunity.location}`
            : undefined
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setSelectedOpportunity(null)}>
              {isAr ? 'إغلاق' : 'Fermer'}
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setSelectedOpportunity(null);
                if (user) {
                  handleStartLearning();
                } else {
                  openAuthModal('signin');
                }
              }}
            >
              {isAr ? 'تسجيل الدخول للتقديم' : 'Se connecter pour postuler'}
            </Button>
          </>
        }
      >
        {selectedOpportunity && (
          <div className="flex flex-col gap-[var(--space-4)]">
            <div className="flex flex-wrap items-center gap-[var(--space-2)]">
              <Badge variant="info">
                {opportunityTypeLabels[selectedOpportunity.type]}
              </Badge>
              <Badge variant="neutral">{selectedOpportunity.specialty}</Badge>
            </div>
            <p className="text-sm text-ink-secondary leading-relaxed">
              {selectedOpportunity.summary}
            </p>
            <p className="text-xs text-ink-muted">
              {isAr ? 'نُشر بواسطة' : 'Publié par'} {selectedOpportunity.authorName} ({selectedOpportunity.authorRole === 'teacher' ? (isAr ? 'أستاذ' : 'Enseignant') : (isAr ? 'طالب' : 'Étudiant')}) · {selectedOpportunity.publishedAt}
            </p>
          </div>
        )}
      </Modal>

      {/* Add Opportunity Modal */}
      <OpportunityModal
        isOpen={isAddOpportunityOpen}
        onClose={() => setIsAddOpportunityOpen(false)}
        defaultAuthorName={user ? `${user.firstName} ${user.lastName}` : ''}
        defaultAuthorRole={user?.role === 'student' ? 'student' : 'teacher'}
        onCreated={(created) => {
          setOpportunities((prev) => [created, ...prev]);
        }}
      />
    </div>
  );
};

export default LandingPage;
