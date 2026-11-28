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

export interface StudentFilterBarProps extends HTMLAttributes<HTMLDivElement> {
  bleed?: boolean;
}

export function StudentFilterBar({
  bleed = false,
  className = '',
  children,
  ...props
}: StudentFilterBarProps) {
  return (
    <div
      {...props}
      className={[
        'student-filter-bar',
        bleed ? 'student-filter-bar--bleed' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </div>
  );
}

export interface StudentFilterOption {
  value: string;
  label: string;
}

export interface StudentFilterDropdownProps {
  label: string;
  activeValue?: string;
  isActive: boolean;
  options: StudentFilterOption[];
  onSelect: (value: string) => void;
  align?: 'start' | 'end';
}

export const StudentFilterDropdown: React.FC<StudentFilterDropdownProps> = ({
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
        <button
          type="button"
          className={[
            'inline-flex shrink-0 items-center gap-1.5 py-1 px-2.5 rounded-[var(--radius-sm)] text-xs sm:text-sm whitespace-nowrap origami-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-azure',
            isActive
              ? 'bg-brand-azure/10 font-bold text-brand-navy border border-brand-azure/30 shadow-xs'
              : 'font-medium text-ink-secondary hover:text-brand-navy hover:bg-surface-secondary/80 border border-transparent',
          ].join(' ')}
        >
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
      <DropdownMenuContent align={align} className="min-w-[200px] max-h-72 overflow-y-auto no-scrollbar z-50">
        <DropdownMenuRadioGroup
          value={activeValue ?? 'all'}
          onValueChange={onSelect}
        >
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

export interface StudentFilterResetButtonProps {
  onClick: () => void;
  label?: string;
  hasActiveFilters?: boolean;
}

export const StudentFilterResetButton: React.FC<StudentFilterResetButtonProps> = ({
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
