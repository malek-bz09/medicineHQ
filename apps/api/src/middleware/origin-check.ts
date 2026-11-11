import type { MiddlewareHandler } from 'hono';
import { env } from '../env';
import { AppError } from '../errors';

const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS']);
const allowedOrigin = new URL(env.WEB_URL).origin;

/**
 * Rejects non-GET requests whose Origin is not WEB_URL (spec §4), as CSRF
 * defence on top of SameSite=Lax cookies. A missing Origin is rejected too:
 * browsers always send it on cross-site and same-origin POST/PUT/PATCH/DELETE.
 */
export const originCheck: MiddlewareHandler = async (c, next) => {
  if (!safeMethods.has(c.req.method) && c.req.header('origin') !== allowedOrigin) {
    throw new AppError('FORBIDDEN', 403, 'Origin not allowed');
  }
  await next();
};
