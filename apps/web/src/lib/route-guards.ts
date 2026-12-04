import type { Me, Permission, Role } from '@mhq/contracts';
import { redirect } from 'next/navigation';
import { getCurrentUser } from './server-api';

// Server-only: used by the protected layouts (spec §9 "Data and auth").

export type GuardOptions = {
  /** `/account` and `/onboarding` are reachable before onboarding (spec §4). */
  allowIncomplete?: boolean;
  /** Only these roles may enter; others go to `fallback`. */
  roles?: readonly Role[];
  /** Admin section that needs one permission (the super admin has all three). */
  permission?: Permission;
  /** Where a user who fails `roles` or `permission` is sent (no locale prefix). */
  fallback?: string;
};

/** Where a signed-in user starts, by status and role. */
export function homePathFor(me: Pick<Me, 'role' | 'status'>): string {
  if (me.status === 'incomplete') return '/onboarding';
  if (me.status === 'suspended') return '/onboarding/suspended';
  if (me.role === 'admin' || me.role === 'super_admin') return '/admin';
  if (me.role === 'teacher') return '/teach';
  return '/learn';
}

function goTo(locale: string, path: string): never {
  redirect(`/${locale}${path}`);
}

/**
 * Loads GET /api/me with the forwarded cookie and redirects when the viewer may
 * not see the area: no session → login, suspended → suspended screen,
 * incomplete → onboarding, wrong role or missing permission → `fallback`.
 */
export async function requireMe(locale: string, options: GuardOptions = {}): Promise<Me> {
  const me = await getCurrentUser();
  if (!me) goTo(locale, '/login');
  if (me.status === 'suspended') goTo(locale, '/onboarding/suspended');
  if (me.status === 'incomplete' && !options.allowIncomplete) goTo(locale, '/onboarding');
  if (options.roles && !options.roles.includes(me.role)) {
    goTo(locale, options.fallback ?? homePathFor(me));
  }
  if (options.permission && !me.permissions.includes(options.permission)) {
    goTo(locale, options.fallback ?? '/admin');
  }
  return me;
}

export const ADMIN_ROLES = ['admin', 'super_admin'] as const satisfies readonly Role[];
