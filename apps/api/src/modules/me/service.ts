import {
  permissionSchema,
  type Me,
  type MeDocumentBody,
  type MeLatestReview,
  type MeProfile,
  type MeStatusResponse,
  type OnboardingBody,
  type Permission,
  type UpdateMeBody,
} from '@mhq/contracts';
import { and, desc, eq } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { db } from '../../db/client';
import {
  accountReviews,
  adminPermissions,
  majors,
  studentProfiles,
  teacherProfiles,
  universities,
  user,
} from '../../db/schema';
import { AppError, errors } from '../../errors';
import { isAdminRole } from '../../middleware/access';
import type { SessionUser } from '../../types';
import { assertUploadedObject } from '../uploads/service';

/**
 * The signed-in user's own account (spec §4 sign-up flow, §6 "Auth, onboarding
 * and profile"). Status changes (`incomplete → pending`, `refused → pending`)
 * each happen in one transaction guarded by the expected current status, so
 * concurrent or repeated submissions cannot both succeed.
 */

function validationError(message: string): AppError {
  return new AppError('VALIDATION', 400, message);
}

/** Students and teachers only: admins have no profile to onboard or document. */
function assertProfileRole(viewer: SessionUser): 'student' | 'teacher' {
  if (isAdminRole(viewer.role)) throw errors.forbidden();
  return viewer.role as 'student' | 'teacher';
}

const WRONG_STATE_MESSAGE = {
  incomplete: 'Onboarding already submitted',
  refused: 'Only a refused account can resubmit',
} as const;

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Moves the user from `from` to `pending`, or answers 409 INVALID_STATE. */
async function moveToPending(
  tx: Transaction,
  userId: string,
  from: 'incomplete' | 'refused',
): Promise<void> {
  const updated = await tx
    .update(user)
    .set({ status: 'pending' })
    .where(and(eq(user.id, userId), eq(user.status, from)))
    .returning({ id: user.id });
  if (updated.length === 0) {
    throw errors.invalidState(WRONG_STATE_MESSAGE[from]);
  }
}

/**
 * Fails fast with 409 INVALID_STATE before any storage call; the guarded
 * update in `moveToPending` still decides under concurrency.
 */
function assertStatus(viewer: SessionUser, expected: 'incomplete' | 'refused'): void {
  if (viewer.status === expected) return;
  throw errors.invalidState(WRONG_STATE_MESSAGE[expected]);
}

/**
 * POST /me/onboarding: checks the uploaded document (student enrollment card
 * or teacher diploma, purpose `document`, 422 INVALID_UPLOAD), then writes the
 * profile and sets status `pending` in one transaction.
 */
export async function submitOnboarding(
  viewer: SessionUser,
  body: OnboardingBody,
): Promise<MeStatusResponse> {
  const role = assertProfileRole(viewer);
  if (body.role !== role) throw validationError(`Onboarding role must be ${role}`);
  assertStatus(viewer, 'incomplete');

  if (body.role === 'student') {
    await assertUploadedObject(body.documentKey, 'document', viewer);
  } else if (body.credential.type === 'diploma') {
    await assertUploadedObject(body.credential.diplomaKey, 'document', viewer);
  }

  await db.transaction(async (tx) => {
    await moveToPending(tx, viewer.id, 'incomplete');

    if (body.role === 'student') {
      const [university] = await tx
        .select({ id: universities.id })
        .from(universities)
        .where(eq(universities.id, body.universityId));
      if (!university) throw validationError('Unknown universityId');
      const [major] = await tx
        .select({ id: majors.id })
        .from(majors)
        .where(eq(majors.id, body.majorId));
      if (!major) throw validationError('Unknown majorId');

      const profile = {
        universityId: body.universityId,
        majorId: body.majorId,
        academicYear: body.academicYear,
        enrollmentCardKey: body.documentKey,
      };
      await tx
        .insert(studentProfiles)
        .values({ userId: viewer.id, ...profile })
        .onConflictDoUpdate({ target: studentProfiles.userId, set: profile });
      return;
    }

    const { credential } = body;
    const profile = {
      specialty: body.specialty,
      bio: body.bio || null,
      credentialType: credential.type,
      diplomaKey: credential.type === 'diploma' ? credential.diplomaKey : null,
      professionalNumber:
        credential.type === 'professional_number' ? credential.professionalNumber : null,
    };
    await tx
      .insert(teacherProfiles)
      .values({ userId: viewer.id, ...profile })
      .onConflictDoUpdate({ target: teacherProfiles.userId, set: profile });
  });

  return { status: 'pending' };
}

/**
 * POST /me/document: a refused user sends a new document (student) or a new
 * diploma / professional number (teacher) and goes back to `pending`. Only
 * admins write `account_reviews` (#21), so nothing is recorded there.
 */
export async function resubmitDocument(
  viewer: SessionUser,
  body: MeDocumentBody,
): Promise<MeStatusResponse> {
  const role = assertProfileRole(viewer);
  if (role === 'student' && !('documentKey' in body)) {
    throw validationError('Students send documentKey');
  }
  if (role === 'teacher' && 'documentKey' in body) {
    throw validationError('Teachers send diplomaKey or professionalNumber');
  }
  assertStatus(viewer, 'refused');

  if ('documentKey' in body) {
    await assertUploadedObject(body.documentKey, 'document', viewer);
  } else if ('diplomaKey' in body) {
    await assertUploadedObject(body.diplomaKey, 'document', viewer);
  }

  await db.transaction(async (tx) => {
    await moveToPending(tx, viewer.id, 'refused');

    let updated: { userId: string }[];
    if ('documentKey' in body) {
      updated = await tx
        .update(studentProfiles)
        .set({ enrollmentCardKey: body.documentKey })
        .where(eq(studentProfiles.userId, viewer.id))
        .returning({ userId: studentProfiles.userId });
    } else {
      const credential =
        'diplomaKey' in body
          ? {
              credentialType: 'diploma' as const,
              diplomaKey: body.diplomaKey,
              professionalNumber: null,
            }
          : {
              credentialType: 'professional_number' as const,
              diplomaKey: null,
              professionalNumber: body.professionalNumber,
            };
      updated = await tx
        .update(teacherProfiles)
        .set(credential)
        .where(eq(teacherProfiles.userId, viewer.id))
        .returning({ userId: teacherProfiles.userId });
    }
    if (updated.length === 0) throw errors.invalidState('No profile to update');
  });

  return { status: 'pending' };
}

/** PATCH /me: name and locale only (the schema rejects every other key). */
export async function updateMe(viewer: SessionUser, body: UpdateMeBody): Promise<Me> {
  await db
    .update(user)
    .set({
      ...(body.name === undefined ? {} : { name: body.name }),
      ...(body.locale === undefined ? {} : { locale: body.locale }),
    })
    .where(eq(user.id, viewer.id));
  return getMe(viewer);
}

const university = alias(universities, 'me_university');
const major = alias(majors, 'me_major');

/** Profile as returned by `GET /me` (also used by the admin account review, #21). */
export async function loadProfile(
  userId: string,
  role: SessionUser['role'],
): Promise<MeProfile | null> {
  if (role === 'student') {
    const [row] = await db
      .select({
        academicYear: studentProfiles.academicYear,
        enrollmentCardKey: studentProfiles.enrollmentCardKey,
        universityId: university.id,
        universitySlug: university.slug,
        universityNameFr: university.nameFr,
        universityNameAr: university.nameAr,
        majorId: major.id,
        majorSlug: major.slug,
        majorNameFr: major.nameFr,
        majorNameAr: major.nameAr,
      })
      .from(studentProfiles)
      .innerJoin(university, eq(university.id, studentProfiles.universityId))
      .innerJoin(major, eq(major.id, studentProfiles.majorId))
      .where(eq(studentProfiles.userId, userId));
    if (!row) return null;
    return {
      kind: 'student',
      university: {
        id: row.universityId,
        slug: row.universitySlug,
        nameFr: row.universityNameFr,
        nameAr: row.universityNameAr,
      },
      major: {
        id: row.majorId,
        slug: row.majorSlug,
        nameFr: row.majorNameFr,
        nameAr: row.majorNameAr,
      },
      academicYear: row.academicYear,
      hasDocument: row.enrollmentCardKey !== null,
    };
  }

  if (role === 'teacher') {
    const [row] = await db
      .select({
        specialty: teacherProfiles.specialty,
        bio: teacherProfiles.bio,
        credentialType: teacherProfiles.credentialType,
        professionalNumber: teacherProfiles.professionalNumber,
        diplomaKey: teacherProfiles.diplomaKey,
      })
      .from(teacherProfiles)
      .where(eq(teacherProfiles.userId, userId));
    if (!row) return null;
    return {
      kind: 'teacher',
      specialty: row.specialty,
      bio: row.bio,
      credentialType: row.credentialType,
      professionalNumber: row.professionalNumber,
      hasDocument: row.diplomaKey !== null,
    };
  }

  return null;
}

async function loadPermissions(userId: string, role: SessionUser['role']): Promise<Permission[]> {
  // The super admin passes every permission check (spec §4).
  if (role === 'super_admin') return [...permissionSchema.options];
  if (role !== 'admin') return [];
  const rows = await db
    .select({ permission: adminPermissions.permission })
    .from(adminPermissions)
    .where(eq(adminPermissions.userId, userId));
  return rows.map((row) => row.permission);
}

async function loadLatestReview(userId: string): Promise<MeLatestReview | null> {
  const [row] = await db
    .select({
      decision: accountReviews.decision,
      comment: accountReviews.comment,
      createdAt: accountReviews.createdAt,
    })
    .from(accountReviews)
    .where(eq(accountReviews.userId, userId))
    .orderBy(desc(accountReviews.createdAt), desc(accountReviews.id))
    .limit(1);
  return row ? { ...row, createdAt: row.createdAt.toISOString() } : null;
}

/** GET /me: allowed for every status, including `incomplete`. */
export async function getMe(viewer: SessionUser): Promise<Me> {
  const [account] = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      locale: user.locale,
    })
    .from(user)
    .where(eq(user.id, viewer.id));
  if (!account) throw errors.unauthenticated();

  const [permissions, profile, latestReview] = await Promise.all([
    loadPermissions(account.id, account.role),
    loadProfile(account.id, account.role),
    loadLatestReview(account.id),
  ]);
  return { ...account, permissions, profile, latestReview };
}
