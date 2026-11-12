import type {
  AccountDecision,
  AccountStatus,
  AdminAccountDetail,
  AdminAccountList,
  AdminAccountListQuery,
  RefuseAccountBody,
} from '@mhq/contracts';
import { and, asc, desc, eq, inArray, type SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { db } from '../../db/client';
import { accountReviews, session, studentProfiles, teacherProfiles, user } from '../../db/schema';
import { errors } from '../../errors';
import { notify, type MailRecipient } from '../../services/mail';
import { signedDownloadUrl } from '../../services/storage';
import type { SessionUser } from '../../types';
import { loadProfile } from '../me/service';

/**
 * Account review queue (spec §4 statuses, §6 Admin accounts, §7 Review queues).
 * Only students and teachers are reviewable: any other id is a 404, so admins
 * can never act on themselves or on each other here.
 *
 * Each transition is one transaction: a guarded update of `user.status`
 * (`where status in <allowed>`, else 409 INVALID_STATE), an `account_reviews`
 * row naming the admin, and for a suspension the deletion of every session.
 * Emails go out after the commit.
 *
 * Unsuspend rule: `account_reviews` has no "previous status" column, so the
 * status is rebuilt from history. If the latest `validated`/`refused` decision
 * is `validated`, the account was validated (nothing else leaves `validated`
 * except a suspension) and goes back to `validated`. Otherwise it goes back to
 * `pending` (it is re-reviewed), or to `incomplete` when it has no profile yet.
 */

const REVIEWABLE_ROLES = ['student', 'teacher'] as const;
type ReviewableRole = (typeof REVIEWABLE_ROLES)[number];

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

const reviewer = alias(user, 'account_reviewer');

function isReviewable(role: string): role is ReviewableRole {
  return (REVIEWABLE_ROLES as readonly string[]).includes(role);
}

/** `submittedAt` is meaningful only while the account waits in the queue. */
function submittedAt(status: AccountStatus, updatedAt: Date): string | null {
  return status === 'pending' ? updatedAt.toISOString() : null;
}

/** The account queue filter: reviewable roles (or one of them) in one status. Reused by stats. */
export function accountQueueWhere(status: AccountStatus, role?: ReviewableRole): SQL | undefined {
  return and(
    role ? eq(user.role, role) : inArray(user.role, [...REVIEWABLE_ROLES]),
    eq(user.status, status),
  );
}

/** GET /admin/accounts: oldest first (last change for pending accounts, then creation). */
export async function listAccounts(query: AdminAccountListQuery): Promise<AdminAccountList> {
  const where = accountQueueWhere(query.status, query.role);
  const [rows, total] = await Promise.all([
    db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      })
      .from(user)
      .where(where)
      .orderBy(asc(user.updatedAt), asc(user.createdAt), asc(user.id))
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize),
    db.$count(user, where),
  ]);

  return {
    items: rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role as ReviewableRole,
      status: row.status,
      createdAt: row.createdAt.toISOString(),
      submittedAt: submittedAt(row.status, row.updatedAt),
    })),
    total,
    page: query.page,
    pageSize: query.pageSize,
  };
}

/** The private document key (enrollment card or diploma) and professional number. */
async function loadCredentials(
  userId: string,
  role: ReviewableRole,
): Promise<{ documentKey: string | null; professionalNumber: string | null }> {
  if (role === 'student') {
    const [row] = await db
      .select({ documentKey: studentProfiles.enrollmentCardKey })
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, userId));
    return { documentKey: row?.documentKey ?? null, professionalNumber: null };
  }
  const [row] = await db
    .select({
      documentKey: teacherProfiles.diplomaKey,
      professionalNumber: teacherProfiles.professionalNumber,
    })
    .from(teacherProfiles)
    .where(eq(teacherProfiles.userId, userId));
  return {
    documentKey: row?.documentKey ?? null,
    professionalNumber: row?.professionalNumber ?? null,
  };
}

async function loadReviews(userId: string): Promise<AdminAccountDetail['reviews']> {
  const rows = await db
    .select({
      decision: accountReviews.decision,
      comment: accountReviews.comment,
      reviewerId: reviewer.id,
      reviewerName: reviewer.name,
      createdAt: accountReviews.createdAt,
    })
    .from(accountReviews)
    .innerJoin(reviewer, eq(reviewer.id, accountReviews.reviewedBy))
    .where(eq(accountReviews.userId, userId))
    .orderBy(desc(accountReviews.createdAt), desc(accountReviews.id));
  return rows.map((row) => ({
    decision: row.decision,
    comment: row.comment,
    reviewedBy: { id: row.reviewerId, name: row.reviewerName },
    createdAt: row.createdAt.toISOString(),
  }));
}

/** GET /admin/accounts/:id: profile, 5-minute signed document URL and review history. */
export async function getAccountDetail(userId: string): Promise<AdminAccountDetail> {
  const [account] = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      locale: user.locale,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    })
    .from(user)
    .where(and(eq(user.id, userId), inArray(user.role, [...REVIEWABLE_ROLES])));
  if (!account || !isReviewable(account.role)) throw errors.notFound('Account not found');
  const role = account.role;

  const [profile, credentials, reviews] = await Promise.all([
    loadProfile(account.id, role),
    loadCredentials(account.id, role),
    loadReviews(account.id),
  ]);
  // The URL is a bearer secret: returned to the reviewer, never logged.
  const documentUrl = credentials.documentKey
    ? await signedDownloadUrl(credentials.documentKey)
    : null;

  return {
    id: account.id,
    name: account.name,
    email: account.email,
    role,
    status: account.status,
    locale: account.locale,
    createdAt: account.createdAt.toISOString(),
    submittedAt: submittedAt(account.status, account.updatedAt),
    profile,
    documentUrl,
    professionalNumber: credentials.professionalNumber,
    reviews,
  };
}

/** Statuses each decision may start from. */
const ALLOWED_FROM: Record<AccountDecision, AccountStatus[]> = {
  validated: ['pending', 'refused'],
  refused: ['pending'],
  suspended: ['incomplete', 'pending', 'validated', 'refused'],
  unsuspended: ['suspended'],
};

/** The status an unsuspended account returns to (rule in the module comment). */
async function statusBeforeSuspension(
  tx: Transaction,
  userId: string,
  role: ReviewableRole,
): Promise<AccountStatus> {
  const [latest] = await tx
    .select({ decision: accountReviews.decision })
    .from(accountReviews)
    .where(
      and(
        eq(accountReviews.userId, userId),
        inArray(accountReviews.decision, ['validated', 'refused']),
      ),
    )
    .orderBy(desc(accountReviews.createdAt), desc(accountReviews.id))
    .limit(1);
  if (latest?.decision === 'validated') return 'validated';

  const profileTable = role === 'student' ? studentProfiles : teacherProfiles;
  const [profile] = await tx
    .select({ userId: profileTable.userId })
    .from(profileTable)
    .where(eq(profileTable.userId, userId));
  return profile ? 'pending' : 'incomplete';
}

/**
 * One transition in one transaction: guarded status update, sessions deleted
 * on suspension, and the `account_reviews` row. Returns the mail recipient.
 */
async function decide(
  admin: SessionUser,
  userId: string,
  decision: AccountDecision,
  comment: string | null = null,
): Promise<MailRecipient> {
  return db.transaction(async (tx) => {
    const [target] = await tx
      .select({ role: user.role })
      .from(user)
      .where(and(eq(user.id, userId), inArray(user.role, [...REVIEWABLE_ROLES])));
    if (!target || !isReviewable(target.role)) throw errors.notFound('Account not found');

    const next: AccountStatus =
      decision === 'unsuspended' ? await statusBeforeSuspension(tx, userId, target.role) : decision;

    const [updated] = await tx
      .update(user)
      .set({ status: next })
      .where(and(eq(user.id, userId), inArray(user.status, ALLOWED_FROM[decision])))
      .returning({ email: user.email, name: user.name, locale: user.locale });
    if (!updated) {
      throw errors.invalidState(`Cannot apply "${decision}" to this account in its current status`);
    }

    // Signed out everywhere: the next request with an old cookie has no session.
    if (decision === 'suspended') await tx.delete(session).where(eq(session.userId, userId));

    await tx.insert(accountReviews).values({ userId, decision, comment, reviewedBy: admin.id });
    return updated;
  });
}

/** POST /admin/accounts/:id/validate: pending or refused → validated; emails the user. */
export async function validateAccount(
  admin: SessionUser,
  userId: string,
): Promise<AdminAccountDetail> {
  const recipient = await decide(admin, userId, 'validated');
  await notify('account_validated', recipient, {});
  return getAccountDetail(userId);
}

/** POST /admin/accounts/:id/refuse: pending → refused; emails the user the comment. */
export async function refuseAccount(
  admin: SessionUser,
  userId: string,
  body: RefuseAccountBody,
): Promise<AdminAccountDetail> {
  const recipient = await decide(admin, userId, 'refused', body.comment);
  await notify('account_refused', recipient, { comment: body.comment });
  return getAccountDetail(userId);
}

/** POST /admin/accounts/:id/suspend: any status but suspended → suspended, sessions deleted. */
export async function suspendAccount(
  admin: SessionUser,
  userId: string,
): Promise<AdminAccountDetail> {
  await decide(admin, userId, 'suspended');
  return getAccountDetail(userId);
}

/** POST /admin/accounts/:id/unsuspend: suspended → the status before suspension (see above). */
export async function unsuspendAccount(
  admin: SessionUser,
  userId: string,
): Promise<AdminAccountDetail> {
  await decide(admin, userId, 'unsuspended');
  return getAccountDetail(userId);
}
