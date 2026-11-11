import type { MiddlewareHandler } from 'hono';
import { AppError } from '../errors';
import type { AppEnv } from '../types';
import { requireUser } from './access';

/** Every status except `incomplete` (spec §4: incomplete accounts reach only onboarding and their account). */
export const requireOnboarded: MiddlewareHandler<AppEnv> = async (c, next) => {
  const user = requireUser(c.get('user'));
  if (user.status === 'incomplete') {
    throw new AppError('ONBOARDING_REQUIRED', 403, 'Complete onboarding first');
  }
  await next();
};
