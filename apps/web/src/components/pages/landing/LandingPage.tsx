'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { motion, useInView, useReducedMotion } from 'motion/react';
import {
  ArrowRightIcon,
  BookOpenIcon,
  BriefcaseIcon,
  BuildingsIcon,
  GraduationCapIcon,
  ListChecksIcon,
  ShieldCheckIcon,
  StethoscopeIcon,
} from '@phosphor-icons/react';
import { Footer, Navbar, PageContainer } from '@/components/layout';
import {
  RotatingText,
  RotatingTextContainer,
} from '@/components/animate-ui/primitives/texts/rotating';
import { GravityStarsBackground } from '@/components/ui';
import { Link } from '@/i18n/navigation';
import {
  LANDING_STRINGS_AR,
  LANDING_STRINGS_FR,
  type LandingOffer,
} from './landingTranslations';
import { ServicesBentoGrid } from './ServicesBentoGrid';

const SIGN_UP_STUDENT = '/register?role=student';
const SIGN_UP_TEACHER = '/register?role=teacher';

const OFFER_ICONS: Record<LandingOffer['id'], typeof StethoscopeIcon> = {
  theory: BookOpenIcon,
  practice: StethoscopeIcon,
  qcm: ListChecksIcon,
  opportunities: BriefcaseIcon,
};

const PILLAR_ICONS = [ShieldCheckIcon, BuildingsIcon, StethoscopeIcon] as const;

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

  return (
    <div className="min-h-screen flex flex-col bg-surface-canvas">
      <Navbar />

      <main className="flex-1">
        {/* 1. HERO */}
        <section
          id="hero"
          className="relative overflow-hidden -mt-[42px] md:-mt-[46px] min-h-[420px] sm:min-h-[470px] lg:min-h-[520px] flex items-start pt-[104px] sm:pt-[110px] lg:pt-[116px] pb-8 sm:pb-10 lg:pb-12"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-br from-brand-sky to-brand-white"
          />

          <PageContainer className="relative z-10 w-full">
            <div
              dir="ltr"
              className="grid w-full grid-cols-1 items-center gap-8 lg:items-stretch lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)] lg:gap-10"
            >
              <div dir={isAr ? 'rtl' : 'ltr'} className="flex flex-col items-start text-start">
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
                  <Link
                    href={SIGN_UP_STUDENT}
                    className={`${primaryLink} origami-grad-deep text-ink-inverse hover:opacity-95 shadow-[var(--shadow-soft)] min-h-[42px] sm:min-h-[46px] px-5 sm:px-6 text-sm`}
                  >
                    <GraduationCapIcon className="h-4 w-4" aria-hidden="true" />
                    {t.hero.signUpStudent}
                  </Link>
                  <Link
                    href={SIGN_UP_TEACHER}
                    className={`${primaryLink} border bg-white/80 backdrop-blur-sm text-brand-navy border-brand-navy/25 hover:bg-white hover:border-brand-azure min-h-[42px] sm:min-h-[46px] px-5 sm:px-6 text-sm`}
                  >
                    <StethoscopeIcon className="h-4 w-4" aria-hidden="true" />
                    {t.hero.signUpTeacher}
                  </Link>
                </div>
                <p className="mt-3 text-sm text-brand-navy/80">
                  {t.hero.haveAccount}{' '}
                  <Link
                    href="/login"
                    className="font-semibold text-brand-navy underline-offset-4 hover:underline"
                  >
                    {t.hero.signIn}
                  </Link>
                </p>
              </div>

              <div className="relative mx-auto w-full max-w-[460px] lg:mx-0 lg:min-h-0">
                <div className="flex flex-col items-center lg:absolute lg:inset-0 lg:flex lg:h-full lg:min-h-0">
                  <img
                    src="/assets/images/hero-medical-dashboard.png"
                    alt={t.hero.imageAlt}
                    width={1365}
                    height={768}
                    loading="eager"
                    decoding="async"
                    className="h-auto w-full object-contain lg:h-0 lg:min-h-0 lg:flex-1 lg:scale-[1.16]"
                  />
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
              educationHref={SIGN_UP_STUDENT}
              careerHref="/register"
            />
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
