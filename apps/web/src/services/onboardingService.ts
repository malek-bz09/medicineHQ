'use client';

import {
  UPLOAD_RULES,
  type CreateUploadResponse,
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

const DOCUMENT_RULE = UPLOAD_RULES.document;

/** Accept attribute for document inputs (jpg, png, pdf; spec §8). */
export const DOCUMENT_ACCEPT = Object.keys(DOCUMENT_RULE.contentTypes).join(',');
export const DOCUMENT_MAX_BYTES = DOCUMENT_RULE.maxBytes;

export type DocumentFileProblem = 'type' | 'size';

/** Checks a file against the `document` upload rule before asking the API. */
export function checkDocumentFile(file: File): DocumentFileProblem | null {
  if (!Object.hasOwn(DOCUMENT_RULE.contentTypes, file.type)) return 'type';
  if (file.size === 0 || file.size > DOCUMENT_RULE.maxBytes) return 'size';
  return null;
}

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

  /**
   * Uploads an enrollment card or diploma: `POST /uploads` (purpose `document`)
   * for a presigned PUT, then the file straight to storage. Returns the key to
   * send with the form. Throws `Error('UPLOAD_FAILED')` when the PUT fails.
   */
  async uploadDocument(file: File): Promise<string> {
    const upload = await api<CreateUploadResponse>('/uploads', {
      method: 'POST',
      body: JSON.stringify({ purpose: 'document', contentType: file.type, size: file.size }),
    });
    const response = await fetch(upload.url, {
      method: upload.method,
      headers: upload.headers,
      body: file,
    });
    if (!response.ok) throw new Error('UPLOAD_FAILED');
    return upload.key;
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
