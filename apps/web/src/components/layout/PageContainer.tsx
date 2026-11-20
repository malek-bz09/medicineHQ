'use client';

import React from 'react';

export interface PageContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: 'default' | 'narrow';
}

export const PageContainer: React.FC<PageContainerProps> = ({
  size = 'default',
  className = '',
  children,
  ...props
}) => {
  return (
    <div
      className={[
        'mx-auto w-full px-[var(--space-4)] sm:px-[var(--space-6)] lg:px-[var(--space-8)]',
        size === 'narrow' ? 'max-w-[var(--narrow-max)]' : 'max-w-[var(--container-max)]',
        className,
      ].join(' ')}
      {...props}
    >
      {children}
    </div>
  );
};
