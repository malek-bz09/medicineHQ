'use client';

import { resolveAssetUrl } from '@/assets/media';
import { apiRequest, USE_MOCKS } from '@/services/apiClient';
import { API_ENDPOINTS } from '@/services/endpoints';
import {
  MOCK_CATEGORIES,
  MOCK_JOINED_TEACHERS,
  MOCK_OPPORTUNITIES,
  MOCK_SERVICE_PILLARS,
  MOCK_TESTIMONIALS,
} from '@/services/mocks/mockData';
import type {
  CreateOpportunityPayload,
  JoinedTeacher,
  MedicalCategory,
  Opportunity,
  ServicePillar,
  Testimonial,
} from '@/types';

const MOCK_OPPORTUNITIES_KEY = 'medhq_mock_opportunities';
const delay = (ms = 60) => new Promise((resolve) => setTimeout(resolve, ms));

function loadStoredOpportunities(): Opportunity[] {
  const raw = localStorage.getItem(MOCK_OPPORTUNITIES_KEY);
  if (!raw) return MOCK_OPPORTUNITIES;
  try {
    const parsed = JSON.parse(raw) as Opportunity[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : MOCK_OPPORTUNITIES;
  } catch {
    return MOCK_OPPORTUNITIES;
  }
}

export const landingService = {
  /**
   * Fetch medical categories & specialties for the public landing page.
   * // BACKEND: GET /public/categories
   */
  async getCategories(): Promise<MedicalCategory[]> {
    if (USE_MOCKS) {
      return MOCK_CATEGORIES;
    }

    return apiRequest<MedicalCategory[]>(API_ENDPOINTS.LANDING.CATEGORIES, {
      method: 'GET',
    });
  },

  /**
   * Fetch service pillars (Éducation & Créer).
   * // BACKEND: Optional CMS endpoint or static platform configuration.
   */
  async getServicePillars(): Promise<ServicePillar[]> {
    return MOCK_SERVICE_PILLARS;
  },

  /**
   * Fetch latest public opportunities teaser posted by teachers & students.
   * // BACKEND: GET /public/opportunities?limit=6
   */
  async getOpportunities(): Promise<Opportunity[]> {
    if (USE_MOCKS) {
      return loadStoredOpportunities();
    }

    return apiRequest<Opportunity[]>(API_ENDPOINTS.LANDING.OPPORTUNITIES, {
      method: 'GET',
    });
  },

  /**
   * Allow teachers or students to publish a new opportunity so it immediately appears in the teaser.
   * // BACKEND: POST /public/opportunities (authenticated teacher/student)
   */
  async createOpportunity(
    payload: CreateOpportunityPayload,
    authorName: string,
    authorRole: 'teacher' | 'student'
  ): Promise<Opportunity> {
    if (USE_MOCKS) {
      await delay(80);
      const current = loadStoredOpportunities();
      const created: Opportunity = {
        id: `opp_${Date.now()}`,
        title: payload.title.trim(),
        type: payload.type,
        organization: payload.organization.trim(),
        location: payload.location.trim(),
        specialty: payload.specialty,
        authorName,
        authorRole,
        publishedAt: 'À l’instant',
        status: 'open',
        summary: payload.summary.trim(),
        imageUrl: resolveAssetUrl('/src/assets/images/opportunity_clinical_research_1794661805202.jpg'),
      };
      const next = [created, ...current];
      localStorage.setItem(MOCK_OPPORTUNITIES_KEY, JSON.stringify(next));
      return created;
    }

    return apiRequest<Opportunity>(API_ENDPOINTS.LANDING.OPPORTUNITIES, {
      method: 'POST',
      body: payload,
    });
  },

  /**
   * Fetch verified student and teacher testimonials for the landing page.
   * // BACKEND: GET /public/testimonials
   */
  async getTestimonials(): Promise<Testimonial[]> {
    if (USE_MOCKS) {
      return MOCK_TESTIMONIALS;
    }

    return apiRequest<Testimonial[]>(API_ENDPOINTS.LANDING.TESTIMONIALS, {
      method: 'GET',
    });
  },

  /**
   * Fetch verified faculty & teachers who already joined MedHQ.
   * // BACKEND: GET /public/teachers
   */
  async getJoinedTeachers(): Promise<JoinedTeacher[]> {
    if (USE_MOCKS) {
      return MOCK_JOINED_TEACHERS;
    }

    return apiRequest<JoinedTeacher[]>(API_ENDPOINTS.LANDING.TEACHERS, {
      method: 'GET',
    });
  },
};
