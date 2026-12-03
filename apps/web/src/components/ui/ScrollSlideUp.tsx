'use client';

import React, { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

export type ScrollSlideUpDelayStep = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface ScrollSlideUpProps {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
  delayStep?: ScrollSlideUpDelayStep;
}

const DELAY_CLASS_MAP: Record<ScrollSlideUpDelayStep, string> = {
  0: '',
  1: 'dashboard-enter-1',
  2: 'dashboard-enter-2',
  3: 'dashboard-enter-3',
  4: 'dashboard-enter-4',
  5: 'dashboard-enter-5',
  6: 'dashboard-enter-6',
  7: 'dashboard-enter-7',
};

export const ScrollSlideUp: React.FC<ScrollSlideUpProps> = ({
  children,
  className,
  innerClassName = 'w-full h-full',
  delayStep = 0,
}) => {
  const outerRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = outerRef.current;
    if (!el) return;

    if (
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      const rafId = window.requestAnimationFrame(() => setIsVisible(true));
      return () => window.cancelAnimationFrame(rafId);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      {
        threshold: 0.02,
        rootMargin: '0px 0px -12px 0px',
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const delayClass = DELAY_CLASS_MAP[delayStep];

  return (
    <div ref={outerRef} className={cn('min-w-0', className)}>
      <div
        className={cn(
          innerClassName,
          isVisible ? `dashboard-enter ${delayClass}` : 'dashboard-scroll-hidden opacity-0'
        )}
      >
        {children}
      </div>
    </div>
  );
};
