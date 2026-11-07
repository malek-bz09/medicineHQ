import type { MiddlewareHandler } from 'hono';

/** TODO: reject unauthenticated requests with UNAUTHENTICATED. */
export const requireAuth: MiddlewareHandler = async (_c, next) => {
  await next();
};
