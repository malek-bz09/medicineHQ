'use client';

import * as React from 'react';
import useEmblaCarousel, { type UseEmblaCarouselType } from 'embla-carousel-react';
import { ArrowLeftIcon, ArrowRightIcon } from '@phosphor-icons/react';
import { Button } from '@/components/ui';
import { useLocale } from 'next-intl';
import { cn } from '@/lib/utils';

const STRINGS = {
  fr: { previous: 'Diapositive précédente', next: 'Diapositive suivante' },
  ar: { previous: 'الشريحة السابقة', next: 'الشريحة التالية' },
} as const;

type CarouselApi = UseEmblaCarouselType[1];
type UseCarouselParameters = Parameters<typeof useEmblaCarousel>;
type EmblaCarouselOptions = NonNullable<UseCarouselParameters[0]>;
type CarouselOptions = EmblaCarouselOptions & {
  /** Scale factor applied to non-centered slides (e.g., 0.84). */
  scale?: number;
};
type CarouselPlugin = UseCarouselParameters[1];

type CarouselProps = {
  opts?: CarouselOptions;
  plugins?: CarouselPlugin;
  orientation?: 'horizontal' | 'vertical';
  setApi?: (api: CarouselApi) => void;
};

type CarouselContextProps = {
  carouselRef: ReturnType<typeof useEmblaCarousel>[0];
  api: ReturnType<typeof useEmblaCarousel>[1];
  scrollPrev: () => void;
  scrollNext: () => void;
  scrollTo: (index: number) => void;
  canScrollPrev: boolean;
  canScrollNext: boolean;
  selectedIndex: number;
  slideCount: number;
} & CarouselProps;

const CarouselContext = React.createContext<CarouselContextProps | null>(null);

function useCarousel() {
  const context = React.useContext(CarouselContext);
  if (!context) {
    throw new Error('useCarousel must be used within a <Carousel />');
  }
  return context;
}

function Carousel({
  orientation = 'horizontal',
  opts,
  setApi,
  plugins,
  className,
  children,
  ...props
}: React.ComponentProps<'div'> & CarouselProps) {
  const { scale, ...emblaOpts } = opts || {};

  const [carouselRef, api] = useEmblaCarousel(
    {
      ...emblaOpts,
      axis: orientation === 'horizontal' ? 'x' : 'y',
    },
    plugins
  );

  const [canScrollPrev, setCanScrollPrev] = React.useState(false);
  const [canScrollNext, setCanScrollNext] = React.useState(false);
  const [selectedIndex, setSelectedIndex] = React.useState(0);
  const [slideCount, setSlideCount] = React.useState(0);

  const tweenScale = React.useCallback(
    (emblaApi: CarouselApi) => {
      if (!emblaApi || typeof scale !== 'number') return;

      const engine = emblaApi.internalEngine();
      const scrollProgress = emblaApi.scrollProgress();
      const slidesInView = emblaApi.slidesInView();
      const snapList = emblaApi.scrollSnapList();
      const tweenFactor = 1 - scale;

      emblaApi.scrollSnapList().forEach((_, snapIndex) => {
        const diffToTarget = snapList[snapIndex] - scrollProgress;
        const slidesInSnap = engine.slideRegistry[snapIndex] || [];

        slidesInSnap.forEach((slideIndex) => {
          if (!slidesInView.includes(slideIndex) && !emblaApi.internalEngine().options.loop) {
            return;
          }

          let diff = diffToTarget;
          if (engine.options.loop) {
            engine.slideLooper.loopPoints.forEach((loopItem) => {
              const target = loopItem.target();
              if (slideIndex === loopItem.index && target !== 0) {
                const sign = Math.sign(target);
                if (sign === -1) diff = diffToTarget - (1 + scrollProgress);
                if (sign === 1) diff = diffToTarget + (1 - scrollProgress);
                if (sign === -1 || sign === 1) {
                  diff = snapList[snapIndex] + (sign === 1 ? 1 : -1) - scrollProgress;
                }
              }
            });
          }

          const tweenValue = Math.max(0, 1 - Math.abs(diff * 2.2));
          const computedScale = scale + tweenFactor * tweenValue;
          const computedOpacity = 0.65 + 0.35 * tweenValue;

          const slideNode = emblaApi.slideNodes()[slideIndex];
          const inner = slideNode?.firstElementChild as HTMLElement | null;
          if (inner) {
            inner.style.transform = `scale(${computedScale.toFixed(4)})`;
            inner.style.opacity = computedOpacity.toFixed(4);
          }
        });
      });
    },
    [scale]
  );

  const onSelect = React.useCallback(
    (emblaApi: CarouselApi) => {
      if (!emblaApi) return;
      setCanScrollPrev(emblaApi.canScrollPrev());
      setCanScrollNext(emblaApi.canScrollNext());
      setSelectedIndex(emblaApi.selectedScrollSnap());
      setSlideCount(emblaApi.scrollSnapList().length);
      tweenScale(emblaApi);
    },
    [tweenScale]
  );

  const scrollPrev = React.useCallback(() => {
    api?.scrollPrev();
  }, [api]);

  const scrollNext = React.useCallback(() => {
    api?.scrollNext();
  }, [api]);

  const scrollTo = React.useCallback(
    (index: number) => {
      api?.scrollTo(index);
    },
    [api]
  );

  const handleKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        scrollPrev();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        scrollNext();
      }
    },
    [scrollPrev, scrollNext]
  );

  React.useEffect(() => {
    if (!api || !setApi) return;
    setApi(api);
  }, [api, setApi]);

  React.useEffect(() => {
    if (!api) return;
    // Sync the arrow state on the next frame, not synchronously in the effect body.
    const frame = requestAnimationFrame(() => onSelect(api));
    api.on('reInit', onSelect);
    api.on('select', onSelect);
    api.on('scroll', tweenScale);

    return () => {
      cancelAnimationFrame(frame);
      api.off('reInit', onSelect);
      api.off('select', onSelect);
      api.off('scroll', tweenScale);
    };
  }, [api, onSelect, tweenScale]);

  return (
    <CarouselContext.Provider
      value={{
        carouselRef,
        api,
        opts,
        orientation: orientation || (opts?.axis === 'y' ? 'vertical' : 'horizontal'),
        scrollPrev,
        scrollNext,
        scrollTo,
        canScrollPrev,
        canScrollNext,
        selectedIndex,
        slideCount,
      }}
    >
      <div
        onKeyDownCapture={handleKeyDown}
        className={cn('relative', className)}
        role="region"
        aria-roledescription="carousel"
        data-slot="carousel"
        {...props}
      >
        {children}
      </div>
    </CarouselContext.Provider>
  );
}

function CarouselContent({ className, ...props }: React.ComponentProps<'div'>) {
  const { carouselRef, orientation } = useCarousel();

  return (
    <div ref={carouselRef} className="overflow-hidden" data-slot="carousel-content">
      <div
        className={cn(
          'flex',
          orientation === 'horizontal' ? '-ml-4' : '-mt-4 flex-col',
          className
        )}
        {...props}
      />
    </div>
  );
}

function CarouselItem({ className, ...props }: React.ComponentProps<'div'>) {
  const { orientation } = useCarousel();

  return (
    <div
      role="group"
      aria-roledescription="slide"
      data-slot="carousel-item"
      className={cn(
        'min-w-0 shrink-0 grow-0 basis-full',
        orientation === 'horizontal' ? 'pl-4' : 'pt-4',
        className
      )}
      {...props}
    />
  );
}

function CarouselPrevious({
  className,
  variant = 'outline',
  size = 'sm',
  ...props
}: React.ComponentProps<typeof Button>) {
  const { orientation, scrollPrev, canScrollPrev } = useCarousel();
  const s = STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];

  return (
    <Button
      type="button"
      data-slot="carousel-previous"
      variant={variant}
      size={size}
      className={cn(
        'absolute z-20 h-9 w-9 !min-h-0 !p-0 touch-manipulation rounded-full bg-surface-primary/90 backdrop-blur-sm border-line-subtle text-brand-navy shadow-[var(--shadow-soft)] hover:bg-surface-primary hover:text-brand-azure',
        orientation === 'horizontal'
          ? 'top-1/2 -translate-y-1/2 -left-2 sm:-left-5'
          : '-top-12 left-1/2 -translate-x-1/2 rotate-90',
        className
      )}
      disabled={!canScrollPrev}
      onClick={scrollPrev}
      {...props}
    >
      <ArrowLeftIcon className="h-4 w-4" />
      <span className="sr-only">{s.previous}</span>
    </Button>
  );
}

function CarouselNext({
  className,
  variant = 'outline',
  size = 'sm',
  ...props
}: React.ComponentProps<typeof Button>) {
  const { orientation, scrollNext, canScrollNext } = useCarousel();
  const s = STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];

  return (
    <Button
      type="button"
      data-slot="carousel-next"
      variant={variant}
      size={size}
      className={cn(
        'absolute z-20 h-9 w-9 !min-h-0 !p-0 touch-manipulation rounded-full bg-surface-primary/90 backdrop-blur-sm border-line-subtle text-brand-navy shadow-[var(--shadow-soft)] hover:bg-surface-primary hover:text-brand-azure',
        orientation === 'horizontal'
          ? 'top-1/2 -translate-y-1/2 -right-2 sm:-right-5'
          : '-bottom-12 left-1/2 -translate-x-1/2 rotate-90',
        className
      )}
      disabled={!canScrollNext}
      onClick={scrollNext}
      {...props}
    >
      <ArrowRightIcon className="h-4 w-4" />
      <span className="sr-only">{s.next}</span>
    </Button>
  );
}

function CarouselDots({ className }: { className?: string }) {
  const { slideCount, selectedIndex, scrollTo } = useCarousel();
  if (slideCount <= 1) return null;

  return (
    <div className={cn('flex items-center justify-center gap-2', className)}>
      {Array.from({ length: slideCount }).map((_, idx) => {
        const active = idx === selectedIndex;
        return (
          <button
            key={idx}
            type="button"
            aria-label={`Aller à la diapositive ${idx + 1}`}
            aria-current={active ? 'true' : undefined}
            onClick={() => scrollTo(idx)}
            className={cn(
              'h-2 rounded-full transition-all duration-300 cursor-pointer',
              active
                ? 'w-6 bg-brand-navy'
                : 'w-2 bg-brand-navy/25 hover:bg-brand-navy/50'
            )}
          />
        );
      })}
    </div>
  );
}

function CarouselCounter({ className }: { className?: string }) {
  const { slideCount, selectedIndex } = useCarousel();
  if (slideCount === 0) return null;

  return (
    <span className={cn('text-xs font-mono tabular-nums text-brand-navy/75', className)}>
      {selectedIndex + 1} / {slideCount}
    </span>
  );
}

export {
  type CarouselApi,
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselPrevious,
  CarouselNext,
  CarouselDots,
  CarouselCounter,
  useCarousel,
};
