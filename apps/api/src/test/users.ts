import type { AccountStatus, Permission, Role } from '@mhq/contracts';
import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db } from '../db/client';
import {
  adminPermissions,
  majors,
  session as sessionTable,
  studentProfiles,
  universities,
  user,
} from '../db/schema';
import { auth } from '../lib/auth';

export const TEST_ORIGIN = 'http://localhost:3000';
export const TEST_PASSWORD = 'test-password-123';

type TestUserOptions = {
  role?: Role;
  status?: AccountStatus;
  permissions?: Permission[];
  /** Creates a student profile with this year (needs seeded universities/majors). */
  academicYear?: number;
};

export type TestUser = { id: string; email: string; cookie: string };

/**
 * Creates a verified user through Better Auth, sets role/status/permissions
 * directly in the database, and signs in. Returns the session cookie to send
 * as the `cookie` header. Requires a test database (`hasTestDatabase`); seed
 * reference data with `runSeed` first when passing `academicYear`.
 */
export async function createTestUser(options: TestUserOptions = {}): Promise<TestUser> {
  const email = `user-${randomUUID()}@example.com`;
  const { user: created } = await auth.api.signUpEmail({
    body: { name: 'Test user', email, password: TEST_PASSWORD },
  });

  await db
    .update(user)
    .set({
      emailVerified: true,
      role: options.role ?? 'student',
      status: options.status ?? 'validated',
    })
    .where(eq(user.id, created.id));

  if (options.permissions?.length) {
    await db.insert(adminPermissions).values(
      options.permissions.map((permission) => ({
        userId: created.id,
        permission,
        grantedBy: created.id,
      })),
    );
  }

  if (options.academicYear !== undefined) {
    const [university] = await db.select({ id: universities.id }).from(universities).limit(1);
    const [major] = await db.select({ id: majors.id }).from(majors).limit(1);
    if (!university || !major) throw new Error('createTestUser: run runSeed first');
    await db.insert(studentProfiles).values({
      userId: created.id,
      universityId: university.id,
      majorId: major.id,
      academicYear: options.academicYear,
    });
  }

  const response = await auth.api.signInEmail({
    body: { email, password: TEST_PASSWORD },
    asResponse: true,
  });
  const setCookie = response.headers.get('set-cookie');
  if (!response.ok || !setCookie)
    throw new Error(`createTestUser: sign-in failed (${response.status})`);

  return { id: created.id, email, cookie: setCookie.split(';')[0]! };
}

/** Moves every session of the user back in time (e.g. to test the 12 h admin rule). */
export async function ageSessions(userId: string, ageMs: number): Promise<void> {
  await db
    .update(sessionTable)
    .set({ createdAt: new Date(Date.now() - ageMs) })
    .where(eq(sessionTable.userId, userId));
}
