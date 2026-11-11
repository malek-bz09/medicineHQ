import type { Permission } from '@mhq/contracts';
import type { MiddlewareHandler } from 'hono';
import { AppError } from '../errors';
import type { AppEnv } from '../types';
import { assertFreshAdminSession, isAdminRole, requireUser } from './access';

/**
 * Admin routes (spec §4): the caller must be an admin or super admin with a
 * session younger than 12 h and hold every listed permission. The super admin
 * passes every permission check. With no permissions listed, any admin passes
 * (e.g. `/admin/stats`, which filters by permission itself).
 */
export function requirePermission(...permissions: Permission[]): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const user = requireUser(c.get('user'));
    if (!isAdminRole(user.role)) throw new AppError('FORBIDDEN', 403, 'Admins only');
    assertFreshAdminSession(user);

    if (user.role !== 'super_admin') {
      const missing = permissions.filter((p) => !user.permissions.includes(p));
      if (missing.length > 0) {
        throw new AppError('MISSING_PERMISSION', 403, 'Missing permission', { missing });
      }
    }
    await next();
  };
}
