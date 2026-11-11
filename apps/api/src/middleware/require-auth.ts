import type { MiddlewareHandler } from 'hono';
import type { AppEnv } from '../types';
import { requireUser } from './access';

/** 401 UNAUTHENTICATED without a valid session. */
export const requireAuth: MiddlewareHandler<AppEnv> = async (c, next) => {
  requireUser(c.get('user'));
  await next();
};
