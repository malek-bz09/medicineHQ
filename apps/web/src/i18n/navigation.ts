'use client';

import React from 'react';
import { createNavigation } from 'next-intl/navigation';
import { useParams as useNextParams, useSearchParams as useNextSearchParams } from 'next/navigation';
import { routing } from './routing';

const nav = createNavigation(routing);

export const { redirect, usePathname, useRouter, getPathname } = nav;

export interface LinkProps extends Omit<React.ComponentProps<typeof nav.Link>, 'href'> {
  href?: string;
  to?: string;
}

/**
 * Locale-aware Link that accepts both `href` (Next.js) and `to` (React Router)
 */
export const Link = React.forwardRef<HTMLAnchorElement, LinkProps>(function Link(
  { to, href, ...props },
  ref
) {
  const targetHref = href ?? to ?? '/';
  return React.createElement(nav.Link, { ref, href: targetHref, ...props });
});

/**
 * Locale-aware useNavigate adapter for Next.js App Router
 */
export function useNavigate() {
  const router = nav.useRouter();
  return React.useCallback(
    (to: string | number, options?: { replace?: boolean }) => {
      if (typeof to === 'number') {
        if (to === -1) {
          router.back();
        }
        return;
      }
      if (options?.replace) {
        router.replace(to);
      } else {
        router.push(to);
      }
    },
    [router]
  );
}

/**
 * useLocation adapter returning { pathname, search, hash, state }
 */
export function useLocation() {
  const pathname = nav.usePathname();
  const searchParams = useNextSearchParams();
  return {
    pathname,
    search: searchParams?.toString() ? `?${searchParams.toString()}` : '',
    hash: typeof window !== 'undefined' ? window.location.hash : '',
    state: null,
  };
}

/**
 * useSearchParams adapter returning [searchParams, setSearchParams] tuple (React Router style)
 */
export function useSearchParams(): [
  URLSearchParams,
  (
    params: Record<string, string | number | undefined> | URLSearchParams,
    options?: { replace?: boolean }
  ) => void
] {
  const nextSearchParams = useNextSearchParams();
  const router = nav.useRouter();
  const pathname = nav.usePathname();

  const setSearchParams = React.useCallback(
    (
      newParams: Record<string, string | number | undefined> | URLSearchParams,
      options?: { replace?: boolean }
    ) => {
      const current = new URLSearchParams(nextSearchParams?.toString() ?? '');
      if (newParams instanceof URLSearchParams) {
        const query = newParams.toString();
        const url = query ? `${pathname}?${query}` : pathname;
        if (options?.replace) {
          router.replace(url);
        } else {
          router.push(url);
        }
      } else {
        Object.entries(newParams).forEach(([k, v]) => {
          if (v === undefined) current.delete(k);
          else current.set(k, String(v));
        });
        const query = current.toString();
        const url = query ? `${pathname}?${query}` : pathname;
        if (options?.replace) {
          router.replace(url);
        } else {
          router.push(url);
        }
      }
    },
    [nextSearchParams, pathname, router]
  );

  const sp = React.useMemo(() => {
    return new URLSearchParams(nextSearchParams?.toString() ?? '');
  }, [nextSearchParams]);

  return [sp, setSearchParams];
}

/**
 * useParams adapter typed for Next.js params
 */
export function useParams<T extends Record<string, string | string[]>>() {
  return useNextParams() as T;
}
