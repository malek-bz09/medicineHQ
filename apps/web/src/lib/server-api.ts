import type { Me } from '@mhq/contracts';
import { cookies } from 'next/headers';
import { cache } from 'react';

// Server-only module: next/headers fails loudly if a client component imports it.

const apiUrl = process.env.API_URL ?? 'http://localhost:3001';

/**
 * Server Components and route handlers call the API directly at API_URL and
 * forward the incoming cookie (spec §3, §9). Returns null on any non-2xx.
 */
export async function serverApi<T>(path: string, init?: RequestInit): Promise<T | null> {
  const cookieHeader = (await cookies()).toString();
  try {
    const response = await fetch(`${apiUrl}/api${path}`, {
      ...init,
      headers: { ...(cookieHeader ? { cookie: cookieHeader } : {}), ...init?.headers },
      cache: 'no-store',
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    // API down: render the page as for a visitor rather than crash the shell.
    return null;
  }
}

/** The signed-in user from GET /api/me (contracts `Me`), or null without a valid session. */
export type CurrentUser = Me;

/** Cached per request, so nested layouts and the header share one GET /api/me. */
export const getCurrentUser = cache((): Promise<Me | null> => serverApi<Me>('/me'));
