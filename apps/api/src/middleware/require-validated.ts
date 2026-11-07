import type { MiddlewareHandler } from 'hono';

/** TODO: require status = validated, otherwise ACCOUNT_PENDING / ACCOUNT_REFUSED / ACCOUNT_SUSPENDED. */
export const requireValidated: MiddlewareHandler = async (_c, next) => {
  await next();
};
