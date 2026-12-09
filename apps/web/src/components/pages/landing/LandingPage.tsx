'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { AnimatePresence, LayoutGroup, motion, useInView, useReducedMotion } from 'motion/react';
import {
  ArrowRightIcon,
  BookOpenIcon,
  BriefcaseIcon,
  BuildingsIcon,
  CheckIcon,
  FirstAidKitIcon,
  GraduationCapIcon,
  ListChecksIcon,
  PauseIcon,
  PlayIcon,
  ShieldCheckIcon,
  StethoscopeIcon,
} from '@phosphor-icons/react';
import { resolveAssetUrl } from '@/assets/media';
import { Footer, Navbar, PageContainer } from '@/components/layout';
import BubbleBackgroundDemo from '@/components/animate-ui/backgrounds/bubble';
import {
  RotatingText,
  RotatingTextContainer,
} from '@/components/animate-ui/primitives/texts/rotating';
import { GravityStarsBackground, Tabs } from '@/components/ui';
import { Link } from '@/i18n/navigation';
import {
  LANDING_STRINGS_AR,
  LANDING_STRINGS_FR,
  type LandingOffer,
  type LandingService,
} from './landingTranslations';

const SIGN_UP_STUDENT = '/register?role=student';
const SIGN_UP_TEACHER = '/register?role=teacher';

const OFFER_ICONS: Record<LandingOffer['id'], typeof StethoscopeIcon> = {
  theory: BookOpenIcon,
  practice: StethoscopeIcon,
  qcm: ListChecksIcon,
  opportunities: BriefcaseIcon,
};

const PILLAR_ICONS = [StethoscopeIcon, ShieldCheckIcon, BuildingsIcon] as const;

const primaryLink =
  'inline-flex items-center justify-center gap-[var(--space-2)] rounded-[var(--radius-sm)] font-semibold origami-transition';

/**
 * Public landing page (spec §1, §9; D-24): static copy only, so every section
 * is in the server-rendered HTML. Signed-in users are redirected by the route.
 */
export const LandingPage: React.FC = () => {
  const prefersReducedMotion = useReducedMotion();
  const locale = useLocale();
  const isAr = locale === 'ar';
  const t = isAr ? LANDING_STRINGS_AR : LANDING_STRINGS_FR;
  const arrowClass = `h-4 w-4 ${isAr ? 'rotate-180' : ''}`;

  const [activeServiceTab, setActiveServiceTab] = useState<LandingService['slug']>('education');
  const [virtualWhyStep, setVirtualWhyStep] = useState<number>(0);
  const [isWhyPaused, setIsWhyPaused] = useState<boolean>(false);

  const whyDragStartXRef = useRef<number | null>(null);
  const whyStageRef = useRef<HTMLDivElement>(null);
  const isWhyInView = useInView(whyStageRef, { once: false, amount: 'some' });
  const pillars = t.why.pillars;
  const totalWhy = pillars.length;
  const activeWhyIndex = ((virtualWhyStep % totalWhy) + totalWhy) % totalWhy;

  useEffect(() => {
    if (prefersReducedMotion || isWhyPaused || !isWhyInView) return;
    const timer = window.setInterval(() => {
      setVirtualWhyStep((prev) => prev + 1);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [prefersReducedMotion, isWhyPaused, isWhyInView]);

  const prevWhySlide = () => setVirtualWhyStep((prev) => prev - 1);
  const nextWhySlide = () => setVirtualWhyStep((prev) => prev + 1);
  const goToWhyIndex = (targetIdx: number) => {
    const diff = (targetIdx - activeWhyIndex + totalWhy) % totalWhy;
    if (diff === 0) return;
    setVirtualWhyStep((prev) => prev + (diff === 2 ? -1 : diff));
  };

  const heroVideoRef = useRef<HTMLVideoElement>(null);
  const userPausedHeroVideoRef = useRef<boolean>(false);
  const [isHeroVideoPaused, setIsHeroVideoPaused] = useState<boolean>(false);

  const toggleHeroVideo = () => {
    const video = heroVideoRef.current;
    if (!video) return;
    if (video.paused) {
      userPausedHeroVideoRef.current = false;
      void video.play();
    } else {
      userPausedHeroVideoRef.current = true;
      video.pause();
    }
  };

  useEffect(() => {
    const video = heroVideoRef.current;
    if (!video) return;

    let isIntersecting = true;

    const syncPlayback = () => {
      if (
        prefersReducedMotion ||
        userPausedHeroVideoRef.current ||
        !isIntersecting ||
        document.hidden
      ) {
        if (!video.paused) video.pause();
      } else if (video.paused) {
        void video.play().catch(() => {});
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isIntersecting = entry ? entry.isIntersecting : true;
        syncPlayback();
      },
      { threshold: 0.1 },
    );
    observer.observe(video);

    const handleVisibility = () => syncPlayback();
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [prefersReducedMotion]);

  const activeService =
    t.services.items.find((item) => item.slug === activeServiceTab) ?? t.services.items[0];
  const isCarriere = activeService.slug === 'carriere';

  return (
    <div className="min-h-screen flex flex-col bg-surface-canvas">
      <Navbar />

      <main className="flex-1">
        {/* 1. HERO */}
        <section
          id="hero"
          className="relative overflow-hidden -mt-[42px] md:-mt-[46px] min-h-[580px] sm:min-h-[660px] lg:min-h-[720px] flex items-start pt-[68px] sm:pt-[76px] lg:pt-[84px] pb-12 sm:pb-16 lg:pb-20"
        >
          <BubbleBackgroundDemo interactive className="absolute inset-0" />

          <PageContainer className="relative z-10 w-full">
            <div className="max-w-3xl mx-auto flex flex-col items-center text-center">
              <div className="inline-flex items-center max-w-full rounded-[var(--radius-full)] bg-white/15 border border-white/25 px-3 py-1 shadow-xs mb-3 sm:mb-3.5">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-brand-sky me-2 animate-pulse"
                  aria-hidden="true"
                />
                <p className="text-xs sm:text-[13px] font-semibold text-white tracking-wide leading-snug">
                  {t.hero.badge}
                </p>
              </div>

              <h1
                aria-label={t.hero.title}
                className="w-full text-3xl sm:text-4xl lg:text-[48px] font-semibold text-white leading-[1.16] tracking-tight"
              >
                <span className="sr-only">{t.hero.title}</span>
                <span aria-hidden="true" className="grid place-items-center">
                  <span className="invisible col-start-1 row-start-1 select-none pointer-events-none">
                    {t.hero.title}
                  </span>
                  <RotatingTextContainer
                    key={locale}
                    className="col-start-1 row-start-1 w-full"
                    text={[...t.hero.titleParts, t.hero.title]}
                    delay={0}
                    y={-50}
                    duration={1400}
                    align="center"
                    loop={false}
                  >
                    <RotatingText />
                  </RotatingTextContainer>
                </span>
              </h1>

              <p className="mt-3 sm:mt-3.5 text-sm sm:text-base lg:text-[17px] text-blue-100/90 leading-relaxed max-w-2xl font-normal">
                {t.hero.subtitle}
              </p>

              <div className="mt-5 sm:mt-6 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href={SIGN_UP_STUDENT}
                  className={`${primaryLink} origami-grad-light text-brand-navy hover:brightness-95 shadow-[var(--shadow-soft)] min-h-[42px] sm:min-h-[46px] px-5 sm:px-6 text-sm`}
                >
                  <GraduationCapIcon className="h-4 w-4" aria-hidden="true" />
                  {t.hero.signUpStudent}
                </Link>
                <Link
                  href={SIGN_UP_TEACHER}
                  className={`${primaryLink} border bg-white/90 text-brand-navy border-brand-navy/20 hover:bg-white hover:border-brand-azure min-h-[42px] sm:min-h-[46px] px-5 sm:px-6 text-sm`}
                >
                  <StethoscopeIcon className="h-4 w-4" aria-hidden="true" />
                  {t.hero.signUpTeacher}
                </Link>
              </div>
              <p className="mt-3 text-sm text-blue-100/90">
                {t.hero.haveAccount}{' '}
                <Link
                  href="/login"
                  className="font-semibold text-white underline-offset-4 hover:underline"
                >
                  {t.hero.signIn}
                </Link>
              </p>
            </div>

            {/* Platform demo video */}
            <div className="mt-6 sm:mt-7 mx-auto w-full max-w-md sm:max-w-xl lg:max-w-[680px]">
              <div className="relative rounded-[var(--radius-lg)] sm:rounded-[var(--radius-xl)] bg-white/[0.2] backdrop-blur-md border border-white/35 p-1.5 sm:p-2.5 shadow-[var(--shadow-elevated)]">
                <div className="relative aspect-[2058/804] w-full overflow-hidden rounded-[var(--radius-lg)] bg-[#0F213D] ring-1 ring-inset ring-white/35">
                  <video
                    ref={heroVideoRef}
                    src="/assets/videos/demo_hero.mp4"
                    poster="/assets/images/demo_hero_poster.jpg"
                    autoPlay={!prefersReducedMotion}
                    loop
                    muted
                    playsInline
                    preload="metadata"
                    onPlay={() => setIsHeroVideoPaused(false)}
                    onPause={() => setIsHeroVideoPaused(true)}
                    aria-label={t.hero.videoLabel}
                    className="h-full w-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-[var(--radius-lg)] shadow-[inset_0_0_24px_rgba(214,234,246,0.22)] ring-1 ring-inset ring-white/25"
                  />
                  <button
                    type="button"
                    onClick={toggleHeroVideo}
                    aria-label={isHeroVideoPaused ? t.hero.playVideo : t.hero.pauseVideo}
                    className="absolute bottom-2.5 end-2.5 sm:bottom-3.5 sm:end-3.5 inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-white/90 border border-brand-navy/15 text-brand-navy shadow-[var(--shadow-soft)] hover:bg-white origami-transition cursor-pointer"
                  >
                    {isHeroVideoPaused || prefersReducedMotion ? (
                      <PlayIcon className="h-4 w-4 translate-x-[1px]" weight="fill" />
                    ) : (
                      <PauseIcon className="h-4 w-4" weight="fill" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </PageContainer>
        </section>

        {/* 2. WHAT THE PLATFORM OFFERS */}
        <section
          id="offre"
          className="relative scroll-mt-[80px] pt-[var(--space-6)] sm:pt-[var(--space-8)] pb-[var(--space-12)] sm:pb-[var(--space-16)]"
        >
          <PageContainer className="relative z-10">
            <div className="max-w-2xl mb-[var(--space-8)]">
              <h2 className="text-2xl sm:text-3xl font-bold leading-snug">
                <span className="text-ink-primary">{t.offers.titlePrefix}</span>
                <span className="text-ink-muted font-medium">{t.offers.titleHighlight}</span>
              </h2>
              <p className="mt-[var(--space-2)] text-base text-ink-secondary">
                {t.offers.subtitle}
              </p>
            </div>

            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-[var(--space-4)]">
              {t.offers.items.map((offer) => {
                const OfferIcon = OFFER_ICONS[offer.id];
                return (
                  <li
                    key={offer.id}
                    className="flex flex-col gap-[var(--space-3)] rounded-[var(--radius-md)] bg-brand-sky/20 p-[var(--space-5)]"
                  >
                    <OfferIcon className="h-10 w-10 text-brand-navy/85" aria-hidden="true" />
                    <div>
                      <p className="text-xs font-medium text-brand-navy/80">{offer.subtitle}</p>
                      <h3 className="mt-1 text-lg font-bold leading-snug text-brand-navy">
                        {offer.title}
                      </h3>
                    </div>
                    <p className="text-sm leading-relaxed text-ink-secondary">
                      {offer.description}
                    </p>
                  </li>
                );
              })}
            </ul>
          </PageContainer>
        </section>

        {/* 3. SERVICES: EDUCATION & CAREER */}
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
                {t.services.subtitle}
              </p>

              <div className="mt-[var(--space-4)] md:mt-[var(--space-6)] flex justify-center">
                <Tabs
                  activeId={activeServiceTab}
                  onChange={(id) => setActiveServiceTab(id as LandingService['slug'])}
                  items={[
                    {
                      id: 'education',
                      label: t.services.tabEducation,
                      icon: <GraduationCapIcon className="h-4 w-4" />,
                    },
                    {
                      id: 'carriere',
                      label: t.services.tabCareer,
                      icon: <FirstAidKitIcon className="h-4 w-4" />,
                    },
                  ]}
                />
              </div>
            </div>

            <LayoutGroup id="services-harmonized-showcase">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-[var(--space-5)] lg:gap-[var(--space-8)] items-stretch">
                {/* Explanation + CTA (start on Education, end on Career) */}
                <motion.div
                  key="services-explanation-col"
                  layout={!prefersReducedMotion}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { layout: { duration: 0.55, ease: [0.22, 1, 0.36, 1] } }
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
                          {activeService.note}
                        </p>
                        <Link
                          href={isCarriere ? '/register' : SIGN_UP_STUDENT}
                          className={`${primaryLink} origami-grad-deep text-ink-inverse hover:opacity-95 shadow-[var(--shadow-layer)] min-h-[44px] px-[var(--space-5)] text-sm w-full sm:w-auto lg:w-full`}
                        >
                          {activeService.cta}
                          <ArrowRightIcon className={arrowClass} aria-hidden="true" />
                        </Link>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </motion.div>

                {/* Picture (first on mobile, middle on desktop) */}
                <div className="order-1 lg:order-2 lg:col-span-4 flex">
                  <div className="relative w-full rounded-[var(--radius-xl)] overflow-hidden border border-line-subtle bg-surface-secondary shadow-[var(--shadow-soft)] h-[144px] sm:h-[200px] lg:h-full lg:min-h-[380px]">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.img
                        key={activeService.slug}
                        src={resolveAssetUrl(activeService.imageUrl)}
                        alt={activeService.imageAlt}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        initial={
                          prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 1.03 }
                        }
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

                {/* Check-marked points (end on Education, start on Career) */}
                <motion.div
                  key="services-points-col"
                  layout={!prefersReducedMotion}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { layout: { duration: 0.55, ease: [0.22, 1, 0.36, 1] } }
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
                      {activeService.points.map((point) => (
                        <li
                          key={point.title}
                          className="flex items-start gap-[var(--space-2)] min-w-0"
                        >
                          <CheckIcon
                            className="mt-0.5 h-4 w-4 shrink-0 text-brand-azure"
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
          </PageContainer>
        </section>

        {/* 4. WHAT MAKES MEDHQ DIFFERENT (auto-swiping carousel) */}
        <section className="relative py-[var(--space-12)] sm:py-[var(--space-16)] origami-grad-light overflow-hidden">
          <PageContainer className="relative z-10">
            <div className="text-center max-w-2xl mx-auto mb-[var(--space-8)] lg:mb-[var(--space-10)]">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-brand-navy">
                {t.why.title}
              </h2>
              <p className="mt-[var(--space-2)] text-sm sm:text-base text-brand-navy/85">
                {t.why.subtitle}
              </p>
            </div>

            <div
              ref={whyStageRef}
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
              <div className="relative h-[300px] sm:h-[345px] md:h-[365px] w-full overflow-x-clip select-none [mask-image:linear-gradient(to_right,transparent_0%,black_10%,black_90%,transparent_100%)]">
                {[-2, -1, 0, 1, 2].map((slot) => {
                  const vStep = virtualWhyStep + slot;
                  const itemIdx = ((vStep % totalWhy) + totalWhy) % totalWhy;
                  const item = pillars[itemIdx];
                  const isCenter = slot === 0;
                  const isEdge = Math.abs(slot) === 2;
                  const PillarIcon = PILLAR_ICONS[itemIdx % PILLAR_ICONS.length];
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

              <div className="-mt-4 sm:-mt-6 md:-mt-8 relative z-30 flex items-center justify-center gap-2">
                {pillars.map((pillar, idx) => {
                  const active = idx === activeWhyIndex;
                  return (
                    <button
                      key={pillar.index}
                      type="button"
                      aria-label={t.why.showPoint(idx + 1)}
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

        {/* 5. FOR TEACHERS */}
        <section
          id="enseignants"
          className="scroll-mt-[80px] py-[var(--space-12)] sm:py-[var(--space-16)]"
        >
          <PageContainer>
            <div className="relative rounded-[var(--radius-xl)] overflow-hidden origami-grad-deep p-[var(--space-8)] sm:p-[var(--space-12)] lg:p-[var(--space-16)] text-center shadow-[var(--shadow-soft)]">
              <GravityStarsBackground
                starsCount={45}
                starsSize={2.2}
                starsOpacity={0.85}
                glowIntensity={10}
                movementSpeed={0.3}
                mouseInfluence={140}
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
                  <Link
                    href={SIGN_UP_TEACHER}
                    className={`${primaryLink} bg-surface-primary text-brand-navy hover:bg-surface-secondary shadow-[var(--shadow-layer)] min-h-[48px] px-[var(--space-6)] text-base`}
                  >
                    {t.teachers.cta}
                    <ArrowRightIcon className={arrowClass} aria-hidden="true" />
                  </Link>
                  <Link
                    href="/login"
                    className={`${primaryLink} border border-brand-sky/50 text-ink-inverse hover:bg-surface-primary/10 min-h-[48px] px-[var(--space-6)] text-base`}
                  >
                    {t.teachers.signIn}
                  </Link>
                </div>
              </div>
            </div>
          </PageContainer>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default LandingPage;
