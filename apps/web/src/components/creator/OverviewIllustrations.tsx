'use client';

import React, { useId } from 'react';

export interface HeroBiotechBackdropProps {
  className?: string;
  variant?: 'hero' | 'fullPage';
}

export const HeroBiotechBackdrop: React.FC<HeroBiotechBackdropProps> = ({
  className = '',
}) => {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none absolute inset-0 overflow-hidden ${className}`}
    >
      {/* Container Background */}
      <img
        src="/assets/aistudio/bg_9cc4cac4.jpg"
        alt=""
        className="absolute inset-0 h-full w-full object-cover object-center"
      />

      {/* Gentle atmospheric gradient wash to blend into panel edges and guarantee high text contrast */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 80% 25%, rgba(255, 255, 255, 0.45) 0%, rgba(255, 255, 255, 0.08) 55%, rgba(255, 255, 255, 0.25) 100%)',
        }}
      />
    </div>
  );
};

export type CardBackdropVariant = 'molecules' | 'helix' | 'pulse' | 'rings';

export const CardCornerMoleculeBackdrop: React.FC<{
  variant: CardBackdropVariant;
  tone?: 'light' | 'inverse' | 'sky';
}> = ({ variant, tone = 'light' }) => {
  const uid = useId().replace(/:/g, '');
  const orbId = `${uid}-card-orb`;
  const strokeId = `${uid}-card-stroke`;
  const isInverse = tone === 'inverse';
  const isSky = tone === 'sky';
  const strokeColor = isInverse ? '#FFFFFF' : '#59A9DD';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 overflow-hidden"
    >
      <svg
        viewBox="0 0 240 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMaxYMid slice"
        className="h-full w-full"
      >
        <defs>
          <radialGradient id={orbId} cx="35%" cy="30%" r="70%">
            <stop
              offset="0%"
              stopColor="#FFFFFF"
              stopOpacity={isInverse ? '0.45' : isSky ? '0.94' : '0.9'}
            />
            <stop
              offset="55%"
              stopColor={isInverse ? '#81C1D9' : isSky ? '#81C1D9' : '#A3D4EE'}
              stopOpacity={isInverse ? '0.24' : isSky ? '0.38' : '0.45'}
            />
            <stop
              offset="100%"
              stopColor={isInverse ? '#FFFFFF' : '#3B82F6'}
              stopOpacity={isInverse ? '0.06' : isSky ? '0.18' : '0.16'}
            />
          </radialGradient>
          <linearGradient id={strokeId} x1="80" y1="0" x2="240" y2="120" gradientUnits="userSpaceOnUse">
            <stop
              offset="0%"
              stopColor={isInverse ? '#FFFFFF' : '#93C5FD'}
              stopOpacity="0.06"
            />
            <stop
              offset="55%"
              stopColor={isInverse ? '#81C1D9' : '#59A9DD'}
              stopOpacity={isSky ? '0.3' : '0.28'}
            />
            <stop
              offset="100%"
              stopColor={isInverse ? '#FFFFFF' : '#2563EB'}
              stopOpacity={isInverse ? '0.32' : isSky ? '0.36' : '0.34'}
            />
          </linearGradient>
        </defs>

        {variant === 'molecules' && (
          <g opacity="0.68">
            <line x1="176" y1="16" x2="212" y2="40" stroke={strokeColor} strokeOpacity={isSky ? '0.28' : '0.22'} strokeWidth="1.2" />
            <line x1="212" y1="40" x2="194" y2="74" stroke={strokeColor} strokeOpacity={isSky ? '0.24' : '0.18'} strokeWidth="1.1" />
            <line x1="212" y1="40" x2="236" y2="26" stroke={strokeColor} strokeOpacity={isSky ? '0.22' : '0.16'} strokeWidth="1" />
            <circle cx="176" cy="16" r="12" fill={`url(#${orbId})`} />
            <circle cx="212" cy="40" r="15" fill={`url(#${orbId})`} />
            <circle cx="194" cy="74" r="8" fill={`url(#${orbId})`} />
            <circle cx="236" cy="26" r="6" fill={`url(#${orbId})`} />
          </g>
        )}

        {variant === 'helix' && (
          <g opacity="0.72">
            <path
              d="M126 108 C 156 84, 174 44, 206 24 C 222 14, 234 14, 244 22"
              stroke={`url(#${strokeId})`}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <path
              d="M144 116 C 172 104, 186 58, 218 44 C 232 38, 240 42, 248 52"
              stroke={`url(#${strokeId})`}
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <line x1="168" y1="68" x2="188" y2="78" stroke={strokeColor} strokeOpacity={isSky ? '0.28' : '0.22'} strokeDasharray="2 2" />
            <line x1="186" y1="46" x2="206" y2="56" stroke={strokeColor} strokeOpacity={isSky ? '0.3' : '0.25'} strokeDasharray="2 2" />
            <circle cx="206" cy="24" r="5" fill={`url(#${orbId})`} />
            <circle cx="218" cy="44" r="4" fill={`url(#${orbId})`} />
          </g>
        )}

        {variant === 'pulse' && (
          <g opacity="0.7">
            <path
              d="M 90 78 L 142 78 L 154 64 L 164 90 L 176 42 L 188 86 L 198 72 L 210 78 L 244 78"
              stroke={`url(#${strokeId})`}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="176" cy="42" r="4.5" fill={isInverse ? '#FFFFFF' : '#3B82F6'} fillOpacity={isSky ? '0.32' : '0.26'} />
            <circle cx="218" cy="24" r="10" fill={`url(#${orbId})`} />
          </g>
        )}

        {variant === 'rings' && (
          <g opacity="0.65">
            <circle cx="212" cy="26" r="46" stroke={`url(#${strokeId})`} strokeWidth="1.4" />
            <circle cx="212" cy="26" r="28" stroke={`url(#${strokeId})`} strokeWidth="1.4" strokeDasharray="4 4" />
            <circle cx="178" cy="54" r="9" fill={`url(#${orbId})`} />
            <circle cx="222" cy="64" r="6" fill={`url(#${orbId})`} />
          </g>
        )}
      </svg>
    </div>
  );
};
