import type { MiddlewareHandler } from 'hono';
import type { Role } from '@mhq/contracts';

/** TODO: factory that checks c.var.user.role against the allowed roles. */
export function requireRole(..._roles: Role[]): MiddlewareHandler {
  return async (_c, next) => {
    await next();
  };
}
