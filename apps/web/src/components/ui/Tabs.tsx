'use client';

import React from 'react';

export interface TabItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export interface TabsProps {
  items: TabItem[];
  activeId: string;
  onChange: (id: string) => void;
  variant?: 'segmented' | 'underline';
  className?: string;
}

export const Tabs: React.FC<TabsProps> = ({
  items,
  activeId,
  onChange,
  variant = 'segmented',
  className = '',
}) => {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const enabled = items.filter((item) => !item.disabled);
    const currentIndex = enabled.findIndex((item) => item.id === activeId);
    if (currentIndex === -1) return;

    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = enabled[(currentIndex + 1) % enabled.length];
      onChange(next.id);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = enabled[(currentIndex - 1 + enabled.length) % enabled.length];
      onChange(prev.id);
    }
  };

  if (variant === 'underline') {
    return (
      <div
        role="tablist"
        onKeyDown={handleKeyDown}
        className={`flex items-center gap-[var(--space-6)] border-b border-line-subtle overflow-x-auto ${className}`}
      >
        {items.map((item) => {
          const isActive = item.id === activeId;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              disabled={item.disabled}
              onClick={() => onChange(item.id)}
              className={[
                'relative inline-flex items-center gap-[var(--space-2)] min-h-[44px] py-[var(--space-2)]',
                'text-sm font-semibold whitespace-nowrap shrink-0 origami-transition cursor-pointer',
                'disabled:opacity-45 disabled:cursor-not-allowed',
                isActive ? 'text-brand-azure' : 'text-ink-muted hover:text-ink-primary',
              ].join(' ')}
            >
              {item.icon && <span className="inline-flex shrink-0">{item.icon}</span>}
              <span>{item.label}</span>
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-azure rounded-full"
                />
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="tablist"
      onKeyDown={handleKeyDown}
      className={`inline-flex flex-wrap items-center gap-[var(--space-1)] p-[var(--space-1)] rounded-[var(--radius-md)] bg-surface-secondary border border-line-subtle ${className}`}
    >
      {items.map((item) => {
        const isActive = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            disabled={item.disabled}
            onClick={() => onChange(item.id)}
            className={[
              'inline-flex items-center justify-center gap-[var(--space-2)] min-h-[40px] px-[var(--space-4)] py-[var(--space-2)]',
              'rounded-[var(--radius-sm)] text-sm font-semibold whitespace-nowrap shrink-0 origami-transition cursor-pointer',
              'disabled:opacity-45 disabled:cursor-not-allowed',
              isActive
                ? 'bg-surface-primary text-ink-primary shadow-[var(--shadow-layer)]'
                : 'text-ink-muted hover:text-ink-primary',
            ].join(' ')}
          >
            {item.icon && <span className="inline-flex shrink-0">{item.icon}</span>}
            <span>{item.label}</span>
          </button>
        );
      })}
    </div>
  );
};
