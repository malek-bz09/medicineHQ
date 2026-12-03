'use client';

import React, { type HTMLAttributes } from 'react';
import { ArrowCounterClockwiseIcon, CaretDownIcon } from '@phosphor-icons/react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/shadcn/dropdown-menu';

export interface StickyFilterHeaderProps extends HTMLAttributes<HTMLDivElement> {
  sticky?: boolean;
  isScrolled?: boolean;
}

export const StickyFilterHeader: React.FC<StickyFilterHeaderProps> = ({
  sticky = true,
  isScrolled = false,
  className = '',
  children,
  ...props
}) => (
  <div
    {...props}
    data-scrolled={sticky && isScrolled ? 'true' : 'false'}
    className={[
      sticky
        ? 'sticky top-0 z-30 border-b transition-[background-color,border-color,box-shadow,backdrop-filter] duration-250 ease-out motion-reduce:transition-none'
        : 'relative',
      sticky && isScrolled
        ? 'student-header-frosted-sky backdrop-blur-[2px] border-brand-sky/50 shadow-[var(--shadow-soft)]'
        : sticky
          ? 'bg-transparent border-transparent'
          : '',
      className,
    ]
      .filter(Boolean)
      .join(' ')}
  >
    {children}
  </div>
);

export function getFilterButtonClassName(
  isActive: boolean,
  extraClassName = ''
): string {
  return [
    'inline-flex shrink-0 items-center gap-1.5 py-1.5 px-2.5 rounded-[var(--radius-sm)] text-xs sm:text-sm whitespace-nowrap origami-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-azure',
    isActive
      ? 'bg-brand-azure/12 font-bold text-brand-navy border border-brand-azure/30 shadow-xs'
      : 'font-medium text-ink-secondary hover:text-brand-navy hover:bg-white/45 border border-transparent',
    extraClassName,
  ]
    .filter(Boolean)
    .join(' ');
}

export interface FilterTabButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  isActive?: boolean;
}

export const FilterTabButton: React.FC<FilterTabButtonProps> = ({
  isActive = false,
  className = '',
  type = 'button',
  children,
  ...props
}) => (
  <button
    type={type}
    aria-pressed={isActive}
    {...props}
    className={getFilterButtonClassName(isActive, className)}
  >
    {children}
  </button>
);

export interface FilterBarProps extends HTMLAttributes<HTMLDivElement> {
  bleed?: boolean;
  search?: React.ReactNode;
  navLabel?: string;
  rightSlot?: React.ReactNode;
}

export function FilterBar({
  bleed = false,
  search,
  navLabel = 'Filtres',
  rightSlot,
  className = '',
  children,
  ...props
}: FilterBarProps) {
  const inlineBar = (
    <div
      {...props}
      className={[
        'student-filter-bar',
        bleed ? 'student-filter-bar--bleed' : '',
        rightSlot ? 'flex-1' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {search && <div className="student-filter-search">{search}</div>}
      {children && (
        <div
          role="region"
          aria-label={navLabel}
          tabIndex={0}
          className="student-filter-nav no-scrollbar"
        >
          {children}
        </div>
      )}
    </div>
  );

  if (!rightSlot) {
    return inlineBar;
  }

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 w-full min-w-0">
      {inlineBar}
      <div className="student-filter-actions">{rightSlot}</div>
    </div>
  );
}

export interface FilterOption {
  value: string;
  label: string;
}

export interface FilterDropdownProps {
  label: string;
  activeValue?: string;
  isActive: boolean;
  options: FilterOption[];
  onSelect: (value: string) => void;
  align?: 'start' | 'end';
}

export const FilterDropdown: React.FC<FilterDropdownProps> = ({
  label,
  activeValue,
  isActive,
  options,
  onSelect,
  align = 'start',
}) => {
  const selectedLabel = isActive
    ? options.find((opt) => opt.value === activeValue)?.label || label
    : label;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className={getFilterButtonClassName(isActive)}>
          <span className="truncate max-w-[120px] sm:max-w-[160px]">{selectedLabel}</span>
          <CaretDownIcon
            className={[
              'h-3.5 w-3.5 shrink-0 transition-transform duration-200',
              isActive ? 'text-brand-azure' : 'text-ink-muted',
            ].join(' ')}
            aria-hidden="true"
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align={align}
        className="min-w-[200px] max-h-72 overflow-y-auto no-scrollbar z-50"
      >
        <DropdownMenuRadioGroup value={activeValue ?? 'all'} onValueChange={onSelect}>
          {options.map((option) => (
            <DropdownMenuRadioItem
              key={option.value}
              value={option.value}
              className="text-xs sm:text-sm cursor-pointer"
            >
              {option.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export interface FilterResetButtonProps {
  onClick: () => void;
  label?: string;
  hasActiveFilters?: boolean;
}

export const FilterResetButton: React.FC<FilterResetButtonProps> = ({
  onClick,
  label = 'Réinitialiser',
  hasActiveFilters = true,
}) => {
  if (!hasActiveFilters) return null;

  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex shrink-0 items-center gap-1 py-1 px-2 text-xs font-semibold text-brand-azure hover:text-brand-navy hover:underline origami-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-azure"
    >
      <ArrowCounterClockwiseIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
};

/* Backward-compatible aliases */
export type StudentFilterBarProps = FilterBarProps;
export type StudentFilterOption = FilterOption;
export type StudentFilterDropdownProps = FilterDropdownProps;
export type StudentFilterResetButtonProps = FilterResetButtonProps;
export const StudentFilterBar = FilterBar;
export const StudentFilterDropdown = FilterDropdown;
export const StudentFilterResetButton = FilterResetButton;
