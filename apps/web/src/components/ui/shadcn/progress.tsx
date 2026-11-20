'use client';

import * as React from 'react';
import * as ProgressPrimitive from '@radix-ui/react-progress';
import { cn } from '@/lib/utils';

const Progress = React.forwardRef<
  React.ComponentRef<typeof ProgressPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof ProgressPrimitive.Root> & {
    tone?: 'brand' | 'inverse';
  }
>(({ className, value = 0, tone = 'brand', ...props }, ref) => {
  const safeValue = Math.max(0, Math.min(100, value ?? 0));
  return (
    <ProgressPrimitive.Root
      ref={ref}
      value={safeValue}
      className={cn(
        'relative h-2.5 w-full overflow-hidden rounded-[var(--radius-full)]',
        tone === 'inverse' ? 'bg-brand-white/20' : 'bg-surface-tertiary',
        className
      )}
      {...props}
    >
      <ProgressPrimitive.Indicator
        className={cn(
          'h-full w-full flex-1 transition-transform duration-300 ease-[var(--motion-ease)]',
          tone === 'inverse' ? 'bg-brand-sky' : 'origami-grad-deep'
        )}
        style={{ transform: `translateX(-${100 - safeValue}%)` }}
      />
    </ProgressPrimitive.Root>
  );
});

Progress.displayName = ProgressPrimitive.Root.displayName;

export { Progress };
