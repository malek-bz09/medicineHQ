import type { ApiError, ErrorCode } from '@mhq/contracts';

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
    const error = (await response.json().catch(() => null)) as ApiError | null;
    throw new ApiClientError(
      error ?? {
        statusCode: response.status,
        code: 'INTERNAL_ERROR',
        message: response.statusText,
      },
    );
  }

  return (await response.json()) as T;
}

export * from './api/index';

