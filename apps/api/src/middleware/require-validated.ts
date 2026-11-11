import type { MiddlewareHandler } from 'hono';
import { AppError } from '../errors';
import type { AppEnv } from '../types';
import { requireUser } from './access';

/** Requires status `validated` (spec §4 access matrix). */
export const requireValidated: MiddlewareHandler<AppEnv> = async (c, next) => {
  const user = requireUser(c.get('user'));
  switch (user.status) {
    case 'validated':
      break;
    case 'incomplete':
      throw new AppError('ONBOARDING_REQUIRED', 403, 'Complete onboarding first');
    case 'refused':
      throw new AppError('ACCOUNT_REFUSED', 403, 'Account refused');
    case 'pending':
    default:
      throw new AppError('ACCOUNT_PENDING', 403, 'Account not validated yet');
  }
  await next();
};
