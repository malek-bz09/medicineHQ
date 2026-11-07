import type { ContentfulStatusCode } from 'hono/utils/http-status';
import type { ErrorCode } from '@mhq/contracts';

/** Mirrors errorCodeSchema in @mhq/contracts. */
export type { ErrorCode };

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly statusCode: ContentfulStatusCode;
  readonly details?: unknown;

  constructor(
    code: ErrorCode,
    statusCode: ContentfulStatusCode = 400,
    message?: string,
    details?: unknown,
  ) {
    super(message ?? code);
    this.name = 'AppError';
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }
}

export const errors = {
  unauthenticated: () => new AppError('UNAUTHENTICATED', 401),
  forbidden: () => new AppError('FORBIDDEN', 403),
  notFound: (message?: string) => new AppError('NOT_FOUND', 404, message),
  invalidState: (message?: string) => new AppError('INVALID_STATE', 409, message),
  invalidUpload: (message?: string) => new AppError('INVALID_UPLOAD', 400, message),
} as const;
