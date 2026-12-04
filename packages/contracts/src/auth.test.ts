import { describe, expect, it } from 'vitest';
import {
  meDocumentBodySchema,
  meFixtures,
  meSchema,
  onboardingBodySchema,
  updateMeBodySchema,
} from './auth';
import { majorListSchema, referenceListFixtures, universityListSchema } from './catalog';

describe('/me contracts', () => {
  it('fixtures match their schemas', () => {
    for (const me of [
      meFixtures.incompleteStudent,
      meFixtures.pendingStudent,
      meFixtures.refusedTeacher,
      meFixtures.admin,
    ]) {
      expect(meSchema.parse(me)).toEqual(me);
    }
    expect(onboardingBodySchema.parse(meFixtures.studentOnboarding)).toEqual(
      meFixtures.studentOnboarding,
    );
    expect(onboardingBodySchema.parse(meFixtures.teacherOnboarding)).toEqual(
      meFixtures.teacherOnboarding,
    );
    expect(universityListSchema.parse(referenceListFixtures.universities)).toEqual(
      referenceListFixtures.universities,
    );
    expect(majorListSchema.parse(referenceListFixtures.majors)).toEqual(
      referenceListFixtures.majors,
    );
  });

  it.each([
    { ...meFixtures.studentOnboarding, academicYear: 0 },
    { ...meFixtures.studentOnboarding, academicYear: 8 },
    { ...meFixtures.studentOnboarding, universityId: 'not-a-uuid' },
    { ...meFixtures.studentOnboarding, status: 'validated' },
    { ...meFixtures.teacherOnboarding, credential: { type: 'professional_number' } },
    { ...meFixtures.teacherOnboarding, credential: undefined },
    { ...meFixtures.teacherOnboarding, specialty: '  ' },
    // Document keys are required once uploads ship (#24).
    { ...meFixtures.studentOnboarding, documentKey: undefined },
    { ...meFixtures.studentOnboarding, documentKey: null },
    { ...meFixtures.teacherOnboarding, credential: { type: 'diploma' } },
    { ...meFixtures.teacherOnboarding, credential: { type: 'diploma', diplomaKey: null } },
    { role: 'admin' },
  ])('rejects onboarding body %o', (body) => {
    expect(onboardingBodySchema.safeParse(body).success).toBe(false);
  });

  it('PATCH /me accepts name and locale only', () => {
    expect(updateMeBodySchema.parse({ name: ' Amina ', locale: 'ar' })).toEqual({
      name: 'Amina',
      locale: 'ar',
    });
    for (const body of [{}, { academicYear: 4 }, { role: 'admin' }, { status: 'validated' }]) {
      expect(updateMeBodySchema.safeParse(body).success).toBe(false);
    }
  });

  it('POST /me/document takes exactly one credential', () => {
    expect(meDocumentBodySchema.safeParse({ documentKey: 'documents/u/a.pdf' }).success).toBe(true);
    expect(meDocumentBodySchema.safeParse({ professionalNumber: 'ORD-1' }).success).toBe(true);
    expect(meDocumentBodySchema.safeParse({}).success).toBe(false);
    expect(
      meDocumentBodySchema.safeParse({ documentKey: 'k', professionalNumber: 'ORD-1' }).success,
    ).toBe(false);
  });

  it('a profile never carries document keys', () => {
    const parsed = meSchema.parse({
      ...meFixtures.refusedTeacher,
      profile: { ...meFixtures.refusedTeacher.profile, diplomaKey: 'documents/x/secret.pdf' },
    });
    expect(JSON.stringify(parsed)).not.toMatch(/diplomaKey|secret/);
  });
});
