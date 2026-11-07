import type { MiddlewareHandler } from 'hono';

/** TODO: allow every status except incomplete, otherwise ONBOARDING_REQUIRED. */
export const requireOnboarded: MiddlewareHandler = async (_c, next) => {
  await next();
};
