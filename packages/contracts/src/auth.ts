/**
 * Auth, onboarding and profile contracts (spec §4, §6 "Auth, onboarding and profile").
 */
import { z } from 'zod';
import {
  academicYearSchema,
  accountDecisionSchema,
  accountStatusSchema,
  credentialTypeSchema,
  localeSchema,
  permissionSchema,
  roleSchema,
} from './enums';

/** Roles a visitor may choose at sign-up (spec §4). Any other role is refused. */
export const signUpRoleSchema = z.enum(['student', 'teacher']);
export type SignUpRole = z.infer<typeof signUpRoleSchema>;

/** Better Auth password length limits (its defaults). */
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

export const passwordSchema = z.string().min(PASSWORD_MIN_LENGTH).max(PASSWORD_MAX_LENGTH);

/** Body of `POST /api/auth/sign-up/email` (Better Auth). */
export const signUpBodySchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.email(),
  password: passwordSchema,
  role: signUpRoleSchema,
  locale: localeSchema.optional(),
  callbackURL: z.string().optional(),
});
export type SignUpBody = z.infer<typeof signUpBodySchema>;

/** Body of `POST /api/auth/sign-in/email` (Better Auth). */
export const signInBodySchema = z.object({
  email: z.email(),
  password: z.string().min(1),
  callbackURL: z.string().optional(),
});
export type SignInBody = z.infer<typeof signInBodySchema>;

/** Body of `POST /api/auth/request-password-reset` (Better Auth). */
export const requestPasswordResetBodySchema = z.object({
  email: z.email(),
  redirectTo: z.string().optional(),
});
export type RequestPasswordResetBody = z.infer<typeof requestPasswordResetBodySchema>;

/** Body of `POST /api/auth/reset-password` (Better Auth). */
export const resetPasswordBodySchema = z.object({
  token: z.string().min(1),
  newPassword: passwordSchema,
});
export type ResetPasswordBody = z.infer<typeof resetPasswordBodySchema>;

// ---------------------------------------------------------------------------
// /me: onboarding, account and document (spec §6)
// ---------------------------------------------------------------------------

/** Storage key returned by `POST /uploads` (spec §8); the API checks the object before saving it. */
export const uploadKeySchema = z.string().trim().min(1).max(500);

export const specialtySchema = z.string().trim().min(1).max(200);
export const bioSchema = z.string().trim().max(2000);
export const professionalNumberSchema = z.string().trim().min(1).max(100);

/** Student part of `POST /me/onboarding`. `documentKey` is the uploaded enrollment card (purpose `document`). */
export const studentOnboardingSchema = z
  .object({
    role: z.literal('student'),
    universityId: z.string().uuid(),
    majorId: z.string().uuid(),
    academicYear: academicYearSchema,
    documentKey: uploadKeySchema,
  })
  .strict();
export type StudentOnboarding = z.infer<typeof studentOnboardingSchema>;

/** A teacher proves their status with a diploma file or a professional serial number. */
export const teacherCredentialSchema = z.discriminatedUnion('type', [
  z
    .object({
      type: z.literal('diploma'),
      // The uploaded diploma (purpose `document`).
      diplomaKey: uploadKeySchema,
    })
    .strict(),
  z
    .object({
      type: z.literal('professional_number'),
      professionalNumber: professionalNumberSchema,
    })
    .strict(),
]);
export type TeacherCredential = z.infer<typeof teacherCredentialSchema>;

/** Teacher part of `POST /me/onboarding`. */
export const teacherOnboardingSchema = z
  .object({
    role: z.literal('teacher'),
    specialty: specialtySchema,
    bio: bioSchema.nullable().optional(),
    credential: teacherCredentialSchema,
  })
  .strict();
export type TeacherOnboarding = z.infer<typeof teacherOnboardingSchema>;

/** Body of `POST /me/onboarding`. `role` must match the caller's role (else 400 VALIDATION). */
export const onboardingBodySchema = z.discriminatedUnion('role', [
  studentOnboardingSchema,
  teacherOnboardingSchema,
]);
export type OnboardingBody = z.infer<typeof onboardingBodySchema>;

/** Response of `POST /me/onboarding` and `POST /me/document`: the new account status. */
export const meStatusResponseSchema = z.object({ status: accountStatusSchema });
export type MeStatusResponse = z.infer<typeof meStatusResponseSchema>;

/**
 * Body of `PATCH /me`: name and locale only. Strict, so `academicYear`, `role`,
 * `status` or any other key is a 400 VALIDATION (spec §6, §7 year rule).
 */
export const updateMeBodySchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    locale: localeSchema.optional(),
  })
  .strict()
  .refine((body) => body.name !== undefined || body.locale !== undefined, {
    message: 'Send name or locale',
  });
export type UpdateMeBody = z.infer<typeof updateMeBodySchema>;

/**
 * Body of `POST /me/document` (refused users only): a student sends a new
 * `documentKey`; a teacher sends a new `diplomaKey` or `professionalNumber`.
 */
export const meDocumentBodySchema = z.union([
  z.object({ documentKey: uploadKeySchema }).strict(),
  z.object({ diplomaKey: uploadKeySchema }).strict(),
  z.object({ professionalNumber: professionalNumberSchema }).strict(),
]);
export type MeDocumentBody = z.infer<typeof meDocumentBodySchema>;

/** University or major in the profile (same shape as the reference lists). */
export const meReferenceSchema = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  nameFr: z.string(),
  nameAr: z.string(),
});
export type MeReference = z.infer<typeof meReferenceSchema>;

/** Own student profile. Document keys are never returned, only whether one exists. */
export const meStudentProfileSchema = z.object({
  kind: z.literal('student'),
  university: meReferenceSchema,
  major: meReferenceSchema,
  academicYear: academicYearSchema,
  hasDocument: z.boolean(),
});
export type MeStudentProfile = z.infer<typeof meStudentProfileSchema>;

/** Own teacher profile. The diploma key is never returned, only whether one exists. */
export const meTeacherProfileSchema = z.object({
  kind: z.literal('teacher'),
  specialty: z.string(),
  bio: z.string().nullable(),
  credentialType: credentialTypeSchema,
  professionalNumber: z.string().nullable(),
  hasDocument: z.boolean(),
});
export type MeTeacherProfile = z.infer<typeof meTeacherProfileSchema>;

export const meProfileSchema = z.discriminatedUnion('kind', [
  meStudentProfileSchema,
  meTeacherProfileSchema,
]);
export type MeProfile = z.infer<typeof meProfileSchema>;

/** Newest account review of the user (e.g. a refusal and its comment). */
export const meLatestReviewSchema = z.object({
  decision: accountDecisionSchema,
  comment: z.string().nullable(),
  createdAt: z.iso.datetime(),
});
export type MeLatestReview = z.infer<typeof meLatestReviewSchema>;

/**
 * `GET /me` and `PATCH /me` response. `profile` is null before onboarding and
 * for admins; `permissions` is empty for non-admins and complete for the super admin.
 */
export const meSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.email(),
  role: roleSchema,
  status: accountStatusSchema,
  locale: localeSchema,
  permissions: z.array(permissionSchema),
  profile: meProfileSchema.nullable(),
  latestReview: meLatestReviewSchema.nullable(),
});
export type Me = z.infer<typeof meSchema>;

// Typed fixtures so the web app can build screens before the API is live.

const fixtureUniversity: MeReference = {
  id: '7a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
  slug: 'universite-alger-1',
  nameFr: "Université d'Alger 1",
  nameAr: 'جامعة الجزائر 1',
};

const fixtureMajor: MeReference = {
  id: '8b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d6e',
  slug: 'medecine',
  nameFr: 'Médecine',
  nameAr: 'الطب',
};

export const meFixtures = {
  incompleteStudent: {
    id: 'fixture-student-incomplete',
    name: 'Amina Benali',
    email: 'amina@example.com',
    role: 'student',
    status: 'incomplete',
    locale: 'fr',
    permissions: [],
    profile: null,
    latestReview: null,
  } satisfies Me,
  pendingStudent: {
    id: 'fixture-student-pending',
    name: 'Amina Benali',
    email: 'amina@example.com',
    role: 'student',
    status: 'pending',
    locale: 'fr',
    permissions: [],
    profile: {
      kind: 'student',
      university: fixtureUniversity,
      major: fixtureMajor,
      academicYear: 3,
      hasDocument: false,
    },
    latestReview: null,
  } satisfies Me,
  refusedTeacher: {
    id: 'fixture-teacher-refused',
    name: 'Dr Karim Haddad',
    email: 'karim@example.com',
    role: 'teacher',
    status: 'refused',
    locale: 'ar',
    permissions: [],
    profile: {
      kind: 'teacher',
      specialty: 'Cardiologie',
      bio: null,
      credentialType: 'professional_number',
      professionalNumber: 'ORD-12345',
      hasDocument: false,
    },
    latestReview: {
      decision: 'refused',
      comment: 'Numéro illisible, merci de le saisir à nouveau.',
      createdAt: '2026-11-11T10:00:00.000Z',
    },
  } satisfies Me,
  admin: {
    id: 'fixture-admin',
    name: 'Admin Comptes',
    email: 'admin@example.com',
    role: 'admin',
    status: 'validated',
    locale: 'fr',
    permissions: ['review_accounts'],
    profile: null,
    latestReview: null,
  } satisfies Me,
  studentOnboarding: {
    role: 'student',
    universityId: fixtureUniversity.id,
    majorId: fixtureMajor.id,
    academicYear: 3,
    documentKey: 'documents/fixture-student-incomplete/7c1e2f3a-4b5c-4d6e-8f70-8192a3b4c5d6.jpg',
  } satisfies OnboardingBody,
  teacherOnboarding: {
    role: 'teacher',
    specialty: 'Cardiologie',
    credential: { type: 'professional_number', professionalNumber: 'ORD-12345' },
  } satisfies OnboardingBody,
};
