import type { Permission } from '@mhq/contracts';
import { eq } from 'drizzle-orm';
import type { MiddlewareHandler } from 'hono';
import { db } from '../db/client';
import { adminPermissions, studentProfiles, user } from '../db/schema';
import { AppError } from '../errors';
import { auth } from '../lib/auth';
import type { AppEnv, SessionUser } from '../types';

/**
 * Global session middleware (spec §4). Better Auth validates the cookie; role,
 * status, permissions and academic year are re-read from the database on every
 * request, so validation, suspension and permission changes apply immediately.
 * Suspended users are blocked on every route (Better Auth's /api/auth/* is
 * mounted before this middleware, so they can still sign out).
 */
export const session: MiddlewareHandler<AppEnv> = async (c, next) => {
  const result = await auth.api.getSession({ headers: c.req.raw.headers });
  const sessionUser = result
    ? await loadSessionUser(result.user.id, result.session.createdAt)
    : null;

  if (sessionUser?.status === 'suspended') {
    throw new AppError('ACCOUNT_SUSPENDED', 403, 'Account suspended');
  }

  c.set('user', sessionUser);
  await next();
};

async function loadSessionUser(
  userId: string,
  sessionCreatedAt: Date,
): Promise<SessionUser | null> {
  const [row] = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      locale: user.locale,
      academicYear: studentProfiles.academicYear,
    })
    .from(user)
    .leftJoin(studentProfiles, eq(studentProfiles.userId, user.id))
    .where(eq(user.id, userId));
  if (!row) return null;

  let permissions: Permission[] = [];
  if (row.role === 'admin') {
    const rows = await db
      .select({ permission: adminPermissions.permission })
      .from(adminPermissions)
      .where(eq(adminPermissions.userId, userId));
    permissions = rows.map((r) => r.permission);
  }

  return { ...row, permissions, sessionCreatedAt: new Date(sessionCreatedAt) };
}
