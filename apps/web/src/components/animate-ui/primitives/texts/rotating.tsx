'use client';

import * as React from 'react';
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
  type HTMLMotionProps,
  type Transition,
} from 'motion/react';
import { cn } from '@/lib/utils';

type Align = 'start' | 'center' | 'end';

type RotatingTextContextValue = {
  currentText: string;
  index: number;
  y: number;
  transition: Transition;
  reduceMotion: boolean;
  align?: Align;
};

const RotatingTextContext = React.createContext<RotatingTextContextValue | null>(null);

export function useRotatingText() {
  const ctx = React.useContext(RotatingTextContext);
  if (!ctx) {
    throw new Error('RotatingText must be used within RotatingTextContainer');
  }
  return ctx;
}

function usePageVisible() {
  const [visible, setVisible] = React.useState(true);

  React.useEffect(() => {
    const handleVisibilityChange = () => {
      setVisible(document.visibilityState === 'visible');
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return visible;
}

export type RotatingTextContainerProps = Omit<React.ComponentProps<'span'>, 'children'> & {
  text: string | string[];
  delay?: number;
  y?: number;
  duration?: number;
  align?: Align;
  loop?: boolean;
  transition?: Transition;
  children?: React.ReactNode;
};

const ALIGN_CLASSES: Record<Align, string> = {
  start: 'justify-start text-start',
  center: 'justify-center text-center',
  end: 'justify-end text-end',
};

const DEFAULT_TRANSITION: Transition = {
  duration: 0.36,
  ease: [0.22, 1, 0.36, 1],
};

export function RotatingTextContainer({
  text,
  delay = 0,
  y = -50,
  duration = 2000,
  align,
  loop = true,
  transition = DEFAULT_TRANSITION,
  className,
  children,
  ...props
}: RotatingTextContainerProps) {
  const items = React.useMemo(
    () => (Array.isArray(text) ? text : [text]).filter((item) => item.length > 0),
    [text],
  );
  const reduceMotion = useReducedMotion() ?? false;
  const containerRef = React.useRef<HTMLSpanElement>(null);
  const isInView = useInView(containerRef, { once: false, amount: 'some' });
  const isPageVisible = usePageVisible();
  const [index, setIndex] = React.useState(0);

  const safeIndex =
    items.length === 0
      ? 0
      : reduceMotion && !loop
        ? items.length - 1
        : Math.min(index, items.length - 1);

  const isFinished = !loop && safeIndex >= items.length - 1;
  const isPlaying = items.length > 1 && !reduceMotion && isInView && isPageVisible && !isFinished;

  React.useEffect(() => {
    if (!isPlaying) return;

    const waitMs = safeIndex === 0 && delay > 0 ? delay + duration : duration;
    const timer = window.setTimeout(() => {
      setIndex((prev) => {
        if (prev >= items.length - 1) {
          return loop ? 0 : prev;
        }
        return prev + 1;
      });
    }, waitMs);

    return () => window.clearTimeout(timer);
  }, [isPlaying, safeIndex, delay, duration, items.length, loop]);

  const currentText = items[safeIndex] ?? '';

  const contextValue = React.useMemo<RotatingTextContextValue>(
    () => ({
      currentText,
      index: safeIndex,
      y,
      transition,
      reduceMotion,
      align,
    }),
    [currentText, safeIndex, y, transition, reduceMotion, align],
  );

  return (
    <RotatingTextContext.Provider value={contextValue}>
      <span
        ref={containerRef}
        data-slot="rotating-text-container"
        className={cn(
          'relative inline-flex w-full items-center overflow-y-clip overflow-x-visible py-2 -my-2',
          align ? ALIGN_CLASSES[align] : undefined,
          className,
        )}
        {...props}
      >
        {children}
      </span>
    </RotatingTextContext.Provider>
  );
}

export type RotatingTextProps = Omit<HTMLMotionProps<'span'>, 'children'>;

export function RotatingText({ className, style, ...props }: RotatingTextProps) {
  const { currentText, index, y, transition, reduceMotion, align } = useRotatingText();

  const textAlignClass =
    align === 'start'
      ? 'text-start'
      : align === 'end'
        ? 'text-end'
        : align === 'center'
          ? 'text-center'
          : undefined;

  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={`${index}-${currentText}`}
        data-slot="rotating-text"
        initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -y }}
        animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
        exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y }}
        transition={reduceMotion ? { duration: 0.15 } : transition}
        style={{ willChange: 'transform, opacity', ...style }}
        className={cn('inline-block w-full', textAlignClass, className)}
        {...props}
      >
        {currentText}
      </motion.span>
    </AnimatePresence>
  );
}

export default RotatingTextContainer;
