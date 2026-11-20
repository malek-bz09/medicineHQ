import {
  loadStoredOpportunities,
  mockDelay,
  saveStoredOpportunities,
} from './mockStore';
import type { CreateOpportunityPayload, Opportunity, OpportunityType } from './types';

export interface OpportunityFilters {
  type?: OpportunityType | 'all';
  specialty?: string;
  authorRole?: 'all' | 'teacher' | 'student';
  search?: string;
}

export async function getOpportunities(
  filters?: OpportunityFilters
): Promise<Opportunity[]> {
  await mockDelay(220);

  const list = loadStoredOpportunities();
  const query = filters?.search?.trim().toLowerCase() || '';

  return list.filter((opp) => {
    if (filters?.type && filters.type !== 'all') {
      if (opp.type !== filters.type) return false;
    }
    if (filters?.specialty && filters.specialty !== 'all') {
      if (opp.specialty !== filters.specialty) return false;
    }
    if (filters?.authorRole && filters.authorRole !== 'all') {
      if (opp.authorRole !== filters.authorRole) return false;
    }
    if (query) {
      const haystack = `${opp.title} ${opp.organization} ${opp.location} ${opp.specialty} ${opp.summary} ${opp.authorName}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

export async function getOpportunityFilterOptions(): Promise<{
  types: OpportunityType[];
  specialties: string[];
  authorRoles: Array<'teacher' | 'student'>;
}> {
  await mockDelay(80);
  const list = loadStoredOpportunities();
  const specialties = Array.from(new Set(list.map((o) => o.specialty))).sort((a, b) =>
    a.localeCompare(b, 'fr')
  );
  return {
    types: ['stage', 'recherche', 'mentorat', 'congres'],
    specialties,
    authorRoles: ['teacher', 'student'],
  };
}

export async function getOpportunityById(opportunityId: string): Promise<Opportunity> {
  await mockDelay(180);

  const list = loadStoredOpportunities();
  const opp = list.find((item) => item.id === opportunityId);
  if (!opp) {
    throw new Error('Cette opportunité est introuvable ou a été archivée.');
  }
  return opp;
}

export async function createOpportunity(
  payload: CreateOpportunityPayload,
  author: { name: string; role: 'student' | 'teacher' } = {
    name: 'Youssef Mansouri',
    role: 'student',
  }
): Promise<Opportunity> {
  await mockDelay(260);

  const existing = loadStoredOpportunities();
  const created: Opportunity = {
    id: `opp_${Date.now()}`,
    title: payload.title.trim(),
    type: payload.type,
    organization: payload.organization.trim(),
    location: payload.location.trim(),
    specialty: payload.specialty.trim(),
    authorName: author.name,
    authorRole: author.role,
    publishedAt: 'Aujourd’hui',
    status: 'open',
    summary: payload.summary.trim(),
    deadline: payload.deadline?.trim() || undefined,
    contactEmail: payload.contactEmail?.trim() || undefined,
    details: [payload.summary.trim()],
    requirements: ['Étudiants en médecine inscrits sur MedHQ'],
  };

  saveStoredOpportunities([created, ...existing]);
  return created;
}
