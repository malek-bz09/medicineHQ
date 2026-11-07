import type { MiddlewareHandler } from 'hono';

/**
 * Rejects non-GET requests whose Origin is not WEB_URL (spec §4).
 * TODO: compare c.req.header('origin') against env.WEB_URL.
 */
export const originCheck: MiddlewareHandler = async (_c, next) => {
  await next();
};
