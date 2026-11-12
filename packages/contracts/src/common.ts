import { z } from 'zod';

/** Every API error code. Keep in sync with apps/api/src/errors.ts. */
export const errorCodeSchema = z.enum([
  'UNAUTHENTICATED',
  'FORBIDDEN',
  'NOT_FOUND',
  'VALIDATION',
  'CONFLICT',
  'RATE_LIMITED',
  'INTERNAL_ERROR',
  'ONBOARDING_REQUIRED',
  'ACCOUNT_PENDING',
  'ACCOUNT_REFUSED',
  'ACCOUNT_SUSPENDED',
  'MISSING_PERMISSION',
  'NOT_ENROLLED',
  'INVALID_STATE',
  'INVALID_UPLOAD',
  'ALREADY_IMPORTED',
  'YEAR_REQUIRED',
  'PAYMENT_REQUIRED',
]);
export type ErrorCode = z.infer<typeof errorCodeSchema>;

export const apiErrorSchema = z.object({
  statusCode: z.number().int(),
  code: errorCodeSchema,
  message: z.string(),
  details: z.unknown().optional(),
});
export type ApiError = z.infer<typeof apiErrorSchema>;

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

export function paginatedSchema<T extends z.ZodTypeAny>(item: T) {
  return z.object({
    items: z.array(item),
    total: z.number().int(),
    page: z.number().int(),
    pageSize: z.number().int(),
  });
}

export type Paginated<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
};

export const idParamSchema = z.object({ id: z.string().uuid() });
export const slugParamSchema = z.object({ slug: z.string().min(1) });
