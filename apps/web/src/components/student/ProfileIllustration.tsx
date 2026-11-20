'use client';

import React, { useId } from 'react';

interface ProfileIllustrationProps {
  className?: string;
}

/**
 * Simple Soft-Origami SVG illustration for the right side of the Student Profile page.
 * Matches MedHQ's clinical navy / azure / sky palette without enclosing card clutter.
 */
export const ProfileIllustration: React.FC<ProfileIllustrationProps> = ({
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const navyGradId = `profile-navy-${uid}`;
  const sheetGradId = `profile-sheet-${uid}`;
  const glowId = `profile-glow-${uid}`;

  return (
    <svg
      viewBox="0 0 380 340"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`w-full max-w-[360px] h-auto select-none overflow-visible ${className}`}
    >
      <defs>
        <linearGradient id={navyGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="var(--color-brand-azure)" />
          <stop offset="100%" stopColor="var(--color-brand-navy)" />
        </linearGradient>

        <linearGradient id={sheetGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="var(--color-brand-white)" stopOpacity="0.98" />
          <stop offset="100%" stopColor="var(--color-surface-secondary)" stopOpacity="0.94" />
        </linearGradient>

        <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--color-brand-white)" stopOpacity="0.8" />
          <stop offset="65%" stopColor="var(--color-grad-light-start)" stopOpacity="0.35" />
          <stop offset="100%" stopColor="var(--color-grad-light-start)" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft ambient aura */}
      <circle cx="190" cy="170" r="150" fill={`url(#${glowId})`} />

      {/* Back tilted academic record sheet */}
      <g transform="translate(56, 36) rotate(-5 110 120)">
        <rect
          x="0"
          y="0"
          width="216"
          height="248"
          rx="20"
          fill="var(--color-grad-light-start)"
          fillOpacity="0.6"
          stroke="var(--color-brand-navy)"
          strokeOpacity="0.1"
          strokeWidth="1.5"
        />
        <rect
          x="26"
          y="34"
          width="88"
          height="8"
          rx="4"
          fill="var(--color-brand-azure)"
          fillOpacity="0.28"
        />
        <rect
          x="26"
          y="54"
          width="138"
          height="9"
          rx="4.5"
          fill="var(--color-brand-navy)"
          fillOpacity="0.18"
        />
      </g>

      {/* Front Origami Student ID / Academic Card */}
      <g transform="translate(90, 56) rotate(2 110 115)">
        <path
          d="M18 0H194L224 30V222C224 231.941 215.941 240 206 240H18C8.059 240 0 231.941 0 222V18C0 8.059 8.059 0 18 0Z"
          fill={`url(#${sheetGradId})`}
          stroke="var(--color-brand-navy)"
          strokeOpacity="0.12"
          strokeWidth="1.5"
        />
        {/* Origami folded top-right corner */}
        <path
          d="M194 0V22C194 26.418 197.582 30 202 30H224L194 0Z"
          fill="var(--color-brand-sky)"
          fillOpacity="0.55"
        />

        {/* Avatar emblem */}
        <circle cx="112" cy="72" r="34" fill="var(--color-grad-light-start)" />
        <circle cx="112" cy="64" r="11" fill={`url(#${navyGradId})`} />
        <path
          d="M90 93C94.5 82.5 102.5 78 112 78C121.5 78 129.5 82.5 134 93"
          stroke={`url(#${navyGradId})`}
          strokeWidth="5"
          strokeLinecap="round"
        />

        {/* Name & university bars */}
        <rect
          x="50"
          y="124"
          width="124"
          height="10"
          rx="5"
          fill="var(--color-brand-navy)"
          fillOpacity="0.82"
        />
        <rect
          x="66"
          y="144"
          width="92"
          height="7"
          rx="3.5"
          fill="var(--color-brand-azure)"
          fillOpacity="0.48"
        />

        {/* Academic metadata rows */}
        <rect
          x="28"
          y="174"
          width="168"
          height="36"
          rx="10"
          fill="var(--color-brand-white)"
          stroke="var(--color-brand-navy)"
          strokeOpacity="0.08"
          strokeWidth="1.2"
        />
        <circle cx="48" cy="192" r="7" fill="var(--color-brand-azure)" fillOpacity="0.2" />
        <circle cx="48" cy="192" r="3" fill="var(--color-brand-azure)" />
        <rect
          x="66"
          y="188"
          width="106"
          height="8"
          rx="4"
          fill="var(--color-brand-navy)"
          fillOpacity="0.25"
        />
      </g>

      {/* Floating verified badge accent */}
      <g transform="translate(278, 42)">
        <circle
          cx="24"
          cy="24"
          r="24"
          fill="var(--color-brand-white)"
          stroke="var(--color-brand-navy)"
          strokeOpacity="0.1"
          strokeWidth="1.5"
        />
        <circle cx="24" cy="24" r="16" fill={`url(#${navyGradId})`} />
        <path
          d="M17.5 24.5L22 29L31 19.5"
          stroke="var(--color-brand-white)"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* Floating medical cross accent bottom-left */}
      <g transform="translate(46, 224)">
        <circle
          cx="22"
          cy="22"
          r="22"
          fill="var(--color-brand-white)"
          stroke="var(--color-brand-azure)"
          strokeOpacity="0.25"
          strokeWidth="1.5"
        />
        <path
          d="M22 13V31M13 22H31"
          stroke="var(--color-brand-azure)"
          strokeWidth="3.8"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
};
