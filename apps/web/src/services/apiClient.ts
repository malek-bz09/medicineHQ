import type { ApiErrorPayload } from '@/types';

/**
 * MedHQ REST API Client
 * Single source of truth for base URL, auth token injection, and normalized error handling.
 * // BACKEND: Confirm whether auth uses Authorization Bearer JWT or HttpOnly session cookie (credentials: 'include').
 */

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || '/api';

export const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS !== 'false';

let authToken: string | null = null;

export function setApiAuthToken(token: string | null): void {
  authToken = token;
}

export function getApiAuthToken(): string | null {
  return authToken;
}

export class ApiError extends Error implements ApiErrorPayload {
  status: number;
  fieldErrors?: Record<string, string>;

  constructor(message: string, status: number, fieldErrors?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers = new Headers(options.headers);

  if (!(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  headers.set('Accept', 'application/json');

  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }

  // BACKEND: If using HttpOnly cookies instead of JWT Bearer tokens, keep credentials: 'include'
  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: 'include',
    body:
      options.body instanceof FormData
        ? options.body
        : options.body !== undefined
          ? JSON.stringify(options.body)
          : undefined,
  });

  if (!response.ok) {
    let errorMessage = 'Une erreur réseau est survenue. Veuillez réessayer.';
    let fieldErrors: Record<string, string> | undefined;

    try {
      const payload = (await response.json()) as Partial<ApiErrorPayload>;
      if (payload.message) errorMessage = payload.message;
      if (payload.fieldErrors) fieldErrors = payload.fieldErrors;
    } catch {
      // Fallback to HTTP status message when body is non-JSON
      errorMessage = response.statusText || errorMessage;
    }

    throw new ApiError(errorMessage, response.status, fieldErrors);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
