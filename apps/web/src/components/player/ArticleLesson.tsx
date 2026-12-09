'use client';

import React from 'react';
import Markdown, { type Components } from 'react-markdown';
import { useLocale } from 'next-intl';

const STRINGS = {
  fr: { empty: 'Cet article est vide.' },
  ar: { empty: 'هذا المقال فارغ.' },
} as const;

/** Only http(s) and mailto links survive; anything else (javascript:, data:) is dropped. */
function safeUrl(url: string): string {
  try {
    const parsed = new URL(url, 'https://invalid.local');
    if (parsed.origin === 'https://invalid.local') return '';
    return ['http:', 'https:', 'mailto:'].includes(parsed.protocol) ? url : '';
  } catch {
    return '';
  }
}

const components: Components = {
  h1: ({ children }) => (
    <h2 dir="auto" className="mt-2 text-xl font-bold text-ink-primary">{children}</h2>
  ),
  h2: ({ children }) => (
    <h3 dir="auto" className="mt-2 text-lg font-bold text-ink-primary">{children}</h3>
  ),
  h3: ({ children }) => (
    <h4 dir="auto" className="mt-1 text-base font-bold text-ink-primary">{children}</h4>
  ),
  h4: ({ children }) => (
    <h5 dir="auto" className="text-sm font-bold text-ink-primary">{children}</h5>
  ),
  h5: ({ children }) => (
    <h6 dir="auto" className="text-sm font-semibold text-ink-primary">{children}</h6>
  ),
  h6: ({ children }) => (
    <h6 dir="auto" className="text-sm font-semibold text-ink-secondary">{children}</h6>
  ),
  p: ({ children }) => (
    <p dir="auto" className="max-w-[70ch] text-sm leading-relaxed text-ink-secondary sm:text-base">
      {children}
    </p>
  ),
  ul: ({ children }) => <ul className="flex list-disc flex-col gap-1 ps-6">{children}</ul>,
  ol: ({ children }) => <ol className="flex list-decimal flex-col gap-1 ps-6">{children}</ol>,
  li: ({ children }) => (
    <li dir="auto" className="text-sm leading-relaxed text-ink-secondary sm:text-base">
      {children}
    </li>
  ),
  blockquote: ({ children }) => (
    <blockquote className="border-s-4 border-brand-azure bg-surface-secondary/60 px-4 py-2">
      {children}
    </blockquote>
  ),
  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="font-semibold text-brand-azure underline-offset-2 hover:underline"
    >
      {children}
    </a>
  ),
  strong: ({ children }) => <strong className="font-bold text-ink-primary">{children}</strong>,
  code: ({ children }) => (
    <code className="rounded bg-surface-secondary px-1 py-0.5 font-mono text-[0.9em]">
      {children}
    </code>
  ),
  pre: ({ children }) => (
    <pre dir="ltr" className="overflow-x-auto rounded-[var(--radius-md)] bg-surface-secondary p-3 text-sm">
      {children}
    </pre>
  ),
  hr: () => <hr className="border-line-subtle" />,
};

export interface ArticleLessonProps {
  /** Markdown written by the teacher; null when nothing is stored. */
  body: string | null;
}

/**
 * Article lesson (spec §9): the teacher's markdown rendered safely. Raw HTML
 * is skipped and images are not loaded (no third-party requests); links open
 * in a new tab. Every block gets `dir="auto"` for mixed Arabic/Latin text.
 */
export function ArticleLesson({ body }: ArticleLessonProps) {
  const t = STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
  const text = body?.trim() ?? '';

  return (
    <article
      dir="auto"
      className="flex max-h-[70vh] min-h-[240px] flex-col gap-[var(--space-3)] overflow-y-auto rounded-[var(--radius-xl)] border border-line-subtle bg-surface-primary p-[var(--space-5)] sm:p-[var(--space-6)]"
    >
      {text ? (
        <Markdown
          skipHtml
          disallowedElements={['img']}
          unwrapDisallowed
          urlTransform={safeUrl}
          components={components}
        >
          {text}
        </Markdown>
      ) : (
        <p className="text-sm text-ink-muted">{t.empty}</p>
      )}
    </article>
  );
}
