'use client';

import {
  type MajorList,
  type Me,
  type MeDocumentBody,
  type MeStatusResponse,
  type OnboardingBody,
  type UniversityList,
  type UpdateMeBody,
} from '@mhq/contracts';
import { api } from '@/lib/api';
import { USE_MOCKS } from '@/services/apiClient';
import { getMockStoredSession, updateMockUser } from '@/services/authService';

/**
 * Onboarding, account and document calls (spec §6 "Auth, onboarding and
 * profile"). Errors are `ApiClientError` with a contracts `ErrorCode`.
 */
export const onboardingService = {
  listUniversities(): Promise<UniversityList> {
    return api<UniversityList>('/universities');
  },

  listMajors(): Promise<MajorList> {
    return api<MajorList>('/majors');
  },

  getMe(): Promise<Me> {
    return api<Me>('/me');
  },

  /** `POST /me/onboarding`: incomplete → pending. */
  async submitOnboarding(body: OnboardingBody): Promise<MeStatusResponse> {
    if (USE_MOCKS) {
      // Mock mode only moves the stored demo user to pending.
      const { user } = getMockStoredSession();
      if (user) updateMockUser({ ...user, status: 'pending' });
      return { status: 'pending' };
    }
    return api<MeStatusResponse>('/me/onboarding', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  /** `POST /me/document` (refused users): new document or number → pending. */
  resubmitDocument(body: MeDocumentBody): Promise<MeStatusResponse> {
    return api<MeStatusResponse>('/me/document', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  /** `PATCH /me`: name and/or locale. */
  updateMe(body: UpdateMeBody): Promise<Me> {
    return api<Me>('/me', { method: 'PATCH', body: JSON.stringify(body) });
  },
};
