import { errorCodeSchema, type ApiError, type ErrorCode } from '@mhq/contracts';

/** Thrown by the fetch wrapper so UI code can switch on ErrorCode. */
export class ApiClientError extends Error {
  readonly code: ErrorCode;
  readonly statusCode: number;
  readonly details?: unknown;

  constructor(error: ApiError) {
    super(error.message);
    this.name = 'ApiClientError';
    this.code = error.code;
    this.statusCode = error.statusCode;
    this.details = error.details;
  }
}

/**
 * Maps any error body to our ApiError. Unknown codes (e.g. Better Auth's own
 * `{ code, message }` errors) become INTERNAL_ERROR with the original code in details.
 */
export function toApiError(status: number, body: unknown, fallbackMessage: string): ApiError {
  const raw = (body ?? {}) as { code?: unknown; message?: unknown; details?: unknown };
  const parsed = errorCodeSchema.safeParse(raw.code);
  return {
    statusCode: status,
    code: parsed.success ? parsed.data : 'INTERNAL_ERROR',
    message: typeof raw.message === 'string' ? raw.message : fallbackMessage,
    details: parsed.success ? raw.details : { upstreamCode: raw.code ?? null },
  };
}

/** Same-origin fetch wrapper for client components (spec §9). */
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: {
      'content-type': 'application/json',
      ...init?.headers,
    },
  });

  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    throw new ApiClientError(toApiError(response.status, body, response.statusText));
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export * from './api/index';

