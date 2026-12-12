'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { useNavigate } from '@/i18n/navigation';
import { motion, useReducedMotion } from 'motion/react';
import Image from 'next/image';
import {
  ArrowRightIcon,
  ArrowsClockwiseIcon,
  BookOpenIcon,
  BriefcaseIcon,
  BuildingsIcon,
  CaretLeftIcon,
  CaretRightIcon,
  GlobeHemisphereWestIcon,
  GraduationCapIcon,
  MapPinIcon,
  PlusIcon,
  ShieldCheckIcon,
  StarIcon,
  StethoscopeIcon,
} from '@phosphor-icons/react';
import { resolveAssetUrl } from '@/assets/media';
import { Footer, Navbar, PageContainer } from '@/components/layout';
import {
  RotatingText,
  RotatingTextContainer,
} from '@/components/animate-ui/primitives/texts/rotating';
import {
  Alert,
  Badge,
  Button,
  Card,
  GravityStarsBackground,
  MedHQLogo,
  Modal,
  Spinner,
} from '@/components/ui';
import { useAuthModal } from '@/context/AuthModalContext';
import { useAuth } from '@/hooks/useAuth';
import { landingService } from '@/services/landingService';
import type {
  JoinedTeacher,
  Opportunity,
  Testimonial,
} from '@/types';
import { OpportunityModal } from './OpportunityModal';
import { ServicesBentoGrid } from './ServicesBentoGrid';
import {
  LANDING_STRINGS_AR,
  LANDING_STRINGS_FR,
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
  icon: typeof StethoscopeIcon;
}> = [
  {
    index: '01',
    title: 'Une validation académique rigoureuse',
    subtitle:
      'Chaque profil est examiné et authentifié sur pièces justificatives avant toute publication, pour garantir l’excellence et la fiabilité de chaque cours.',
    icon: ShieldCheckIcon,
  },
  {
    index: '02',
    title: 'Votre parcours médical, au même endroit',
    subtitle:
      'Cours universitaires, préparation aux ECOS, tutorat entre promotions, projets de recherche et stages cliniques : tout ce qui construit votre carrière, réuni sur MedHQ.',
    icon: BuildingsIcon,
  },
  {
    index: '03',
    title: 'Un parcours complet : théorie, pratique et QCM',
    subtitle:
      'Des cours magistraux, des démonstrations pratiques adaptées à chaque filière et des QCM progressifs pour tester vos connaissances et consolider vos acquis.',
    icon: StethoscopeIcon,
  },
];

const SPECIAL_PILLARS_AR: Array<{
  index: string;
  title: string;
  subtitle: string;
  icon: typeof StethoscopeIcon;
}> = [
  {
    index: '01',
    title: 'اعتماد أكاديمي صارم',
    subtitle:
      'لا يُنشر أي ملف قبل مراجعته والتحقق منه بالوثائق الثبوتية، لضمان تميّز كل درس وموثوقيته.',
    icon: ShieldCheckIcon,
  },
  {
    index: '02',
    title: 'مسارك الطبي في مكان واحد',
    subtitle:
      'الدروس الجامعية، والتحضير لـ ECOS، والتوجيه بين الدفعات، والمشاريع البحثية، والتربصات السريرية: كل ما يبني مسيرتك المهنية، في MedHQ.',
    icon: BuildingsIcon,
  },
  {
    index: '03',
    title: 'مسار تعليمي متكامل: دروس نظرية، تطبيقات وأسئلة QCM',
    subtitle:
      'محاضرات نظرية، وشروحات تطبيقية حسب التخصص، وأسئلة اختيار من متعدد بمستويات متدرجة لاختبار معارفكم وترسيخ مكتسباتكم',
    icon: StethoscopeIcon,
  },
];

const HERO_HUB_NODES = [
  {
    id: 'education',
    categoryFr: 'Éducation',
    categoryAr: 'التعليم',
    labelFr: 'Cours et formations',
    labelAr: 'الدروس والتكوينات',
    descriptionFr: 'Des cours adaptés à chaque année et spécialité.',
    descriptionAr: 'دروس تناسب كل سنة دراسية وتخصص.',
    Icon: GraduationCapIcon,
    layer: 'front',
    position: 'left-0 top-[68%]',
    tooltipPosition: 'left-0 top-full',
  },
  {
    id: 'research',
    categoryFr: 'Opportunités',
    categoryAr: 'الفرص',
    labelFr: 'Opportunités',
    labelAr: 'فرص مهنية',
    descriptionFr: 'Découvrez des stages, des missions de recherche et du mentorat.',
    descriptionAr: 'اكتشف فرص التربص والبحث العلمي والتوجيه.',
    Icon: BriefcaseIcon,
    layer: 'front',
    position: 'left-1/2 top-[-4%] -translate-x-1/2',
    tooltipPosition: 'right-0 top-full',
  },
  {
    id: 'network',
    categoryFr: 'Réseau',
    categoryAr: 'الشبكة',
    labelFr: 'Communauté médicale',
    labelAr: 'المجتمع الطبي',
    descriptionFr: 'Échangez avec des étudiants et des enseignants.',
    descriptionAr: 'تواصل مع الطلبة والأساتذة.',
    Icon: GlobeHemisphereWestIcon,
    layer: 'behind',
    position: 'right-0 top-[40%]',
    tooltipPosition: 'right-full top-1/2 mr-2 -translate-y-1/2',
  },
] as const;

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

  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [joinedTeachers, setJoinedTeachers] = useState<JoinedTeacher[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeHubNode, setActiveHubNode] = useState<string | null>(null);
  const [virtualWhyStep, setVirtualWhyStep] = useState<number>(0);
  const [isWhyPaused, setIsWhyPaused] = useState<boolean>(false);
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

  const teachersCarouselRef = useRef<HTMLDivElement>(null);

  const [virtualTestStep, setVirtualTestStep] = useState<number>(0);
  const [isTestPaused, setIsTestPaused] = useState<boolean>(false);
  const testDragStartXRef = useRef<number | null>(null);
  const totalTestimonials = testimonials.length;
  const activeTestimonialIndex =
    totalTestimonials > 0
      ? ((virtualTestStep % totalTestimonials) + totalTestimonials) % totalTestimonials
      : 0;

  useEffect(() => {
    if (prefersReducedMotion || isTestPaused || totalTestimonials <= 1) return;
    const timer = window.setInterval(() => {
      setVirtualTestStep((prev) => prev + 1);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [prefersReducedMotion, isTestPaused, totalTestimonials]);

  const prevTestSlide = () => setVirtualTestStep((prev) => prev - 1);
  const nextTestSlide = () => setVirtualTestStep((prev) => prev + 1);
  const goToTestIndex = (targetIdx: number) => {
    if (totalTestimonials <= 1) return;
    const diff = (targetIdx - activeTestimonialIndex + totalTestimonials) % totalTestimonials;
    if (diff === 0) return;
    setVirtualTestStep((prev) => prev + (diff > totalTestimonials / 2 ? diff - totalTestimonials : diff));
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
      const [opps, teachers, tests] = await Promise.all([
        landingService.getOpportunities(),
        landingService.getJoinedTeachers(),
        landingService.getTestimonials(),
      ]);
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
    let isCancelled = false;
    const run = async () => {
      try {
        const [opps, teachers, tests] = await Promise.all([
          landingService.getOpportunities(),
          landingService.getJoinedTeachers(),
          landingService.getTestimonials(),
        ]);
        if (isCancelled) return;
        setOpportunities(opps);
        setJoinedTeachers(teachers);
        setTestimonials(tests);
      } catch (err) {
        if (isCancelled) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : 'Impossible de charger les données de la plateforme.'
        );
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };
    void run();
    return () => {
      isCancelled = true;
    };
  }, []);

  const handleStartLearning = () => {
    if (user && status === 'approved') {
      if (user.role === 'admin' || user.role === 'super_admin') {
        navigate('/admin');
      } else if (user.role === 'teacher') {
        navigate('/teach');
      } else {
        navigate('/learn');
      }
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

  return (
    <div className="min-h-screen flex flex-col bg-surface-canvas">
      <Navbar />

      <main className="flex-1">
        {/* 1. HERO SECTION */}
        <section id="hero" className="relative overflow-hidden -mt-[58px] md:-mt-[64px] lg:-mt-[72px] min-h-[380px] sm:min-h-[420px] lg:min-h-[460px] flex items-start pt-[120px] sm:pt-[128px] lg:pt-[138px] pb-2 sm:pb-3 lg:pb-4 bg-gradient-to-br from-brand-sky to-brand-white">
          <PageContainer className="relative z-10 w-full">
            <div
              dir="ltr"
              className="grid w-full grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)] lg:gap-10"
            >
              <div dir={isAr ? 'rtl' : 'ltr'} className="flex flex-col items-start text-start lg:-translate-y-6">
                <h1
                  aria-label={t.hero.title}
                  className="w-full min-h-[2.32em] text-3xl sm:text-4xl lg:text-[40px] font-semibold text-brand-navy leading-[1.16] tracking-tight"
                >
                  <span className="sr-only">{t.hero.title}</span>
                  <span aria-hidden="true" className="grid place-items-start">
                    <RotatingTextContainer
                      key={locale}
                      className="w-full whitespace-pre-line"
                      text={t.hero.titleParts}
                      delay={0}
                      y={-50}
                      duration={1400}
                      align="start"
                      loop={false}
                    >
                      <RotatingText />
                    </RotatingTextContainer>
                  </span>
                </h1>

                <p className="mt-3 sm:mt-3.5 text-sm sm:text-base lg:text-[17px] text-brand-navy/85 leading-relaxed max-w-2xl font-normal">
                  {t.hero.subtitle}
                </p>

                <div className="mt-5 sm:mt-6 flex flex-wrap items-center justify-start gap-3">
                  <Button
                    variant="primary"
                    size="sm"
                    rightIcon={<ArrowRightIcon className={`h-4 w-4 ${isAr ? 'rotate-180' : ''}`} />}
                    onClick={handleStartLearning}
                    className="shadow-[var(--shadow-soft)] !min-h-[42px] sm:!min-h-[46px] !px-5 sm:!px-6 text-sm"
                  >
                    {t.hero.ctaLearn}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="!bg-white/80 backdrop-blur-sm !text-brand-navy !border-brand-navy/25 hover:!bg-white hover:!border-brand-azure !min-h-[42px] sm:!min-h-[46px] !px-5 sm:!px-6 text-sm"
                    onClick={handleDiscover}
                  >
                    {t.hero.ctaDiscover}
                  </Button>
                </div>

              </div>

              <div className="relative mx-auto w-[min(112vw,380px)] aspect-[1.5/1] sm:w-[min(112vw,500px)] lg:-ml-20 lg:mr-0 lg:w-[min(125%,580px)]">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-[-10.5%] h-[85.5%] w-[120%] -translate-x-1/2 overflow-hidden [mask-image:linear-gradient(to_bottom,black_0%,black_80%,transparent_100%)]"
                >
                  <div className="absolute left-1/2 top-[8.8%] aspect-square w-[86.67%] -translate-x-1/2 rounded-full shadow-[0_8px_24px_rgba(20,43,77,0.08),0_0_16px_rgba(37,99,235,0.06)]" />
                  <div className="absolute left-1/2 top-[26.3%] aspect-square w-[70%] -translate-x-1/2 rounded-full shadow-[0_12px_28px_rgba(20,43,77,0.08),0_0_18px_rgba(37,99,235,0.08)]" />
                  <div className="absolute left-1/2 top-[47.4%] aspect-square w-1/2 -translate-x-1/2 rounded-full shadow-[0_16px_30px_rgba(20,43,77,0.1),0_0_20px_rgba(37,99,235,0.1)]" />
                </div>

                <div className="absolute left-1/2 top-[54%] z-20 flex h-[min(90vw,360px)] w-[min(90vw,360px)] -translate-x-1/2 -translate-y-1/2 items-center justify-center sm:h-[400px] sm:w-[400px]">
                  <Image
                    src="/assets/images/hero-hub-phone.png"
                    alt={
                      isAr
                        ? 'معاينة واجهة MedHQ على الهاتف'
                        : 'Aperçu de MedHQ sur téléphone'
                    }
                    width={1024}
                    height={1024}
                    className="h-full w-full object-contain drop-shadow-[0_10px_14px_rgba(20,43,77,0.25)] [mask-image:linear-gradient(to_bottom,black_0%,black_50%,transparent_78%)]"
                    priority
                  />
                </div>

                {HERO_HUB_NODES.map((node) => {
                  const isActive = activeHubNode === node.id;
                  const Icon = node.Icon;
                  const category = isAr ? node.categoryAr : node.categoryFr;
                  const label = isAr ? node.labelAr : node.labelFr;
                  const description = isAr ? node.descriptionAr : node.descriptionFr;

                  return (
                    <button
                      key={node.id}
                      type="button"
                      aria-label={`${category}: ${label}`}
                      aria-expanded={isActive}
                      onClick={() =>
                        setActiveHubNode((current) => (current === node.id ? null : node.id))
                      }
                      className={[
                        'group/node absolute flex w-[156px] items-center gap-1.5 rounded-full border border-white/65 bg-white/40 py-1 pl-2 pr-3 text-start shadow-[0_6px_18px_rgba(20,43,77,0.12)] backdrop-blur-xl transition-all duration-200 hover:-translate-y-1 hover:bg-white/55 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-azure sm:w-[180px] sm:gap-2 sm:py-1.5 sm:pl-2.5',
                        node.position,
                        isActive
                          ? 'z-50 scale-[1.03] bg-white/65'
                          : node.layer === 'front'
                            ? 'z-30'
                            : 'z-10',
                      ].join(' ')}
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center text-brand-azure">
                        <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                      </span>
                      <span className="block min-w-0 flex-1 truncate text-[11px] font-medium text-brand-navy sm:text-xs">
                        {label}
                      </span>
                      <span
                        className={[
                          'pointer-events-none absolute z-40 w-[148px] rounded-lg border border-brand-azure/15 bg-white/95 px-2.5 py-2 text-start text-[11px] leading-snug text-brand-navy shadow-[var(--shadow-soft)] backdrop-blur-sm transition-[opacity,visibility] duration-200',
                          node.tooltipPosition,
                          isActive
                            ? 'visible opacity-100'
                            : 'invisible opacity-0 group-hover/node:visible group-hover/node:opacity-100 group-focus-visible/node:visible group-focus-visible/node:opacity-100',
                        ].join(' ')}
                      >
                        {description}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </PageContainer>
        </section>

        {/* 3. SERVICES SECTION: ÉDUCATION & CARRIÈRE */}
        <section
          id="services"
          className="relative scroll-mt-[80px] py-[var(--space-16)] sm:py-[var(--space-20)] bg-surface-primary overflow-hidden"
        >
          <PageContainer className="relative z-10">
            <div className="text-center max-w-2xl mx-auto mb-[var(--space-8)] md:mb-[var(--space-10)]">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-ink-primary leading-tight">
                {t.services.titleLine1}
                <br className="hidden sm:inline" />{' '}
                <span className="text-ink-muted font-medium">{t.services.titleLine2}</span>
              </h2>
              <p className="mt-[var(--space-2)] text-sm sm:text-base text-ink-secondary">
                {t.services.subtitle}
              </p>
            </div>

            <ServicesBentoGrid
              education={t.services.education}
              carriere={t.services.carriere}
              isAr={isAr}
              educationCta={t.services.educationCta}
              careerCta={t.services.careerCta}
              onStartEducation={handleStartLearning}
              onExploreOpportunities={handleDiscover}
            />
          </PageContainer>
        </section>

        {/* 4. PROMOTIONAL SECTION: WHAT MAKES MEDHQ DIFFERENT (3-Card Auto-Swiping Carousel) */}
        <section className="relative py-[var(--space-16)] sm:py-[var(--space-20)] origami-grad-light overflow-hidden">
          <PageContainer className="relative z-10">
            <div className="text-center max-w-2xl mx-auto mb-[var(--space-8)] lg:mb-[var(--space-10)]">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-brand-navy">
                {t.why.title}
              </h2>
              <p className="mt-[var(--space-2)] text-sm sm:text-base text-brand-navy/85">
                {isAr
                  ? 'راجع دروسك بمحتوى موثوق، أعدّه واعتمده مهنيّو الصحة'
                  : 'Révisez avec des contenus fiables, créés et validés par des professionnels de santé'}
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
          className="relative scroll-mt-[80px] py-[var(--space-16)] sm:py-[var(--space-20)] bg-surface-primary border-y border-line-subtle overflow-hidden"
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
                leftIcon={<PlusIcon className="h-4 w-4" />}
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
                          <StethoscopeIcon className="h-8 w-8" aria-hidden="true" />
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
                            <MapPinIcon className="h-3 w-3" aria-hidden="true" />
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
          className="scroll-mt-[80px] py-[var(--space-16)] sm:py-[var(--space-20)]"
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
                    rightIcon={<ArrowRightIcon className={`h-4 w-4 ${isAr ? 'rotate-180' : ''}`} />}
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
          className="scroll-mt-[80px] py-[var(--space-16)] sm:py-[var(--space-20)] bg-surface-primary border-y border-line-subtle"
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
                    <CaretLeftIcon className="h-5 w-5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label="Enseignants suivants"
                    onClick={() => scrollTeachers('right')}
                    className="!px-2 !bg-transparent hover:!bg-transparent !text-brand-navy hover:!text-brand-azure"
                  >
                    <CaretRightIcon className="h-5 w-5" />
                  </Button>
                </div>
              </div>
            )}
          </PageContainer>
        </section>

        {/* 8. TESTIMONIALS SECTION (Rotated MedHQ Logo Watermarks & Auto-Swiping Frosted Spotlight Carousel) */}
        <section
          id="temoignages"
          className="relative scroll-mt-[80px] py-[var(--space-16)] sm:py-[var(--space-20)] overflow-hidden bg-surface-canvas"
        >
          {/* Ambient Sky/Azure Washes + Low-Opacity Rotated MedHQ Logo Illustrations */}
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 overflow-hidden"
          >
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_24%_38%,rgba(0,140,203,0.13),transparent_56%),radial-gradient(ellipse_at_76%_64%,rgba(129,193,217,0.22),transparent_56%)]" />
            <div className="absolute -left-12 sm:left-4 top-6 sm:top-8 -rotate-[18deg] opacity-[0.11] sm:opacity-[0.13]">
              <MedHQLogo
                markOnly
                className="[&>svg]:!w-[210px] [&>svg]:!h-[210px] sm:[&>svg]:!w-[290px] sm:[&>svg]:!h-[290px]"
              />
            </div>
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/3 rotate-[12deg] opacity-[0.06] sm:opacity-[0.07]">
              <MedHQLogo
                markOnly
                className="[&>svg]:!w-[250px] [&>svg]:!h-[250px] sm:[&>svg]:!w-[340px] sm:[&>svg]:!h-[340px]"
              />
            </div>
            <div className="absolute -right-12 sm:right-6 -bottom-10 sm:-bottom-6 rotate-[22deg] opacity-[0.11] sm:opacity-[0.13]">
              <MedHQLogo
                markOnly
                className="[&>svg]:!w-[230px] [&>svg]:!h-[230px] sm:[&>svg]:!w-[320px] sm:[&>svg]:!h-[320px]"
              />
            </div>
          </div>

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
                    leftIcon={<ArrowsClockwiseIcon className="h-4 w-4" />}
                    onClick={() => void fetchLandingData()}
                  >
                    {isAr ? 'إعادة المحاولة' : 'Réessayer'}
                  </Button>
                }
              >
                {loadError}
              </Alert>
            ) : testimonials.length === 0 ? (
              <Card variant="default" padding="lg" className="text-center !bg-white/75 backdrop-blur-[2px] border-brand-navy/10 shadow-[var(--shadow-soft)]">
                <p className="text-base font-semibold text-ink-primary">
                  {isAr ? 'لا توجد شهادات متوفرة حالياً.' : 'Aucun témoignage disponible pour le moment.'}
                </p>
              </Card>
            ) : (
              <div
                className="relative mx-auto w-full max-w-[1040px]"
                onMouseEnter={() => setIsTestPaused(true)}
                onMouseLeave={() => setIsTestPaused(false)}
                onPointerDown={(e) => {
                  testDragStartXRef.current = e.clientX;
                }}
                onPointerUp={(e) => {
                  if (testDragStartXRef.current === null) return;
                  const delta = e.clientX - testDragStartXRef.current;
                  testDragStartXRef.current = null;
                  if (delta > 36) prevTestSlide();
                  else if (delta < -36) nextTestSlide();
                }}
                role="region"
                aria-roledescription="carousel"
                aria-label={isAr ? 'شهادات مجتمع MedHQ' : 'Témoignages de la communauté'}
              >
                {/* Auto-Swiping Frosted Spotlight Stage */}
                <div className="relative h-[360px] sm:h-[325px] md:h-[310px] w-full overflow-x-clip select-none [mask-image:linear-gradient(to_right,transparent_0%,black_7%,black_93%,transparent_100%)]">
                  {[-2, -1, 0, 1, 2].map((slot) => {
                    const vStep = virtualTestStep + slot;
                    const itemIdx =
                      ((vStep % totalTestimonials) + totalTestimonials) % totalTestimonials;
                    const item = testimonials[itemIdx];
                    const isCenter = slot === 0;
                    const isEdge = Math.abs(slot) === 2;
                    const xOffset = `${slot * 96 - 50}%`;
                    const initials = item.authorName
                      .replace(/^(Pr\.|Dr\.)\s+/i, '')
                      .split(/\s+/)
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((part) => part[0]?.toUpperCase() ?? '')
                      .join('');

                    return (
                      <motion.div
                        key={vStep}
                        initial={false}
                        animate={{
                          x: xOffset,
                          y: isCenter ? 0 : isEdge ? 20 : 12,
                          scale: isCenter ? 1 : isEdge ? 0.68 : 0.82,
                          opacity: isEdge ? 0 : isCenter ? 1 : 0.62,
                        }}
                        transition={
                          prefersReducedMotion
                            ? { duration: 0 }
                            : { duration: 0.55, ease: [0.22, 1, 0.36, 1] }
                        }
                        style={{
                          zIndex: isCenter ? 20 : isEdge ? 1 : 10,
                          pointerEvents: isEdge ? 'none' : 'auto',
                          willChange: 'transform, opacity',
                        }}
                        onClick={() => {
                          if (slot === -1) prevTestSlide();
                          else if (slot === 1) nextTestSlide();
                        }}
                        className={[
                          'absolute left-1/2 top-2 sm:top-3 w-[280px] sm:w-[355px] md:w-[410px]',
                          !isCenter && !isEdge ? 'cursor-pointer' : '',
                        ].join(' ')}
                      >
                        <Card
                          variant="default"
                          padding="md"
                          className={[
                            'rounded-[var(--radius-xl)] min-h-[268px] sm:min-h-[252px] flex flex-col justify-between gap-[var(--space-4)] backdrop-blur-[2px] border origami-transition',
                            isCenter
                              ? '!bg-white/75 border-brand-navy/15 shadow-[var(--shadow-elevated)]'
                              : '!bg-white/65 border-brand-navy/10 shadow-[var(--shadow-soft)] hover:!bg-white/75',
                          ].join(' ')}
                        >
                          <div>
                            {/* 5 Golden Stars + Metric */}
                            <div className="flex items-center justify-between gap-2 mb-3">
                              <div className="inline-flex items-center gap-0.5 text-amber-400" aria-label="5 étoiles sur 5">
                                {[0, 1, 2, 3, 4].map((starIdx) => (
                                  <StarIcon
                                    key={starIdx}
                                    className="h-4 w-4 drop-shadow-[0_1px_1px_rgba(20,43,77,0.12)]"
                                    weight="fill"
                                    aria-hidden="true"
                                  />
                                ))}
                              </div>
                              <span className="text-[11px] font-semibold text-brand-azure truncate text-end">
                                {item.outcomeMetric}
                              </span>
                            </div>

                            <blockquote className="text-[13px] sm:text-sm md:text-[15px] font-medium text-brand-navy leading-relaxed">
                              « {item.quote} »
                            </blockquote>
                          </div>

                          {/* Author Row matching reference glass card */}
                          <div className="pt-2 flex items-center gap-3">
                            <span
                              aria-hidden="true"
                              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#008CCB_0%,#84C1DA_55%,#2563EB_100%)] text-xs font-bold text-white shadow-[var(--shadow-layer)] ring-1 ring-white/60"
                            >
                              {initials}
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-brand-navy leading-tight truncate">
                                {item.authorName}
                              </p>
                              <p className="mt-0.5 text-xs text-ink-secondary truncate">
                                {item.roleLabel} · {item.institution}
                              </p>
                            </div>
                          </div>
                        </Card>
                      </motion.div>
                    );
                  })}
                </div>

                {/* Indicator Dots */}
                {totalTestimonials > 1 && (
                  <div className="mt-1 relative z-30 flex items-center justify-center gap-2">
                    {testimonials.map((item, idx) => {
                      const active = idx === activeTestimonialIndex;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          aria-label={
                            isAr ? `عرض الشهادة ${idx + 1}` : `Afficher le témoignage ${idx + 1}`
                          }
                          aria-current={active ? 'true' : undefined}
                          onClick={() => goToTestIndex(idx)}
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
                )}
              </div>
            )}
          </PageContainer>
        </section>
      </main>

      <Footer />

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
