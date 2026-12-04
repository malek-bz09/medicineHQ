'use client';

import React, { useId } from 'react';

const WORDMARK_MED = 'Med';
const WORDMARK_HQ = 'HQ';
const TAGLINE = 'Learn, Practice, excel';

interface MedHQLogoProps {
  variant?: 'default' | 'inverse';
  showTagline?: boolean;
  markOnly?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const MedHQLogo: React.FC<MedHQLogoProps> = ({
  variant = 'default',
  showTagline = false,
  markOnly = false,
  size = 'md',
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const lightGradId = `medhq-light-facet-${uid}`;
  const deepGradId = `medhq-deep-facet-${uid}`;

  const iconDimensions =
    size === 'sm' ? 'h-7 w-7 sm:h-8 sm:w-8' : size === 'lg' ? 'h-12 w-12' : 'h-9 w-9';
  const wordmarkSize =
    size === 'sm'
      ? 'text-[1.125rem] sm:text-[1.25rem]'
      : size === 'lg'
        ? 'text-[1.875rem]'
        : 'text-[1.5rem]';

  const medColor = variant === 'inverse' ? 'text-ink-inverse' : 'text-[#1D4077]';
  const hqColor = variant === 'inverse' ? 'text-[#81C1D9]' : 'text-[#078AC7]';
  const taglineColor =
    variant === 'inverse' ? 'text-ink-inverse-muted' : 'text-ink-secondary';

  return (
    <span className={`inline-flex items-center gap-2 sm:gap-2.5 select-none whitespace-nowrap shrink-0 ${className}`}>
      {/* Origami Wing Mark faithful to the attached MedHQ logo */}
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconDimensions} shrink-0`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={lightGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#D6EAF6" />
            <stop offset="100%" stopColor="#84C1DA" />
          </linearGradient>
          <linearGradient id={deepGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#008CCB" />
            <stop offset="100%" stopColor="#003A75" />
          </linearGradient>
        </defs>
        {/* Top-left light folded wing */}
        <path
          d="M6 15.5C6 12.8 9.2 11.4 11.1 13.3L19.5 21.7C20.3 22.5 20.8 23.6 20.8 24.7V34.5C20.8 36.8 18 37.9 16.4 36.3L7.2 27.1C6.4 26.3 6 25.2 6 24.1V15.5Z"
          fill={`url(#${lightGradId})`}
        />
        {/* Central deep folded wing */}
        <path
          d="M23.5 9.5C23.5 6.8 26.7 5.5 28.6 7.4L42.8 21.6C43.6 22.4 44.1 23.5 44.1 24.7V36.2C44.1 38 42.6 39.5 40.8 39.5H26.8C25 39.5 23.5 38 23.5 36.2V9.5Z"
          fill={`url(#${deepGradId})`}
        />
        {/* Bottom-left light folded triangle */}
        <path
          d="M11.8 41.8H37.8C40.1 41.8 41.2 44.6 39.6 46.2L26.6 59.2C25.3 60.5 23.2 60.5 21.9 59.2L9.9 47.2C8.3 45.6 9.5 41.8 11.8 41.8Z"
          fill={`url(#${lightGradId})`}
        />
        {/* Right-top deep facet */}
        <path
          d="M47 26.2C47 23.8 49.9 22.6 51.6 24.3L59.4 32.1C61.1 33.8 59.9 36.7 57.5 36.7H49.7C48.2 36.7 47 35.5 47 34V26.2Z"
          fill={`url(#${deepGradId})`}
        />
        {/* Right-bottom deep drop facet */}
        <path
          d="M47.2 42.2C47.2 40.4 49.3 39.5 50.6 40.8L56.8 47C58.6 48.8 58.6 51.7 56.8 53.5C55 55.3 52.1 55.3 50.3 53.5L47.9 51.1C47.4 50.6 47.2 49.9 47.2 49.2V42.2Z"
          fill={`url(#${deepGradId})`}
        />
      </svg>

      {!markOnly && (
        <span className="flex flex-col leading-none">
          <span
            className={`font-[var(--font-display)] font-bold tracking-tight ${wordmarkSize}`}
          >
            <span className={medColor}>{WORDMARK_MED}</span>
            <span className={hqColor}>{WORDMARK_HQ}</span>
          </span>
          {showTagline && (
            <span
              className={`mt-1 text-xs font-medium tracking-normal ${taglineColor}`}
            >
              {TAGLINE}
            </span>
          )}
        </span>
      )}
    </span>
  );
};
