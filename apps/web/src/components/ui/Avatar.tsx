'use client';

import React, { useState } from 'react';
import { resolveAssetUrl } from '@/assets/media';

export interface AvatarProps {
  src?: string;
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const sizeClasses = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
  xl: 'h-16 w-16 text-xl',
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'MH';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const Avatar: React.FC<AvatarProps> = ({
  src,
  name,
  size = 'md',
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);
  const resolvedSrc = resolveAssetUrl(src);

  if (resolvedSrc && !imgError) {
    return (
      <img
        src={resolvedSrc}
        alt={name}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={[
          'rounded-full object-cover border border-line-subtle shrink-0',
          sizeClasses[size],
          className,
        ].join(' ')}
      />
    );
  }

  return (
    <span
      aria-label={name}
      className={[
        'inline-flex items-center justify-center rounded-full shrink-0',
        'origami-grad-light text-brand-navy font-bold font-[var(--font-display)] border border-line-default',
        sizeClasses[size],
        className,
      ].join(' ')}
    >
      {getInitials(name)}
    </span>
  );
};
