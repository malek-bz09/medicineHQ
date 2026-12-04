import { permissionSchema, type Permission, type Role } from '@mhq/contracts';
import { AppError } from '../errors';
import type { SessionUser } from '../types';

/** Admin and super-admin sessions expire for privileged routes after 12 hours (spec §4). */
export const ADMIN_SESSION_MAX_AGE_MS = 12 * 60 * 60 * 1000;

const adminRoles: readonly Role[] = ['admin', 'super_admin'];

export function isAdminRole(role: Role): boolean {
  return adminRoles.includes(role);
}

export function requireUser(user: SessionUser | null | undefined): SessionUser {
  if (!user) throw new AppError('UNAUTHENTICATED', 401, 'Sign in required');
  return user;
}

/** Rejects admin sessions created more than 12 hours ago: the admin signs in again. */
export function assertFreshAdminSession(user: SessionUser, now: Date = new Date()): void {
  if (now.getTime() - user.sessionCreatedAt.getTime() > ADMIN_SESSION_MAX_AGE_MS) {
    throw new AppError('UNAUTHENTICATED', 401, 'Admin session expired, sign in again');
  }
}

/**
 * The permissions an admin effectively holds: every permission for the super
 * admin (spec §4, D-20, same rule as `GET /me`), the granted ones for an
 * admin, none for anyone else.
 */
export function effectivePermissions(
  user: Pick<SessionUser, 'role' | 'permissions'>,
): Permission[] {
  if (user.role === 'super_admin') return [...permissionSchema.options];
  return user.role === 'admin' ? user.permissions : [];
}
