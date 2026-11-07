import type { MiddlewareHandler } from 'hono';

/**
 * Global session middleware (spec §4).
 * TODO: auth.api.getSession({ headers }) + load role/status/permissions from the DB
 * and set c.var.user (or null). Every request re-reads the DB.
 */
export const session: MiddlewareHandler = async (_c, next) => {
  await next();
};
