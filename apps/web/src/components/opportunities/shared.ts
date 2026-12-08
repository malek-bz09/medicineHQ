'use client';

import type { OpportunityLabel } from '@mhq/contracts';
import { useQuery } from '@tanstack/react-query';
import { getOpportunityLabels } from '@/lib/api/opportunities';
import { queryKeys } from '@/lib/query-keys';
import { ApiError } from '@/services/apiClient';

export type UiLocale = 'fr' | 'ar';

export function toUiLocale(locale: string): UiLocale {
  return locale === 'ar' ? 'ar' : 'fr';
}

/** Labels change rarely: cache them for the session. */
export function useOpportunityLabels() {
  return useQuery({
    queryKey: queryKeys.opportunityLabels,
    queryFn: getOpportunityLabels,
    staleTime: Infinity,
  });
}

export function labelName(label: OpportunityLabel, locale: UiLocale): string {
  return locale === 'ar' ? label.nameAr : label.nameFr;
}

export function formatDate(iso: string, locale: UiLocale): string {
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-DZ' : 'fr-FR', {
    dateStyle: 'medium',
  }).format(new Date(iso));
}

/** What went wrong with a write, from the HTTP status (the API's messages are not localized). */
export type OpportunityErrorKind =
  | 'rateLimited'
  | 'notAllowed'
  | 'invalidState'
  | 'notFound'
  | 'validation'
  | 'signedOut'
  | 'generic';

export function opportunityErrorKind(error: unknown): OpportunityErrorKind {
  if (!(error instanceof ApiError)) return 'generic';
  switch (error.status) {
    case 400:
      return 'validation';
    case 401:
      return 'signedOut';
    case 403:
      return 'notAllowed';
    case 404:
      return 'notFound';
    case 409:
      return 'invalidState';
    case 429:
      return 'rateLimited';
    default:
      return 'generic';
  }
}
