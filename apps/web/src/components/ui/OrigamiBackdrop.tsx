'use client';

import React, { useId } from 'react';

interface OrigamiBackdropProps {
  variant?: 'hero' | 'section' | 'corners' | 'corners-alt' | 'auth' | 'deep';
  className?: string;
}

interface CornerDefsProps {
  idPrefix: string;
}

const CornerDefs: React.FC<CornerDefsProps> = ({ idPrefix }) => (
  <defs>
    <linearGradient id={`${idPrefix}-light`} x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stopColor="var(--color-grad-light-start)" stopOpacity="0.52" />
      <stop offset="100%" stopColor="var(--color-grad-light-end)" stopOpacity="0.24" />
    </linearGradient>
    <linearGradient id={`${idPrefix}-deep`} x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stopColor="var(--color-grad-deep-start)" stopOpacity="0.1" />
      <stop offset="100%" stopColor="var(--color-grad-deep-end)" stopOpacity="0.04" />
    </linearGradient>
    <linearGradient id={`${idPrefix}-paper`} x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stopColor="var(--color-brand-white)" stopOpacity="0.9" />
      <stop offset="100%" stopColor="var(--color-grad-light-start)" stopOpacity="0.42" />
    </linearGradient>
    <filter id={`${idPrefix}-shadow`} x="-25%" y="-25%" width="150%" height="150%">
      <feDropShadow dx="0" dy="16" stdDeviation="24" floodColor="#1D4077" floodOpacity="0.06" />
    </filter>
  </defs>
);

/**
 * Spacious, calm, corner-anchored soft-origami compositions.
 * - Strict 45-degree geometry inspired by the MedHQ emblem
 * - Generous soft rounded corners (rx="72" and smooth Bezier triangle vertices)
 * - Self-contained SVG <defs> per element for reliable cross-browser gradients & shadows
 */
export const OrigamiBackdrop: React.FC<OrigamiBackdropProps> = ({
  variant = 'section',
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');

  if (variant === 'deep') {
    const deepId = `origami-${uid}-deep`;
    return (
      <div
        className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 1200 500"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full"
        >
          <defs>
            <linearGradient id={`${deepId}-l`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--color-grad-light-start)" stopOpacity="0.3" />
              <stop offset="100%" stopColor="var(--color-grad-light-end)" stopOpacity="0.12" />
            </linearGradient>
            <linearGradient id={`${deepId}-d`} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--color-grad-deep-end)" stopOpacity="0.52" />
              <stop offset="100%" stopColor="var(--color-grad-deep-start)" stopOpacity="0.2" />
            </linearGradient>
          </defs>

          {/* Left clean low-poly faceted wing */}
          <polygon points="0,0 340,0 175,225" fill={`url(#${deepId}-l)`} />
          <polygon points="0,0 175,225 0,395" fill={`url(#${deepId}-d)`} />
          <polygon points="0,395 175,225 310,500 0,500" fill={`url(#${deepId}-l)`} opacity="0.72" />

          {/* Right clean low-poly faceted wing */}
          <polygon points="900,0 1200,0 1200,275" fill={`url(#${deepId}-l)`} opacity="0.75" />
          <polygon points="900,0 1200,275 965,355" fill={`url(#${deepId}-d)`} />
          <polygon points="965,355 1200,275 1200,500 830,500" fill={`url(#${deepId}-l)`} />
        </svg>
      </div>
    );
  }

  const showTopRightBottomLeft =
    variant === 'hero' || variant === 'auth' || variant === 'corners';

  if (showTopRightBottomLeft) {
    const trId = `origami-${uid}-tr`;
    const blId = `origami-${uid}-bl`;

    return (
      <div
        className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
        aria-hidden="true"
      >
        {/* TOP-RIGHT CORNER: Large soft-rounded 45° sheet + clean folded wing */}
        <svg
          viewBox="0 0 640 640"
          className="absolute -top-20 -right-20 w-[380px] h-[380px] sm:w-[500px] sm:h-[500px] lg:w-[620px] lg:h-[620px]"
        >
          <CornerDefs idPrefix={trId} />
          <g filter={`url(#${trId}-shadow)`}>
            <rect
              x="215"
              y="-35"
              width="400"
              height="400"
              rx="74"
              transform="rotate(45 415 165)"
              fill={`url(#${trId}-light)`}
            />
            <path
              d="M312 36 L552 36 Q604 36 604 88 L604 328 Q604 374 564 334 L284 54 Q252 36 312 36 Z"
              fill={`url(#${trId}-paper)`}
            />
          </g>
        </svg>

        {/* BOTTOM-LEFT CORNER: Large soft-rounded diagonal fold */}
        <svg
          viewBox="0 0 640 640"
          className="absolute -bottom-24 -left-24 w-[360px] h-[360px] sm:w-[480px] sm:h-[480px] lg:w-[600px] lg:h-[600px]"
        >
          <CornerDefs idPrefix={blId} />
          <g filter={`url(#${blId}-shadow)`}>
            <rect
              x="20"
              y="245"
              width="400"
              height="400"
              rx="74"
              transform="rotate(45 220 445)"
              fill={`url(#${blId}-light)`}
            />
            <path
              d="M36 334 L36 552 Q36 604 88 604 L306 604 Q352 604 312 564 L76 328 Q36 288 36 334 Z"
              fill={`url(#${blId}-deep)`}
            />
          </g>
        </svg>
      </div>
    );
  }

  const tlId = `origami-${uid}-tl`;
  const brId = `origami-${uid}-br`;

  return (
    <div
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      aria-hidden="true"
    >
      {/* TOP-LEFT CORNER: Large soft-rounded origami planes */}
      <svg
        viewBox="0 0 640 640"
        className="absolute -top-24 -left-24 w-[360px] h-[360px] sm:w-[480px] sm:h-[480px] lg:w-[600px] lg:h-[600px]"
      >
        <CornerDefs idPrefix={tlId} />
        <g filter={`url(#${tlId}-shadow)`}>
          <rect
            x="20"
            y="-25"
            width="400"
            height="400"
            rx="74"
            transform="rotate(45 220 175)"
            fill={`url(#${tlId}-light)`}
          />
          <path
            d="M36 306 L36 88 Q36 36 88 36 L306 36 Q352 36 312 76 L76 312 Q36 352 36 306 Z"
            fill={`url(#${tlId}-paper)`}
          />
        </g>
      </svg>

      {/* BOTTOM-RIGHT CORNER: Large soft-rounded layered planes */}
      <svg
        viewBox="0 0 640 640"
        className="absolute -bottom-24 -right-24 w-[380px] h-[380px] sm:w-[500px] sm:h-[500px] lg:w-[620px] lg:h-[620px]"
      >
        <CornerDefs idPrefix={brId} />
        <g filter={`url(#${brId}-shadow)`}>
          <rect
            x="215"
            y="245"
            width="400"
            height="400"
            rx="74"
            transform="rotate(45 415 445)"
            fill={`url(#${brId}-light)`}
          />
          <path
            d="M604 334 L604 552 Q604 604 552 604 L334 604 Q288 604 328 564 L564 328 Q604 288 604 334 Z"
            fill={`url(#${brId}-deep)`}
          />
        </g>
      </svg>
    </div>
  );
};
