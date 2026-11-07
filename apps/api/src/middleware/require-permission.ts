import type { MiddlewareHandler } from 'hono';
import type { Permission } from '@mhq/contracts';

/** TODO: factory that checks the admin's permissions; the super admin passes all. */
export function requirePermission(..._permissions: Permission[]): MiddlewareHandler {
  return async (_c, next) => {
    await next();
  };
}
