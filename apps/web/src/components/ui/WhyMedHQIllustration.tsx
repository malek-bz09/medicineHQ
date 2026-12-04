'use client';

import React, { useId } from 'react';
import { useLocale } from 'next-intl';

const STRINGS = {
  fr: {
    coursesQcm: 'Cours & QCM',
    ecosTutoring: 'ECOS & Tutorat',
    internshipsResearch: 'Stages & Recherche',
  },
  ar: {
    coursesQcm: 'دروس وأسئلة متعددة الخيارات',
    ecosTutoring: 'ECOS وتأطير',
    internshipsResearch: 'تربصات وبحث',
  },
} as const;

export type WhyMedHQIllustrationVariant = '01' | '02' | '03';

interface WhyMedHQIllustrationProps {
  variant: WhyMedHQIllustrationVariant;
  className?: string;
}

export const WhyMedHQIllustration: React.FC<WhyMedHQIllustrationProps> = ({
  variant,
  className = '',
}) => {
  const s = STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
  const uid = useId().replace(/:/g, '');
  const navyGradId = `why-navy-grad-${uid}`;
  const azureGradId = `why-azure-grad-${uid}`;
  const sheetGradId = `why-sheet-grad-${uid}`;
  const softGlowId = `why-soft-glow-${uid}`;

  return (
    <svg
      viewBox="0 0 420 340"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`w-full h-full max-w-[420px] select-none overflow-visible ${className}`}
    >
      <defs>
        <linearGradient id={navyGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="var(--color-brand-azure)" />
          <stop offset="100%" stopColor="var(--color-brand-navy)" />
        </linearGradient>

        <linearGradient id={azureGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="var(--color-grad-light-start)" />
          <stop offset="100%" stopColor="var(--color-brand-azure)" />
        </linearGradient>

        <linearGradient id={sheetGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="var(--color-brand-white)" stopOpacity="0.96" />
          <stop offset="100%" stopColor="var(--color-surface-secondary)" stopOpacity="0.92" />
        </linearGradient>

        <radialGradient id={softGlowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--color-brand-white)" stopOpacity="0.65" />
          <stop offset="65%" stopColor="var(--color-brand-white)" stopOpacity="0.18" />
          <stop offset="100%" stopColor="var(--color-brand-white)" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Ambient radial light behind illustration */}
      <circle cx="210" cy="170" r="158" fill={`url(#${softGlowId})`} />

      {variant === '01' && (
        <g>
          {/* Back folded theory sheet */}
          <g transform="translate(56, 44) rotate(-5 110 110)">
            <path
              d="M16 0H186L216 30V212C216 220.837 208.837 228 200 228H16C7.163 228 0 220.837 0 212V16C0 7.163 7.163 0 16 0Z"
              fill={`url(#${sheetGradId})`}
              stroke="var(--color-brand-navy)"
              strokeOpacity="0.12"
              strokeWidth="1.5"
            />
            {/* Origami folded corner */}
            <path
              d="M186 0V22C186 26.418 189.582 30 194 30H216L186 0Z"
              fill="var(--color-brand-sky)"
              fillOpacity="0.55"
            />
            {/* Module header lines */}
            <rect
              x="24"
              y="28"
              width="76"
              height="8"
              rx="4"
              fill="var(--color-brand-azure)"
              fillOpacity="0.35"
            />
            <rect
              x="24"
              y="46"
              width="134"
              height="10"
              rx="5"
              fill="var(--color-brand-navy)"
              fillOpacity="0.8"
            />
            {/* ECG trace card inside theory sheet */}
            <rect
              x="24"
              y="74"
              width="168"
              height="64"
              rx="12"
              fill="var(--color-grad-light-start)"
              fillOpacity="0.6"
            />
            <path
              d="M36 108H66L76 92L88 124L98 84L109 116L118 108H180"
              stroke="var(--color-brand-azure)"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Theory text bars */}
            <rect
              x="24"
              y="156"
              width="150"
              height="7"
              rx="3.5"
              fill="var(--color-brand-navy)"
              fillOpacity="0.22"
            />
            <rect
              x="24"
              y="173"
              width="118"
              height="7"
              rx="3.5"
              fill="var(--color-brand-navy)"
              fillOpacity="0.16"
            />
            <rect
              x="24"
              y="190"
              width="134"
              height="7"
              rx="3.5"
              fill="var(--color-brand-navy)"
              fillOpacity="0.12"
            />
          </g>

          {/* Front QCM & Clinical Practice Sheet */}
          <g transform="translate(182, 92) rotate(3 95 95)">
            <path
              d="M16 0H168L196 28V192C196 200.837 188.837 208 180 208H16C7.163 208 0 200.837 0 192V16C0 7.163 7.163 0 16 0Z"
              fill="var(--color-brand-white)"
              stroke="var(--color-brand-azure)"
              strokeOpacity="0.28"
              strokeWidth="1.5"
            />
            <path
              d="M168 0V20C168 24.418 171.582 28 176 28H196L168 0Z"
              fill="var(--color-brand-azure)"
              fillOpacity="0.25"
            />

            {/* Header */}
            <rect
              x="22"
              y="26"
              width="98"
              height="9"
              rx="4.5"
              fill="var(--color-brand-navy)"
              fillOpacity="0.85"
            />

            {/* QCM Item 1 (checked) */}
            <circle cx="32" cy="66" r="10" fill={`url(#${navyGradId})`} />
            <path
              d="M27.5 66.2L30.8 69.5L36.8 63"
              stroke="var(--color-brand-white)"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect
              x="52"
              y="62"
              width="116"
              height="8"
              rx="4"
              fill="var(--color-brand-navy)"
              fillOpacity="0.72"
            />

            {/* QCM Item 2 (checked) */}
            <circle cx="32" cy="102" r="10" fill="var(--color-brand-azure)" />
            <path
              d="M27.5 102.2L30.8 105.5L36.8 99"
              stroke="var(--color-brand-white)"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect
              x="52"
              y="98"
              width="98"
              height="8"
              rx="4"
              fill="var(--color-brand-navy)"
              fillOpacity="0.45"
            />

            {/* QCM Item 3 (outline) */}
            <circle
              cx="32"
              cy="138"
              r="9"
              stroke="var(--color-brand-navy)"
              strokeOpacity="0.28"
              strokeWidth="2"
            />
            <rect
              x="52"
              y="134"
              width="108"
              height="8"
              rx="4"
              fill="var(--color-brand-navy)"
              fillOpacity="0.22"
            />

            {/* Progress bar */}
            <rect
              x="22"
              y="172"
              width="152"
              height="8"
              rx="4"
              fill="var(--color-grad-light-start)"
            />
            <rect
              x="22"
              y="172"
              width="112"
              height="8"
              rx="4"
              fill={`url(#${navyGradId})`}
            />
          </g>

          {/* Subtle floating medical cross accent */}
          <g transform="translate(318, 46)">
            <circle cx="24" cy="24" r="24" fill="var(--color-brand-white)" fillOpacity="0.88" />
            <path
              d="M24 14V34M14 24H34"
              stroke="var(--color-brand-azure)"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
          </g>
        </g>
      )}

      {variant === '02' && (
        <g>
          {/* Dashed academic verification orbit */}
          <circle
            cx="210"
            cy="170"
            r="116"
            stroke="var(--color-brand-navy)"
            strokeOpacity="0.16"
            strokeWidth="2"
            strokeDasharray="6 8"
          />

          {/* Left floating Student Card */}
          <g transform="translate(38, 120)">
            <rect
              x="0"
              y="0"
              width="108"
              height="100"
              rx="18"
              fill={`url(#${sheetGradId})`}
              stroke="var(--color-brand-navy)"
              strokeOpacity="0.14"
              strokeWidth="1.5"
            />
            <circle cx="54" cy="36" r="16" fill="var(--color-grad-light-start)" />
            <circle cx="54" cy="31" r="6" fill="var(--color-brand-azure)" />
            <path
              d="M42 46C44.5 41 49 39 54 39C59 39 63.5 41 66 46"
              stroke="var(--color-brand-azure)"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <rect
              x="22"
              y="64"
              width="64"
              height="7"
              rx="3.5"
              fill="var(--color-brand-navy)"
              fillOpacity="0.72"
            />
            <rect
              x="30"
              y="78"
              width="48"
              height="6"
              rx="3"
              fill="var(--color-brand-navy)"
              fillOpacity="0.25"
            />
          </g>

          {/* Right floating Teacher Card */}
          <g transform="translate(274, 120)">
            <rect
              x="0"
              y="0"
              width="108"
              height="100"
              rx="18"
              fill={`url(#${sheetGradId})`}
              stroke="var(--color-brand-navy)"
              strokeOpacity="0.14"
              strokeWidth="1.5"
            />
            <circle cx="54" cy="36" r="16" fill="var(--color-grad-light-start)" />
            <circle cx="54" cy="31" r="6" fill="var(--color-brand-navy)" />
            <path
              d="M42 46C44.5 41 49 39 54 39C59 39 63.5 41 66 46"
              stroke="var(--color-brand-navy)"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <rect
              x="20"
              y="64"
              width="68"
              height="7"
              rx="3.5"
              fill="var(--color-brand-navy)"
              fillOpacity="0.72"
            />
            <rect
              x="28"
              y="78"
              width="52"
              height="6"
              rx="3"
              fill="var(--color-brand-azure)"
              fillOpacity="0.55"
            />
          </g>

          {/* Center Soft Origami Verification Shield */}
          <g transform="translate(148, 72)">
            {/* Outer soft halo */}
            <path
              d="M62 8L116 30V88C116 132 90 166 62 184C34 166 8 132 8 88V30L62 8Z"
              fill="var(--color-brand-white)"
              fillOpacity="0.92"
            />
            {/* Left facet */}
            <path
              d="M62 16L16 35V87C16 126 39 156 62 173V16Z"
              fill={`url(#${navyGradId})`}
            />
            {/* Right facet (origami crease contrast) */}
            <path
              d="M62 16L108 35V87C108 126 85 156 62 173V16Z"
              fill="var(--color-brand-navy)"
            />
            {/* Center verification emblem */}
            <circle cx="62" cy="88" r="26" fill="var(--color-brand-white)" />
            <path
              d="M50 89L58.5 97.5L75 80"
              stroke="var(--color-brand-azure)"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>

          {/* Connecting verification ticks */}
          <circle cx="146" cy="170" r="5" fill="var(--color-brand-azure)" />
          <circle cx="274" cy="170" r="5" fill="var(--color-brand-azure)" />
        </g>
      )}

      {variant === '03' && (
        <g>
          {/* Three softly overlapping Venn circles inspired by reference graphic */}
          {/* Top-left: Cours & QCM */}
          <circle
            cx="154"
            cy="132"
            r="96"
            fill="var(--color-brand-azure)"
            fillOpacity="0.86"
          />
          {/* Top-right: ECOS & Tutorat */}
          <circle
            cx="266"
            cy="132"
            r="96"
            fill="var(--color-brand-navy)"
            fillOpacity="0.86"
          />
          {/* Bottom: Stages & Recherche */}
          <circle
            cx="210"
            cy="218"
            r="96"
            fill={`url(#${azureGradId})`}
            fillOpacity="0.88"
          />

          {/* Bright white center intersection petal */}
          <path
            d="M210 112C232 132 246 158 248 188C236 196 223 200 210 200C197 200 184 196 172 188C174 158 188 132 210 112Z"
            fill="var(--color-brand-white)"
            fillOpacity="0.96"
          />

          {/* Center MedHQ origami star mark */}
          <g transform="translate(194, 152)">
            <path
              d="M16 0L21 11L32 16L21 21L16 32L11 21L0 16L11 11L16 0Z"
              fill="var(--color-brand-navy)"
            />
            <circle cx="16" cy="16" r="3.5" fill="var(--color-brand-azure)" />
          </g>

          {/* Top-left icon + label: Cours & QCM */}
          <g transform="translate(94, 82)">
            <rect
              x="16"
              y="0"
              width="28"
              height="22"
              rx="4"
              stroke="var(--color-brand-white)"
              strokeWidth="2.4"
            />
            <path
              d="M30 0V22M22 8H26M34 8H38"
              stroke="var(--color-brand-white)"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <text
              x="30"
              y="42"
              textAnchor="middle"
              fill="var(--color-brand-white)"
              fontSize="13.5"
              fontWeight="700"
              fontFamily="var(--font-display)"
            >
              {s.coursesQcm}
            </text>
          </g>

          {/* Top-right icon + label: ECOS & Tutorat */}
          <g transform="translate(266, 82)">
            <circle
              cx="30"
              cy="8"
              r="6"
              stroke="var(--color-brand-white)"
              strokeWidth="2.4"
            />
            <path
              d="M19 23C21 18 25 16 30 16C35 16 39 18 41 23"
              stroke="var(--color-brand-white)"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <text
              x="30"
              y="42"
              textAnchor="middle"
              fill="var(--color-brand-white)"
              fontSize="13.5"
              fontWeight="700"
              fontFamily="var(--font-display)"
            >
              {s.ecosTutoring}
            </text>
          </g>

          {/* Bottom icon + label: Stages & Recherche */}
          <g transform="translate(160, 232)">
            <path
              d="M50 0V16M42 8H58"
              stroke="var(--color-brand-white)"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <text
              x="50"
              y="36"
              textAnchor="middle"
              fill="var(--color-brand-white)"
              fontSize="13.5"
              fontWeight="700"
              fontFamily="var(--font-display)"
            >
              {s.internshipsResearch}
            </text>
          </g>
        </g>
      )}
    </svg>
  );
};
