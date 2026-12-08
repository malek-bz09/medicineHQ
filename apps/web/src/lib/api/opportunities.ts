import type {
  CreateOpportunityInput,
  MyOpportunity,
  MyOpportunityList,
  OpportunityLabelList,
  OpportunityList,
  UpdateOpportunityInput,
} from '@mhq/contracts';
import { apiRequest } from '@/services/apiClient';

/**
 * Opportunity board client (spec §6 Opportunities, D-24, D-30).
 * Types come from `@mhq/contracts`; this module re-exports none of them, so the
 * legacy mock types in `./types` keep their names in the `@/lib/api` barrel.
 */

/** Board page size; the API caps `pageSize` at 100. */
export const OPPORTUNITY_PAGE_SIZE = 20;

export interface OpportunityBoardQuery {
  labelId?: string;
  page?: number;
}

/** `GET /opportunity-labels`: public bare array (freelance, internship, seminar, job, other). */
export function getOpportunityLabels(): Promise<OpportunityLabelList> {
  return apiRequest<OpportunityLabelList>('/opportunity-labels');
}

/** `GET /opportunities`: published posts only, newest first; onboarded users. */
export function getOpportunities(query: OpportunityBoardQuery = {}): Promise<OpportunityList> {
  const params = new URLSearchParams({
    page: String(query.page ?? 1),
    pageSize: String(OPPORTUNITY_PAGE_SIZE),
  });
  if (query.labelId) params.set('labelId', query.labelId);
  return apiRequest<OpportunityList>(`/opportunities?${params.toString()}`);
}

/** `GET /me/opportunities`: own posts in every status with the admin's comment. */
export function getMyOpportunities(): Promise<MyOpportunityList> {
  return apiRequest<MyOpportunityList>('/me/opportunities');
}

/** `POST /opportunities`: validated student or teacher; the post starts `pending`. 429 past the daily limit. */
export function createOpportunity(input: CreateOpportunityInput): Promise<MyOpportunity> {
  return apiRequest<MyOpportunity>('/opportunities', { method: 'POST', body: input });
}

/** `PATCH /opportunities/:id`: author only, while `pending` or `refused` (a refused post goes back to `pending`). */
export function updateOpportunity(
  id: string,
  input: UpdateOpportunityInput,
): Promise<MyOpportunity> {
  return apiRequest<MyOpportunity>(`/opportunities/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: input,
  });
}

/** `DELETE /opportunities/:id`: author only, any status. */
export function deleteOpportunity(id: string): Promise<void> {
  return apiRequest<void>(`/opportunities/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
