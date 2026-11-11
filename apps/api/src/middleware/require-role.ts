import type { Role } from '@mhq/contracts';
import type { MiddlewareHandler } from 'hono';
import { AppError } from '../errors';
import type { AppEnv } from '../types';
import { assertFreshAdminSession, isAdminRole, requireUser } from './access';

/** 403 FORBIDDEN unless the user has one of the roles; admin roles also need a session younger than 12 h. */
export function requireRole(...roles: [Role, ...Role[]]): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const user = requireUser(c.get('user'));
    if (!roles.includes(user.role))
      throw new AppError('FORBIDDEN', 403, 'Not allowed for this role');
    if (isAdminRole(user.role)) assertFreshAdminSession(user);
    await next();
  };
}
