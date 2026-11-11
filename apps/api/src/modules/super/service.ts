import type {
  AdminMember,
  CreateAdminBody,
  Locale,
  Permission,
  UpdateAdminPermissionsBody,
} from '@mhq/contracts';
import { randomBytes } from 'node:crypto';
import { and, desc, eq, inArray } from 'drizzle-orm';
import { db } from '../../db/client';
import { accountReviews, adminPermissions, session, user } from '../../db/schema';
import { AppError, errors } from '../../errors';
import { createPasswordSetupUrl, createUserSilently } from '../../lib/auth';
import { maskEmail, notify } from '../../services/mail';

/**
 * Super admin: the admin team and their permissions (spec §4 Admin permissions,
 * §6 Super admin). Targets are always users with role `admin`: the super admin,
 * students and teachers are invisible here (404).
 */

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** New admins get French emails until they change their locale. */
const INVITE_LOCALE: Locale = 'fr';

function emailTaken(): AppError {
  return errors.invalidState('Email already used');
}

function adminNotFound(): AppError {
  return errors.notFound('Admin not found');
}

const adminColumns = {
  id: user.id,
  name: user.name,
  email: user.email,
  status: user.status,
  createdAt: user.createdAt,
};

type AdminRow = {
  id: string;
  name: string;
  email: string;
  status: AdminMember['status'];
  createdAt: Date;
};

async function permissionsByUser(
  tx: Transaction | typeof db,
  userIds: string[],
): Promise<Map<string, Permission[]>> {
  const byUser = new Map<string, Permission[]>();
  if (userIds.length === 0) return byUser;
  const rows = await tx
    .select({ userId: adminPermissions.userId, permission: adminPermissions.permission })
    .from(adminPermissions)
    .where(inArray(adminPermissions.userId, userIds))
    .orderBy(adminPermissions.permission);
  for (const row of rows) {
    byUser.set(row.userId, [...(byUser.get(row.userId) ?? []), row.permission]);
  }
  return byUser;
}

function toMember(row: AdminRow, permissions: Permission[]): AdminMember {
  return { ...row, permissions, createdAt: row.createdAt.toISOString() };
}

async function loadAdmin(tx: Transaction | typeof db, adminId: string): Promise<AdminMember> {
  const [row] = await tx
    .select(adminColumns)
    .from(user)
    .where(and(eq(user.id, adminId), eq(user.role, 'admin')));
  if (!row) throw adminNotFound();
  const permissions = await permissionsByUser(tx, [adminId]);
  return toMember(row, permissions.get(adminId) ?? []);
}

/** GET /super/admins: every user with role `admin`, newest first. */
export async function listAdmins(): Promise<AdminMember[]> {
  const rows = await db
    .select(adminColumns)
    .from(user)
    .where(eq(user.role, 'admin'))
    .orderBy(desc(user.createdAt), desc(user.id));
  const permissions = await permissionsByUser(
    db,
    rows.map((row) => row.id),
  );
  return rows.map((row) => toMember(row, permissions.get(row.id) ?? []));
}

async function isEmailUsed(email: string): Promise<boolean> {
  const [row] = await db.select({ id: user.id }).from(user).where(eq(user.email, email));
  return row !== undefined;
}

/**
 * POST /super/admins. Creates the user through Better Auth's server API with a long random
 * password nobody knows (never returned or logged), then in one transaction makes it an
 * `admin`, `validated`, email verified, with the granted permissions. After the commit, the
 * admin gets the `admin_invite` email with a password-setup link (a standard Better Auth
 * reset link, see `createPasswordSetupUrl`), not the generic reset email.
 */
export async function createAdmin(
  superAdminId: string,
  body: CreateAdminBody,
): Promise<AdminMember> {
  const { email, name, permissions } = body;
  if (await isEmailUsed(email)) throw emailTaken();

  let userId: string;
  try {
    userId = await createUserSilently({
      email,
      name,
      password: randomBytes(32).toString('base64url'),
    });
  } catch (error) {
    // A concurrent sign-up with the same email can win the unique index.
    if (await isEmailUsed(email)) throw emailTaken();
    throw error;
  }

  let admin: AdminMember;
  try {
    admin = await db.transaction(async (tx) => {
      // Guarded on the fresh sign-up state: if the email was taken in the meantime,
      // Better Auth returned a synthetic id and nothing matches.
      const updated = await tx
        .update(user)
        .set({ role: 'admin', status: 'validated', emailVerified: true })
        .where(
          and(
            eq(user.id, userId),
            eq(user.email, email),
            eq(user.role, 'student'),
            eq(user.status, 'incomplete'),
          ),
        )
        .returning({ id: user.id });
      if (updated.length === 0) throw emailTaken();

      if (permissions.length > 0) {
        await tx
          .insert(adminPermissions)
          .values(
            permissions.map((permission) => ({ userId, permission, grantedBy: superAdminId })),
          );
      }
      return loadAdmin(tx, userId);
    });
  } catch (error) {
    // Do not leave a half-created account (unknown password, never verified) holding the email.
    await db
      .delete(user)
      .where(and(eq(user.id, userId), eq(user.role, 'student'), eq(user.status, 'incomplete')));
    throw error;
  }

  await sendInvite(admin.email, admin.name, admin.permissions);
  return admin;
}

/** Never throws: the admin exists either way and can use "forgot password" if the invite is lost. */
async function sendInvite(email: string, name: string, permissions: Permission[]): Promise<void> {
  let url: string;
  try {
    url = await createPasswordSetupUrl(email, `/${INVITE_LOCALE}/reset-password`);
  } catch (error) {
    const reason = error instanceof Error ? error.name : 'unknown error';
    console.error(`[super] invite link failed for ${maskEmail(email)}: ${reason}`);
    return;
  }
  await notify('admin_invite', { email, name, locale: INVITE_LOCALE }, { url, permissions });
}

/**
 * PUT /super/admins/:id/permissions: replaces the whole set, recording the super admin as
 * `granted_by`. The session middleware re-reads permissions, so it applies on the next request.
 */
export async function replaceAdminPermissions(
  superAdminId: string,
  adminId: string,
  body: UpdateAdminPermissionsBody,
): Promise<AdminMember> {
  return db.transaction(async (tx) => {
    // Lock the admin row so two concurrent replacements cannot interleave.
    const [target] = await tx
      .select({ id: user.id })
      .from(user)
      .where(and(eq(user.id, adminId), eq(user.role, 'admin')))
      .for('update');
    if (!target) throw adminNotFound();

    await tx.delete(adminPermissions).where(eq(adminPermissions.userId, adminId));
    if (body.permissions.length > 0) {
      await tx.insert(adminPermissions).values(
        body.permissions.map((permission) => ({
          userId: adminId,
          permission,
          grantedBy: superAdminId,
        })),
      );
    }
    return loadAdmin(tx, adminId);
  });
}

/**
 * POST /super/admins/:id/deactivate: `validated → suspended`, deletes every session of the
 * admin and records the decision, in one transaction. Already suspended → 409 INVALID_STATE.
 */
export async function deactivateAdmin(superAdminId: string, adminId: string): Promise<AdminMember> {
  return db.transaction(async (tx) => {
    const updated = await tx
      .update(user)
      .set({ status: 'suspended' })
      .where(and(eq(user.id, adminId), eq(user.role, 'admin'), eq(user.status, 'validated')))
      .returning({ id: user.id });
    if (updated.length === 0) {
      await loadAdmin(tx, adminId); // 404 when the target is not an admin
      throw errors.invalidState('Admin is not active');
    }

    await tx.delete(session).where(eq(session.userId, adminId));
    await tx
      .insert(accountReviews)
      .values({ userId: adminId, decision: 'suspended', reviewedBy: superAdminId });
    return loadAdmin(tx, adminId);
  });
}
