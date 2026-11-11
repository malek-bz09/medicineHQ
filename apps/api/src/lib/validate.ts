import { zValidator } from '@hono/zod-validator';
import type { ValidationTargets } from 'hono';
import { z } from 'zod';
import { AppError } from '../errors';

/**
 * zValidator that reports failures as AppError('VALIDATION', 400), so every
 * invalid request gets the standard `{ statusCode, code, message, details }` body.
 * Use this in every routes.ts instead of zValidator directly.
 */
export function validate<Target extends keyof ValidationTargets, Schema extends z.ZodType>(
  target: Target,
  schema: Schema,
) {
  return zValidator(target, schema, (result) => {
    if (!result.success) {
      throw new AppError('VALIDATION', 400, 'Invalid request', z.flattenError(result.error));
    }
  });
}
