'use client';

import React, { useRef, useState } from 'react';
import Image from 'next/image';
import { ArrowRightIcon, CheckIcon } from '@phosphor-icons/react';
import { Button } from '@/components/ui';
import type { ServiceSpotlightCopy } from './landingTranslations';

type ServiceTone = 'education' | 'carriere';

const SPOTLIGHT_TONES: Record<
  ServiceTone,
  {
    hoverColor: string;
  }
> = {
  education: {
    hoverColor: '#81C1D9',
  },
  carriere: {
    hoverColor: '#2563EB',
  },
};

const POINTS_CARD_STYLES: Record<
  ServiceTone,
  {
    surfaceClass: string;
    headingClass: string;
    iconClass: string;
    labelClass: string;
    bodyClass: string;
  }
> = {
  education: {
    surfaceClass: 'bg-[#64748B]',
    headingClass: 'text-white',
    iconClass: 'text-white',
    labelClass: 'text-white',
    bodyClass: 'text-white/90',
  },
  carriere: {
    surfaceClass: 'bg-[linear-gradient(135deg,#142B4D_0%,#183961_52%,#336F99_80%,#81C1D9_100%)]',
    headingClass: 'text-white',
    iconClass: 'text-[#81C1D9]',
    labelClass: 'text-white',
    bodyClass: 'text-white/90',
  },
};

interface ServiceSpotlightCardProps {
  tone: ServiceTone;
  copy: ServiceSpotlightCopy;
  ctaLabel: string;
  isAr: boolean;
  isActive: boolean;
  onCtaClick: () => void;
  onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => void;
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
  className?: string;
}

/** Compact borderless service card whose solid brand color slides up on hover/focus/tap. */
const ServiceSpotlightCard: React.FC<ServiceSpotlightCardProps> = ({
  tone,
  copy,
  ctaLabel,
  isAr,
  isActive,
  onCtaClick,
  onPointerDown,
  onClick,
  className = '',
}) => {
  const styles = SPOTLIGHT_TONES[tone];

  return (
    <div
      data-active={isActive ? 'true' : 'false'}
      data-tone={tone}
      className={[
        'service-spotlight-card group relative overflow-hidden rounded-[var(--radius-lg)]',
        'bg-[#DBEAFE] p-4 sm:p-5 min-h-[176px] sm:min-h-[184px] w-full',
        'flex flex-col justify-between gap-3 text-start cursor-pointer select-none',
        className,
      ].join(' ')}
    >
      <span
        aria-hidden="true"
        className="service-spotlight-curtain pointer-events-none absolute inset-0 z-0"
        style={{ backgroundColor: styles.hoverColor }}
      />

      <Image
        src={
          tone === 'education'
            ? '/assets/images/education-illustration.png'
            : '/assets/images/career-growth-illustration.png'
        }
        alt=""
        aria-hidden="true"
        width={tone === 'education' ? 1039 : 886}
        height={tone === 'education' ? 742 : 768}
        className="service-spotlight-illustration pointer-events-none absolute -bottom-2 -right-7 z-0 h-auto w-48 object-contain transition-opacity duration-300 sm:-bottom-1 sm:-right-9 sm:w-56"
      />

      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[3] bg-white/5 backdrop-blur-[4px]"
      />

      <button
        type="button"
        aria-label={copy.title}
        aria-expanded={isActive}
        aria-controls={`service-description-${tone}`}
        onPointerDown={onPointerDown}
        onClick={onClick}
        className="absolute inset-0 z-[1] rounded-[var(--radius-lg)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-azure"
      />

      <span className="pointer-events-none relative z-10 block w-full">
        <span className="service-spotlight-title block font-[var(--font-display)] text-xl sm:text-2xl font-bold leading-tight tracking-tight">
          {copy.title}
        </span>
        <span className="service-spotlight-subtitle mt-1 block text-xs font-medium leading-snug">
          {copy.subtitle}
        </span>
      </span>

      <span className="pointer-events-none relative z-10 block w-full flex-1 pt-2">
        <span
          id={`service-description-${tone}`}
          className="service-spotlight-reveal block text-[13px] sm:text-sm font-normal leading-relaxed text-white/95"
        >
          {copy.hoverDescription}
        </span>
      </span>

      <span className="relative z-20">
        <Button
          variant="inverse"
          size="sm"
          onClick={onCtaClick}
          rightIcon={<ArrowRightIcon className={`h-3.5 w-3.5 ${isAr ? 'rotate-180' : ''}`} aria-hidden="true" />}
          className="service-spotlight-cta !min-h-[40px] !px-3 text-xs"
        >
          {ctaLabel}
        </Button>
      </span>
    </div>
  );
};

interface ServicePointsCardProps {
  tone: ServiceTone;
  copy: ServiceSpotlightCopy;
  isAr: boolean;
  className?: string;
}

/** Compact borderless rectangle listing the deliverables of each service pillar. */
const ServicePointsCard: React.FC<ServicePointsCardProps> = ({
  tone,
  copy,
  isAr,
  className = '',
}) => {
  const styles = POINTS_CARD_STYLES[tone];
  const colonSeparator = isAr ? ':' : ' :';

  return (
    <div
      className={[
        'rounded-[var(--radius-lg)] p-4 sm:p-5 flex flex-col justify-center',
        styles.surfaceClass,
        className,
      ].join(' ')}
    >
      <h3 className={`text-base sm:text-lg font-bold leading-snug mb-2 ${styles.headingClass}`}>
        {copy.pointsHeading}
      </h3>
      <ul className="space-y-1.5">
        {copy.points.map((point) => (
          <li key={point.label} className="flex items-start gap-2.5 min-w-0">
            <CheckIcon
              className={`mt-0.5 h-4 w-4 shrink-0 ${styles.iconClass}`}
              weight="bold"
              aria-hidden="true"
            />
            <p className={`text-[13px] sm:text-sm leading-snug min-w-0 ${styles.bodyClass}`}>
              <span className={`font-semibold ${styles.labelClass}`}>
                {point.label}
                {colonSeparator}
              </span>{' '}
              {point.description}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
};

export interface ServicesBentoGridProps {
  education: ServiceSpotlightCopy;
  carriere: ServiceSpotlightCopy;
  isAr: boolean;
  educationCta: string;
  careerCta: string;
  onStartEducation: () => void;
  onExploreOpportunities: () => void;
}

/** Compact 4-rectangle staggered grid pairing each service spotlight card with its scope points. */
export const ServicesBentoGrid: React.FC<ServicesBentoGridProps> = ({
  education,
  carriere,
  isAr,
  educationCta,
  careerCta,
  onStartEducation,
  onExploreOpportunities,
}) => {
  const [activeCard, setActiveCard] = useState<ServiceTone | null>(null);
  const pointerTypeRef = useRef<string>('');

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    pointerTypeRef.current = e.pointerType;
  };

  const handleCardClick = (tone: ServiceTone) => (e: React.MouseEvent<HTMLButtonElement>) => {
    const isKeyboardActivation = e.detail === 0;
    const isTouchOrPen = pointerTypeRef.current !== '' && pointerTypeRef.current !== 'mouse';
    pointerTypeRef.current = '';

    if (isKeyboardActivation || isTouchOrPen) {
      setActiveCard((prev) => (prev === tone ? null : tone));
    }
  };

  return (
    <div className="grid w-full grid-cols-1 lg:grid-cols-5 gap-4 items-stretch">
      {/* Row 1, Left (Big): Education points (#64748B) */}
      <ServicePointsCard
        tone="education"
        copy={education}
        isAr={isAr}
        className="order-2 lg:order-1 lg:col-span-3"
      />

      {/* Row 1, Right (Compact): Éducation hover card (#2563EB slide-up) */}
      <ServiceSpotlightCard
        tone="education"
        copy={education}
        ctaLabel={educationCta}
        isAr={isAr}
        isActive={activeCard === 'education'}
        onCtaClick={onStartEducation}
        onPointerDown={handlePointerDown}
        onClick={handleCardClick('education')}
        className="order-1 lg:order-2 lg:col-span-2"
      />

      {/* Row 2, Left (Compact): Carrière hover card (#142B4D slide-up) */}
      <ServiceSpotlightCard
        tone="carriere"
        copy={carriere}
        ctaLabel={careerCta}
        isAr={isAr}
        isActive={activeCard === 'carriere'}
        onCtaClick={onExploreOpportunities}
        onPointerDown={handlePointerDown}
        onClick={handleCardClick('carriere')}
        className="order-3 lg:order-3 lg:col-span-2"
      />

      {/* Row 2, Right (Big): Carrière / services points (#142B4D -> #81C1D9) */}
      <ServicePointsCard
        tone="carriere"
        copy={carriere}
        isAr={isAr}
        className="order-4 lg:order-4 lg:col-span-3"
      />
    </div>
  );
};
