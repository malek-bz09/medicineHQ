'use client';

import React, { useEffect, useRef } from 'react';

export interface GravityStarsProps extends React.HTMLAttributes<HTMLDivElement> {
  starsCount?: number;
  starsSize?: number;
  starsOpacity?: number;
  glowIntensity?: number;
  movementSpeed?: number;
  mouseInfluence?: number;
  mouseGravity?: 'attract' | 'repel';
  gravityStrength?: number;
  starsInteraction?: boolean;
  starsInteractionType?: 'bounce' | 'merge';
}

interface Star {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  opacity: number;
  baseOpacity: number;
  mass: number;
  twinklePhase: number;
  twinkleSpeed: number;
}

export const GravityStarsBackground: React.FC<GravityStarsProps> = ({
  starsCount = 70,
  starsSize = 2.2,
  starsOpacity = 0.8,
  glowIntensity = 14,
  movementSpeed = 0.28,
  mouseInfluence = 140,
  mouseGravity = 'attract',
  gravityStrength = 75,
  starsInteraction = false,
  starsInteractionType = 'bounce',
  className = '',
  ...props
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let prefersReducedMotion = reducedMotionQuery.matches;

    let width = container.clientWidth || 1;
    let height = container.clientHeight || 1;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let isInViewport = true;
    let cachedStarColor = '';

    const pointer = {
      x: width / 2,
      y: height / 2,
      active: false,
    };

    const createStar = (w: number, h: number): Star => {
      const sizeFactor = 0.55 + Math.random() * 0.95;
      const baseOpacity = 0.35 + Math.random() * 0.65;
      const angle = Math.random() * Math.PI * 2;
      const speed = (0.35 + Math.random() * 0.65) * movementSpeed;

      return {
        x: Math.random() * w,
        y: Math.random() * h,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: Math.max(0.8, starsSize * sizeFactor),
        opacity: baseOpacity,
        baseOpacity,
        mass: sizeFactor,
        twinklePhase: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.015 + Math.random() * 0.025,
      };
    };

    let stars: Star[] = [];

    const initStars = (w: number, h: number) => {
      stars = Array.from({ length: starsCount }, () => createStar(w, h));
    };

    const resolveStarColor = (): string => {
      if (cachedStarColor) return cachedStarColor;
      const computedColor = window.getComputedStyle(canvas).color;
      cachedStarColor =
        computedColor ||
        window.getComputedStyle(document.documentElement).getPropertyValue('--color-brand-sky').trim() ||
        '#81C1D9';
      return cachedStarColor;
    };

    const updateCanvasSize = () => {
      const rect = container.getBoundingClientRect();
      const nextWidth = Math.max(1, Math.floor(rect.width));
      const nextHeight = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      cachedStarColor = '';

      canvas.width = nextWidth * dpr;
      canvas.height = nextHeight * dpr;
      canvas.style.width = `${nextWidth}px`;
      canvas.style.height = `${nextHeight}px`;

      if (stars.length === 0) {
        initStars(nextWidth, nextHeight);
      } else {
        const scaleX = nextWidth / width;
        const scaleY = nextHeight / height;
        for (const star of stars) {
          star.x *= scaleX;
          star.y *= scaleY;
        }
      }

      width = nextWidth;
      height = nextHeight;
    };

    const drawFrame = (animate: boolean) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const starColor = resolveStarColor();
      ctx.fillStyle = starColor;

      for (let i = 0; i < stars.length; i++) {
        const star = stars[i];

        if (animate) {
          star.twinklePhase += star.twinkleSpeed;
          const twinkle = 0.72 + 0.28 * Math.sin(star.twinklePhase);
          star.opacity = Math.min(1, star.baseOpacity * starsOpacity * twinkle);

          if (pointer.active && mouseInfluence > 0) {
            const dx = pointer.x - star.x;
            const dy = pointer.y - star.y;
            const distSq = dx * dx + dy * dy;
            const dist = Math.sqrt(distSq);

            if (dist > 4 && dist < mouseInfluence) {
              const force = ((mouseInfluence - dist) / mouseInfluence) * (gravityStrength / 1000);
              const direction = mouseGravity === 'attract' ? 1 : -1;
              star.vx += (dx / dist) * force * direction;
              star.vy += (dy / dist) * force * direction;
            }
          }

          if (starsInteraction && stars.length > 1) {
            for (let j = i + 1; j < stars.length; j++) {
              const other = stars[j];
              const dx = other.x - star.x;
              const dy = other.y - star.y;
              const dist = Math.sqrt(dx * dx + dy * dy);
              const minDist = star.size + other.size + 1;

              if (dist > 0 && dist < minDist) {
                if (starsInteractionType === 'bounce') {
                  const nx = dx / dist;
                  const ny = dy / dist;
                  const overlap = (minDist - dist) * 0.5;
                  star.x -= nx * overlap;
                  star.y -= ny * overlap;
                  other.x += nx * overlap;
                  other.y += ny * overlap;

                  const dvx = star.vx - other.vx;
                  const dvy = star.vy - other.vy;
                  const dot = dvx * nx + dvy * ny;
                  if (dot > 0) {
                    star.vx -= dot * nx;
                    star.vy -= dot * ny;
                    other.vx += dot * nx;
                    other.vy += dot * ny;
                  }
                } else {
                  star.vx += (dx / dist) * 0.004;
                  star.vy += (dy / dist) * 0.004;
                }
              }
            }
          }

          // Gentle velocity damping back toward natural drift speed
          const currentSpeed = Math.sqrt(star.vx * star.vx + star.vy * star.vy);
          const maxSpeed = Math.max(1.2, movementSpeed * 4.5);
          if (currentSpeed > maxSpeed) {
            const scale = maxSpeed / currentSpeed;
            star.vx *= scale;
            star.vy *= scale;
          } else {
            star.vx *= 0.994;
            star.vy *= 0.994;
            if (currentSpeed < movementSpeed * 0.35 && movementSpeed > 0) {
              const boost = 1.01;
              star.vx *= boost;
              star.vy *= boost;
            }
          }

          star.x += star.vx;
          star.y += star.vy;

          if (star.x < -star.size * 2) star.x = width + star.size * 2;
          else if (star.x > width + star.size * 2) star.x = -star.size * 2;

          if (star.y < -star.size * 2) star.y = height + star.size * 2;
          else if (star.y > height + star.size * 2) star.y = -star.size * 2;
        } else {
          star.opacity = Math.min(1, star.baseOpacity * starsOpacity);
        }

        if (glowIntensity > 0) {
          ctx.globalAlpha = star.opacity * 0.22;
          ctx.beginPath();
          ctx.arc(star.x, star.y, star.size * 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = star.opacity;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    updateCanvasSize();
    initStars(width, height);

    let animationFrameId = 0;

    const startLoop = () => {
      if (animationFrameId || prefersReducedMotion || !isInViewport || document.hidden) return;
      animationFrameId = window.requestAnimationFrame(loop);
    };

    const stopLoop = () => {
      if (animationFrameId) {
        window.cancelAnimationFrame(animationFrameId);
        animationFrameId = 0;
      }
    };

    const loop = () => {
      animationFrameId = 0;
      if (prefersReducedMotion || !isInViewport || document.hidden) {
        if (prefersReducedMotion) drawFrame(false);
        return;
      }
      drawFrame(true);
      animationFrameId = window.requestAnimationFrame(loop);
    };

    if (prefersReducedMotion) {
      drawFrame(false);
    } else {
      startLoop();
    }

    const resizeObserver = new ResizeObserver(() => {
      updateCanvasSize();
      if (prefersReducedMotion || !isInViewport) {
        drawFrame(false);
      }
    });
    resizeObserver.observe(container);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isInViewport = entry ? entry.isIntersecting : true;
        if (isInViewport && !prefersReducedMotion && !document.hidden) {
          startLoop();
        } else {
          stopLoop();
        }
      },
      { threshold: 0 }
    );
    intersectionObserver.observe(container);

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else if (isInViewport && !prefersReducedMotion) {
        startLoop();
      }
    };

    const interactionTarget = container.parentElement ?? container;

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active = true;
    };

    const handlePointerLeave = () => {
      pointer.active = false;
    };

    const handleReducedMotionChange = (e: MediaQueryListEvent) => {
      prefersReducedMotion = e.matches;
      stopLoop();
      if (prefersReducedMotion) {
        drawFrame(false);
      } else if (isInViewport && !document.hidden) {
        startLoop();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    interactionTarget.addEventListener('pointermove', handlePointerMove, { passive: true });
    interactionTarget.addEventListener('pointerleave', handlePointerLeave);
    reducedMotionQuery.addEventListener('change', handleReducedMotionChange);

    return () => {
      stopLoop();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      interactionTarget.removeEventListener('pointermove', handlePointerMove);
      interactionTarget.removeEventListener('pointerleave', handlePointerLeave);
      reducedMotionQuery.removeEventListener('change', handleReducedMotionChange);
    };
  }, [
    starsCount,
    starsSize,
    starsOpacity,
    glowIntensity,
    movementSpeed,
    mouseInfluence,
    mouseGravity,
    gravityStrength,
    starsInteraction,
    starsInteractionType,
  ]);

  const positioningClass = /\b(absolute|fixed|sticky)\b/.test(className) ? '' : 'relative';

  return (
    <div
      ref={containerRef}
      data-slot="gravity-stars-background"
      aria-hidden="true"
      className={`pointer-events-none ${positioningClass} size-full overflow-hidden ${className}`}
      {...props}
    >
      <canvas ref={canvasRef} className="block size-full" />
    </div>
  );
};
