'use client';

import * as React from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type HTMLMotionProps,
  type Transition,
} from 'motion/react';
import { cn } from '@/lib/utils';

type AvatarItemContextValue = {
  isOpen: boolean;
  transition: Transition;
  reduceMotion: boolean;
};

const AvatarItemContext = React.createContext<AvatarItemContextValue | null>(null);

function useAvatarItem() {
  return React.useContext(AvatarItemContext);
}

const DEFAULT_SPRING: Transition = {
  type: 'spring',
  stiffness: 300,
  damping: 17,
};

export type AvatarGroupProps = Omit<React.ComponentProps<'div'>, 'children' | 'translate'> & {
  children: React.ReactNode;
  invertOverlap?: boolean;
  translate?: number | string;
  transition?: Transition;
};

export function AvatarGroup({
  children,
  className,
  invertOverlap = false,
  translate = -8,
  transition = DEFAULT_SPRING,
  ...props
}: AvatarGroupProps) {
  const [activeIndex, setActiveIndex] = React.useState<number | null>(null);
  const reduceMotion = useReducedMotion() ?? false;
  const items = React.Children.toArray(children).filter(React.isValidElement);
  const count = items.length;

  return (
    <div
      data-slot="avatar-group"
      className={cn('inline-flex items-center -space-x-3', className)}
      {...props}
    >
      {items.map((child, index) => {
        const isActive = activeIndex === index;
        const baseZ = invertOverlap ? index + 1 : count - index;
        const key = child.key ?? index;

        return (
          <AvatarItemContext.Provider
            key={key}
            value={{
              isOpen: isActive,
              transition,
              reduceMotion,
            }}
          >
            <motion.div
              data-slot="avatar-group-item"
              className="relative inline-flex shrink-0"
              style={{
                zIndex: isActive ? count + 20 : baseZ,
                willChange: 'transform',
              }}
              animate={
                reduceMotion
                  ? undefined
                  : {
                      y: isActive ? translate : 0,
                      scale: isActive ? 1.05 : 1,
                    }
              }
              transition={transition}
              onMouseEnter={() => setActiveIndex(index)}
              onMouseLeave={() => setActiveIndex((prev) => (prev === index ? null : prev))}
              onFocusCapture={() => setActiveIndex(index)}
              onBlurCapture={() => setActiveIndex((prev) => (prev === index ? null : prev))}
            >
              {child}
            </motion.div>
          </AvatarItemContext.Provider>
        );
      })}
    </div>
  );
}

export type AvatarGroupTooltipProps = Omit<HTMLMotionProps<'div'>, 'children'> & {
  children?: React.ReactNode;
};

export function AvatarGroupTooltip({
  className,
  children,
  style,
  ...props
}: AvatarGroupTooltipProps) {
  const ctx = useAvatarItem();
  const isOpen = ctx?.isOpen ?? false;
  const reduceMotion = ctx?.reduceMotion ?? false;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="tooltip"
          data-slot="avatar-group-tooltip"
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.92 }}
          animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.94 }}
          transition={
            reduceMotion
              ? { duration: 0.12 }
              : { type: 'spring', stiffness: 360, damping: 24 }
          }
          style={{ willChange: 'transform, opacity', ...style }}
          className={cn(
            'pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2.5 z-50',
            className,
          )}
          {...props}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export type AvatarGroupTooltipArrowProps = React.SVGProps<SVGSVGElement>;

export function AvatarGroupTooltipArrow({
  className,
  ...props
}: AvatarGroupTooltipArrowProps) {
  return (
    <svg
      viewBox="0 0 10 6"
      aria-hidden="true"
      data-slot="avatar-group-tooltip-arrow"
      className={cn(
        'pointer-events-none absolute top-full left-1/2 -translate-x-1/2 -mt-px',
        className,
      )}
      {...props}
    >
      <polygon points="0,0 10,0 5,6" />
    </svg>
  );
}

export default AvatarGroup;
