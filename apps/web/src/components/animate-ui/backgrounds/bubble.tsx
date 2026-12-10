'use client';

import * as React from 'react';
import {
  motion,
  useInView,
  useMotionValue,
  useSpring,
  useReducedMotion,
  type SpringOptions,
  type TargetAndTransition,
  type Transition,
} from 'motion/react';
import { cn } from '@/lib/utils';

function loop(
  playing: boolean,
  keyframes: TargetAndTransition,
  rest: TargetAndTransition,
  transition: Transition,
) {
  return playing
    ? { initial: rest, animate: keyframes, transition }
    : { initial: rest, animate: rest, transition: { duration: 0 } };
}

const spin = (from: number) => ({ rotate: [from, from + 360] });

export type BubbleColors = {
  first: string;
  second: string;
  third: string;
  fourth: string;
  fifth: string;
  sixth: string;
};

export type BubbleBackgroundProps = React.ComponentProps<'div'> & {
  interactive?: boolean;
  transition?: SpringOptions;
  colors?: BubbleColors;
};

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

export function BubbleBackground({
  ref,
  className,
  children,
  interactive = true,
  transition = { stiffness: 90, damping: 20 },
  colors = {
    first: '37,99,235',   // Brand Azure (#2563EB)
    second: '0,140,203',  // Deep Start (#008CCB)
    third: '129,193,217', // Brand Sky (#81C1D9)
    fourth: '14,165,233', // Bright Cyan (#0EA5E9)
    fifth: '59,130,246',  // Blue-500
    sixth: '96,165,250',  // Blue-400
  },
  ...props
}: BubbleBackgroundProps & { ref?: React.RefObject<HTMLDivElement | null> }) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => containerRef.current as HTMLDivElement);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springX = useSpring(mouseX, transition);
  const springY = useSpring(mouseY, transition);

  const inView = useInView(containerRef);
  const pageVisible = usePageVisible();
  const reduceMotion = useReducedMotion();
  const playing = inView && pageVisible && !reduceMotion;

  React.useEffect(() => {
    if (!interactive || reduceMotion || !inView) return;

    const el = containerRef.current;
    if (!el) return;

    let frameId: number | null = null;
    const handleMouseMove = (e: MouseEvent) => {
      if (frameId != null) return;
      frameId = requestAnimationFrame(() => {
        frameId = null;
        const rect = el.getBoundingClientRect();
        mouseX.set((e.clientX - (rect.left + rect.width / 2)) * 0.45);
        mouseY.set((e.clientY - (rect.top + rect.height / 2)) * 0.45);
      });
    };

    el.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => {
      el.removeEventListener('mousemove', handleMouseMove);
      if (frameId != null) cancelAnimationFrame(frameId);
    };
  }, [interactive, reduceMotion, inView, mouseX, mouseY]);

  return (
    <div
      ref={containerRef}
      data-slot="bubble-background"
      className={cn(
        'relative size-full overflow-hidden bg-[#F8FAFC]',
        className,
      )}
      {...props}
      style={
        {
          '--first-color': colors.first,
          '--second-color': colors.second,
          '--third-color': colors.third,
          '--fourth-color': colors.fourth,
          '--fifth-color': colors.fifth,
          '--sixth-color': colors.sixth,
          ...props.style,
        } as React.CSSProperties
      }
    >
      {/* Colored & Bubble Canvas: pure GPU-composited gradients (zero SVG/CSS blur passes) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0F213D] via-[#142B4D] to-[#1D4ED8]"
      >
        <div className="pointer-events-none absolute inset-0 opacity-95 overflow-hidden">
          {/* Bubble 1: Floating vertically */}
          <motion.div
            className="absolute rounded-full size-[85%] top-[5%] left-[8%] bg-[radial-gradient(circle_at_center,rgba(var(--first-color),0.55)_0%,rgba(var(--first-color),0.2)_35%,rgba(var(--first-color),0)_68%)]"
            {...loop(
              playing,
              { y: [-45, 45, -45] },
              { y: -45 },
              { duration: 24, ease: 'easeInOut', repeat: Infinity },
            )}
            style={{ willChange: 'transform' }}
          />

          {/* Bubble 2: Rotating clockwise */}
          <motion.div
            className="absolute inset-0 flex justify-center items-center origin-[calc(50%-320px)]"
            {...loop(
              playing,
              spin(0),
              { rotate: reduceMotion ? 90 : 0 },
              {
                duration: 22,
                ease: 'linear',
                repeat: Infinity,
                repeatType: 'loop',
              },
            )}
            style={{ willChange: 'transform' }}
          >
            <div className="rounded-full size-[80%] bg-[radial-gradient(circle_at_center,rgba(var(--second-color),0.5)_0%,rgba(var(--second-color),0.18)_36%,rgba(var(--second-color),0)_68%)]" />
          </motion.div>

          {/* Bubble 3: Rotating counter-clockwise */}
          <motion.div
            className="absolute inset-0 flex justify-center items-center origin-[calc(50%+320px)]"
            {...loop(
              playing,
              spin(0),
              { rotate: reduceMotion ? 180 : 0 },
              { duration: 30, ease: 'linear', repeat: Infinity },
            )}
            style={{ willChange: 'transform' }}
          >
            <div className="absolute rounded-full size-[80%] bg-[radial-gradient(circle_at_center,rgba(var(--third-color),0.45)_0%,rgba(var(--third-color),0.14)_36%,rgba(var(--third-color),0)_68%)] top-[calc(50%+120px)] left-[calc(50%-420px)]" />
          </motion.div>

          {/* Bubble 4: Floating horizontally */}
          <motion.div
            className="absolute rounded-full size-[80%] top-[10%] left-[18%] bg-[radial-gradient(circle_at_center,rgba(var(--fourth-color),0.45)_0%,rgba(var(--fourth-color),0.15)_35%,rgba(var(--fourth-color),0)_68%)]"
            {...loop(
              playing,
              { x: [-40, 40, -40] },
              { x: -40 },
              { duration: 32, ease: 'easeInOut', repeat: Infinity },
            )}
            style={{ willChange: 'transform' }}
          />

          {/* Bubble 5: Soft base swell */}
          <motion.div
            className="absolute inset-0 flex justify-center items-center origin-[calc(50%-500px)_calc(50%+180px)]"
            {...loop(
              playing,
              spin(0),
              { rotate: reduceMotion ? 45 : 0 },
              { duration: 24, ease: 'linear', repeat: Infinity },
            )}
            style={{ willChange: 'transform' }}
          >
            <div className="absolute rounded-full size-[130%] bg-[radial-gradient(circle_at_center,rgba(var(--fifth-color),0.38)_0%,rgba(var(--fifth-color),0.12)_35%,rgba(var(--fifth-color),0)_66%)] top-[calc(50%-65%)] left-[calc(50%-65%)]" />
          </motion.div>

          {/* Interactive Mouse Follower */}
          {interactive && (
            <motion.div
              className="absolute rounded-full size-[90%] top-[5%] left-[5%] bg-[radial-gradient(circle_at_center,rgba(var(--sixth-color),0.38)_0%,rgba(var(--sixth-color),0.1)_35%,rgba(var(--sixth-color),0)_62%)]"
              style={{
                x: springX,
                y: springY,
                willChange: 'transform',
              }}
            />
          )}
        </div>

        {/* Single static cubic-eased overlay dissolving cleanly into #F8FAFC */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-44 sm:h-60 bg-[linear-gradient(to_bottom,rgba(248,250,252,0)_0%,rgba(248,250,252,0.08)_22%,rgba(248,250,252,0.28)_44%,rgba(248,250,252,0.6)_66%,rgba(248,250,252,0.88)_86%,rgba(248,250,252,0.98)_95%,#F8FAFC_100%)]"
        />
      </div>

      {children}
    </div>
  );
}

export default function BubbleBackgroundDemo({
  interactive = true,
  className = 'absolute inset-0',
}: {
  interactive?: boolean;
  className?: string;
}) {
  return (
    <BubbleBackground interactive={interactive} className={className} />
  );
}
