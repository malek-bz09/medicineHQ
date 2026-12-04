'use client';

import { MagnifyingGlassIcon } from '@phosphor-icons/react';
import { useId, useMemo, useState } from 'react';

export type SearchableOption = { value: string; label: string };

export interface SearchableSelectProps {
  label: string;
  searchPlaceholder: string;
  placeholder: string;
  noResults: string;
  options: SearchableOption[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

/** A filter box over a native select: searchable and accessible on mobile (spec §9 Forms). */
export function SearchableSelect({
  label,
  searchPlaceholder,
  placeholder,
  noResults,
  options,
  value,
  onChange,
  error,
  disabled,
}: SearchableSelectProps) {
  const selectId = useId();
  const errorId = `${selectId}-error`;
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const needle = normalize(query.trim());
    if (!needle) return options;
    // Keep the current choice visible even when it does not match the filter.
    return options.filter(
      (option) => option.value === value || normalize(option.label).includes(needle),
    );
  }, [options, query, value]);

  return (
    <div className="flex flex-col gap-[var(--space-1)]">
      <label htmlFor={selectId} className="text-sm font-medium text-ink-primary">
        {label}
      </label>
      <div className="relative">
        <MagnifyingGlassIcon
          className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          disabled={disabled}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={searchPlaceholder}
          aria-label={`${label} — ${searchPlaceholder}`}
          className="h-10 w-full rounded-[var(--radius-sm)] border border-line-default bg-surface-primary ps-9 pe-3 text-sm text-ink-primary placeholder:text-ink-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-azure"
        />
      </div>
      <select
        id={selectId}
        value={value}
        disabled={disabled}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => onChange(event.target.value)}
        className={[
          'h-10 w-full rounded-[var(--radius-sm)] border bg-surface-primary px-3 text-sm text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-azure',
          error ? 'border-[var(--color-semantic-danger-border)]' : 'border-line-default',
        ].join(' ')}
      >
        <option value="">{filtered.length === 0 ? noResults : placeholder}</option>
        {filtered.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && (
        <p id={errorId} role="alert" className="text-xs text-[var(--color-semantic-danger-text)]">
          {error}
        </p>
      )}
    </div>
  );
}
