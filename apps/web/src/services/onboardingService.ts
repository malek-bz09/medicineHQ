'use client';

import { apiRequest, ApiError, USE_MOCKS } from '@/services/apiClient';
import { getMockStoredSession, updateMockUser } from '@/services/authService';
import { API_ENDPOINTS } from '@/services/endpoints';
import type { OnboardingProfile, UploadedDocumentMeta, User } from '@/types';

const MOCK_ONBOARDING_KEY = 'medhq_mock_onboarding';
const delay = (ms = 480) => new Promise((resolve) => setTimeout(resolve, ms));

export interface SubmitOnboardingInput {
  firstName: string;
  lastName: string;
  phone: string;
  city: string;
  university: string;
  faculty: string;
  academicLevel: string;
  specialty: string;
  registrationNumber: string;
  motivation?: string;
  documents: UploadedDocumentMeta[];
}

export const onboardingService = {
  /**
   * Submit multi-step onboarding profile and verification documents.
   * Transitions user account status from 'onboarding_required' (or 'refused' resubmit) to 'pending'.
   * // BACKEND: POST /onboarding/profile -> returns updated { user, profile }
   */
  async submitOnboarding(
    input: SubmitOnboardingInput
  ): Promise<{ user: User; profile: OnboardingProfile }> {
    if (USE_MOCKS) {
      await delay();
      if (!input.documents || input.documents.length === 0) {
        throw new ApiError('Veuillez joindre au moins un justificatif officiel.', 422, {
          documents: 'Au moins un document justificatif (carte étudiant ou attestation) est requis.',
        });
      }

      const { user } = getMockStoredSession();
      if (!user) {
        throw new ApiError('Session expirée. Veuillez vous reconnecter.', 401);
      }

      const updatedUser: User = {
        ...user,
        firstName: input.firstName.trim(),
        lastName: input.lastName.trim(),
        university: input.university,
        specialty: input.specialty,
        academicLevel: input.academicLevel,
        status: 'pending',
        statusReason: undefined,
      };

      const profile: OnboardingProfile = {
        userId: updatedUser.id,
        firstName: input.firstName.trim(),
        lastName: input.lastName.trim(),
        phone: input.phone.trim(),
        city: input.city.trim(),
        university: input.university,
        faculty: input.faculty.trim(),
        academicLevel: input.academicLevel,
        specialty: input.specialty,
        registrationNumber: input.registrationNumber.trim(),
        motivation: input.motivation?.trim(),
        documents: input.documents,
        submittedAt: new Date().toISOString(),
      };

      updateMockUser(updatedUser);
      localStorage.setItem(MOCK_ONBOARDING_KEY, JSON.stringify(profile));
      return { user: updatedUser, profile };
    }

    return apiRequest<{ user: User; profile: OnboardingProfile }>(
      API_ENDPOINTS.ONBOARDING.PROFILE,
      {
        method: 'POST',
        body: input,
      }
    );
  },

  /**
   * Upload a verification document file (multipart/form-data).
   * // BACKEND: POST /onboarding/documents -> returns UploadedDocumentMeta
   */
  async uploadDocument(
    file: File,
    category: UploadedDocumentMeta['category']
  ): Promise<UploadedDocumentMeta> {
    if (USE_MOCKS) {
      await delay(350);
      return {
        id: `doc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        name: file.name,
        size: file.size,
        mimeType: file.type || 'application/pdf',
        category,
        uploadedAt: new Date().toISOString(),
      };
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('category', category);

    return apiRequest<UploadedDocumentMeta>(API_ENDPOINTS.ONBOARDING.UPLOAD_DOCUMENT, {
      method: 'POST',
      body: formData,
    });
  },

  /**
   * Fetch existing onboarding profile (e.g. for pending summary or resubmission after refusal).
   * // BACKEND: GET /onboarding/profile
   */
  async getOnboardingProfile(): Promise<OnboardingProfile | null> {
    if (USE_MOCKS) {
      await delay(200);
      const raw = localStorage.getItem(MOCK_ONBOARDING_KEY);
      if (!raw) return null;
      try {
        return JSON.parse(raw) as OnboardingProfile;
      } catch {
        return null;
      }
    }

    return apiRequest<OnboardingProfile | null>(API_ENDPOINTS.ONBOARDING.PROFILE, {
      method: 'GET',
    });
  },
};
