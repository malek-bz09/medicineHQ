import {
  OPPORTUNITY_DAILY_LIMIT,
  type AdminOpportunity,
  type AdminOpportunityList,
  type AdminOpportunityListQuery,
  type CreateOpportunityInput,
  type MyOpportunity,
  type Opportunity,
  type OpportunityLabel,
  type OpportunityList,
  type OpportunityListQuery,
  type OpportunityStatus,
  type UpdateOpportunityInput,
} from '@mhq/contracts';
import { and, asc, count, desc, eq, gt, sql, type SQL } from 'drizzle-orm';
import { db } from '../../db/client';
import { opportunities, opportunityLabels, user } from '../../db/schema';
import { env } from '../../env';
import { AppError, errors } from '../../errors';
import { notify } from '../../services/mail';

/**
 * Opportunities (spec §6 Opportunities, §7 Opportunity lifecycle): browse,
 * submit and manage one's own posts. Moderation (publish / refuse / remove)
 * lives with the admin queue (#39); each status transition is one exported
 * function running in its own transaction.
 *
 * Responses are built by explicit column selection: the public list never
 * carries the review comment, the reviewer or the author's email.
 */

type Executor = Pick<typeof db, 'select'>;
type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

const DAY_MS = 24 * 60 * 60 * 1000;
/** First key of the advisory lock that serialises one user's submissions. */
const SUBMIT_LOCK_NAMESPACE = 3701;

const labelColumns = {
  labelId: opportunityLabels.id,
  labelSlug: opportunityLabels.slug,
  labelNameFr: opportunityLabels.nameFr,
  labelNameAr: opportunityLabels.nameAr,
};

function toLabel(row: {
  labelId: string;
  labelSlug: string;
  labelNameFr: string;
  labelNameAr: string;
}): OpportunityLabel {
  return { id: row.labelId, slug: row.labelSlug, nameFr: row.labelNameFr, nameAr: row.labelNameAr };
}

// ---------------------------------------------------------------------------
// Reads
// ---------------------------------------------------------------------------

export async function listLabels(): Promise<OpportunityLabel[]> {
  return db
    .select({
      id: opportunityLabels.id,
      slug: opportunityLabels.slug,
      nameFr: opportunityLabels.nameFr,
      nameAr: opportunityLabels.nameAr,
    })
    .from(opportunityLabels)
    .orderBy(asc(opportunityLabels.nameFr));
}

/** Public list: published posts only, newest `published_at` first. */
export async function listPublished(query: OpportunityListQuery): Promise<OpportunityList> {
  const where = and(
    eq(opportunities.status, 'published'),
    query.labelId ? eq(opportunities.labelId, query.labelId) : undefined,
  );

  const [rows, total] = await Promise.all([
    db
      .select({
        id: opportunities.id,
        title: opportunities.title,
        description: opportunities.description,
        publishedAt: opportunities.publishedAt,
        createdAt: opportunities.createdAt,
        authorId: user.id,
        authorName: user.name,
        ...labelColumns,
      })
      .from(opportunities)
      .innerJoin(opportunityLabels, eq(opportunityLabels.id, opportunities.labelId))
      .innerJoin(user, eq(user.id, opportunities.authorId))
      .where(where)
      .orderBy(
        sql`${opportunities.publishedAt} desc nulls last`,
        desc(opportunities.createdAt),
        asc(opportunities.id),
      )
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize),
    db.$count(opportunities, where),
  ]);

  const items: Opportunity[] = rows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    label: toLabel(row),
    author: { id: row.authorId, name: row.authorName },
    // Publishing always sets published_at; created_at only guards bad rows.
    publishedAt: (row.publishedAt ?? row.createdAt).toISOString(),
  }));
  return { items, total, page: query.page, pageSize: query.pageSize };
}

function selectMine(executor: Executor) {
  return executor
    .select({
      id: opportunities.id,
      title: opportunities.title,
      description: opportunities.description,
      status: opportunities.status,
      reviewComment: opportunities.reviewComment,
      publishedAt: opportunities.publishedAt,
      createdAt: opportunities.createdAt,
      updatedAt: opportunities.updatedAt,
      ...labelColumns,
    })
    .from(opportunities)
    .innerJoin(opportunityLabels, eq(opportunityLabels.id, opportunities.labelId));
}

type MineRow = Awaited<ReturnType<typeof selectMine>>[number];

function toMine(row: MineRow): MyOpportunity {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    label: toLabel(row),
    status: row.status,
    reviewComment: row.reviewComment,
    publishedAt: row.publishedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/** The author's own posts in every status, newest first. */
export async function listMine(authorId: string): Promise<MyOpportunity[]> {
  const rows = await selectMine(db)
    .where(eq(opportunities.authorId, authorId))
    .orderBy(desc(opportunities.createdAt), asc(opportunities.id));
  return rows.map(toMine);
}

async function getMine(executor: Executor, authorId: string, id: string): Promise<MyOpportunity> {
  const [row] = await selectMine(executor)
    .where(and(eq(opportunities.id, id), eq(opportunities.authorId, authorId)))
    .limit(1);
  if (!row) throw errors.notFound('Opportunity not found');
  return toMine(row);
}

// ---------------------------------------------------------------------------
// Guards
// ---------------------------------------------------------------------------

async function assertLabelExists(executor: Executor, labelId: string): Promise<void> {
  const [label] = await executor
    .select({ id: opportunityLabels.id })
    .from(opportunityLabels)
    .where(eq(opportunityLabels.id, labelId))
    .limit(1);
  if (!label) {
    throw new AppError('VALIDATION', 400, 'Unknown label', {
      formErrors: [],
      fieldErrors: { labelId: ['Unknown label'] },
    });
  }
}

/**
 * Locks the post for the rest of the transaction. A post that does not exist
 * or belongs to someone else is reported as missing (never reveal existence).
 */
async function lockOwnPost(tx: Transaction, authorId: string, id: string) {
  const [post] = await tx
    .select({ id: opportunities.id, status: opportunities.status })
    .from(opportunities)
    .where(and(eq(opportunities.id, id), eq(opportunities.authorId, authorId)))
    .for('update')
    .limit(1);
  if (!post) throw errors.notFound('Opportunity not found');
  return post;
}

// ---------------------------------------------------------------------------
// Transitions (one function each, inside a transaction)
// ---------------------------------------------------------------------------

/**
 * Submit: creates a `pending` post. At most OPPORTUNITY_DAILY_LIMIT posts per
 * user in any rolling 24 h window. The limit counts the user's existing rows
 * created in that window: a deleted post no longer counts (its row is gone).
 * A per-user advisory lock makes concurrent submissions count correctly.
 */
export async function submitOpportunity(
  authorId: string,
  input: CreateOpportunityInput,
  now: Date = new Date(),
): Promise<MyOpportunity> {
  return db.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(${SUBMIT_LOCK_NAMESPACE}, hashtext(${authorId}))`,
    );

    const [recent] = await tx
      .select({ n: count() })
      .from(opportunities)
      .where(
        and(
          eq(opportunities.authorId, authorId),
          gt(opportunities.createdAt, new Date(now.getTime() - DAY_MS)),
        ),
      );
    if ((recent?.n ?? 0) >= OPPORTUNITY_DAILY_LIMIT) {
      throw new AppError(
        'RATE_LIMITED',
        429,
        `At most ${OPPORTUNITY_DAILY_LIMIT} opportunities per 24 hours`,
      );
    }

    await assertLabelExists(tx, input.labelId);

    const [created] = await tx
      .insert(opportunities)
      .values({
        authorId,
        title: input.title,
        description: input.description,
        labelId: input.labelId,
        status: 'pending',
      })
      .returning({ id: opportunities.id });
    return getMine(tx, authorId, created!.id);
  });
}

/**
 * Author edit: allowed while `pending` or `refused` (else 409 INVALID_STATE).
 * Saving a `refused` post resubmits it: back to `pending`, comment cleared.
 */
export async function updateOwnOpportunity(
  authorId: string,
  id: string,
  input: UpdateOpportunityInput,
): Promise<MyOpportunity> {
  return db.transaction(async (tx) => {
    const post = await lockOwnPost(tx, authorId, id);
    if (post.status !== 'pending' && post.status !== 'refused') {
      throw errors.invalidState(`A ${post.status} opportunity cannot be edited`);
    }
    if (input.labelId !== undefined) await assertLabelExists(tx, input.labelId);

    await tx
      .update(opportunities)
      .set({
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.labelId !== undefined ? { labelId: input.labelId } : {}),
        ...(post.status === 'refused' ? { status: 'pending' as const, reviewComment: null } : {}),
      })
      .where(eq(opportunities.id, post.id));
    return getMine(tx, authorId, post.id);
  });
}

/** Author delete, in any status. */
export async function deleteOwnOpportunity(authorId: string, id: string): Promise<void> {
  await db.transaction(async (tx) => {
    const post = await lockOwnPost(tx, authorId, id);
    await tx.delete(opportunities).where(eq(opportunities.id, post.id));
  });
}

// ---------------------------------------------------------------------------
// Moderation (#39, spec §6 Admin, §7 Opportunity lifecycle, Review queues)
// ---------------------------------------------------------------------------

function selectForModeration(executor: Executor) {
  return executor
    .select({
      id: opportunities.id,
      title: opportunities.title,
      description: opportunities.description,
      status: opportunities.status,
      reviewComment: opportunities.reviewComment,
      publishedAt: opportunities.publishedAt,
      createdAt: opportunities.createdAt,
      authorId: user.id,
      authorName: user.name,
      authorEmail: user.email,
      authorRole: user.role,
      authorLocale: user.locale,
      ...labelColumns,
    })
    .from(opportunities)
    .innerJoin(opportunityLabels, eq(opportunityLabels.id, opportunities.labelId))
    .innerJoin(user, eq(user.id, opportunities.authorId));
}

type ModerationRow = Awaited<ReturnType<typeof selectForModeration>>[number];

function toAdmin(row: ModerationRow): AdminOpportunity {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    label: toLabel(row),
    author: {
      id: row.authorId,
      name: row.authorName,
      email: row.authorEmail,
      role: row.authorRole,
    },
    status: row.status,
    reviewComment: row.reviewComment,
    createdAt: row.createdAt.toISOString(),
    publishedAt: row.publishedAt?.toISOString() ?? null,
  };
}

async function getModerationRow(executor: Executor, id: string): Promise<ModerationRow> {
  const [row] = await selectForModeration(executor).where(eq(opportunities.id, id)).limit(1);
  if (!row) throw errors.notFound('Opportunity not found');
  return row;
}

/** The moderation queue filter: one status. Reused by stats (`pending`). */
export function moderationQueueWhere(status: OpportunityStatus): SQL {
  return eq(opportunities.status, status);
}

/** Moderation queue: one status (default `pending`), oldest `created_at` first. */
export async function listForModeration(
  query: AdminOpportunityListQuery,
): Promise<AdminOpportunityList> {
  const where = moderationQueueWhere(query.status);
  const [rows, total] = await Promise.all([
    selectForModeration(db)
      .where(where)
      .orderBy(asc(opportunities.createdAt), asc(opportunities.id))
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize),
    db.$count(opportunities, where),
  ]);
  return { items: rows.map(toAdmin), total, page: query.page, pageSize: query.pageSize };
}

/** One post in any status, as a moderator sees it (404 if missing). */
export async function getForModeration(id: string): Promise<AdminOpportunity> {
  return toAdmin(await getModerationRow(db, id));
}

type Status = AdminOpportunity['status'];

/**
 * Runs one moderation transition in a transaction: locks the row (404 when
 * missing), then a guarded update `where status = from` (409 INVALID_STATE
 * when the post is not in that state, C-23). Returns the updated row.
 */
async function transition(
  id: string,
  from: Status,
  changes: Partial<typeof opportunities.$inferInsert> & { status: Status; reviewedBy: string },
): Promise<ModerationRow> {
  return db.transaction(async (tx) => {
    const [locked] = await tx
      .select({ id: opportunities.id })
      .from(opportunities)
      .where(eq(opportunities.id, id))
      .for('update')
      .limit(1);
    if (!locked) throw errors.notFound('Opportunity not found');

    const [updated] = await tx
      .update(opportunities)
      .set(changes)
      .where(and(eq(opportunities.id, id), eq(opportunities.status, from)))
      .returning({ id: opportunities.id });
    if (!updated)
      throw errors.invalidState(`Only a ${from} opportunity can become ${changes.status}`);

    return getModerationRow(tx, id);
  });
}

function author(row: ModerationRow) {
  return { email: row.authorEmail, name: row.authorName, locale: row.authorLocale };
}

/** pending → published: sets `published_at`, records the reviewer, clears the comment; emails the author. */
export async function publishOpportunity(
  reviewerId: string,
  id: string,
  now: Date = new Date(),
): Promise<AdminOpportunity> {
  const row = await transition(id, 'pending', {
    status: 'published',
    publishedAt: now,
    reviewedBy: reviewerId,
    reviewComment: null,
  });
  await notify('opportunity_published', author(row), {
    title: row.title,
    url: `${env.WEB_URL}/${row.authorLocale}/opportunities`,
  });
  return toAdmin(row);
}

/** pending → refused with a comment the author sees; records the reviewer; emails the author. */
export async function refuseOpportunity(
  reviewerId: string,
  id: string,
  comment: string,
): Promise<AdminOpportunity> {
  const row = await transition(id, 'pending', {
    status: 'refused',
    reviewComment: comment,
    reviewedBy: reviewerId,
  });
  await notify('opportunity_refused', author(row), { title: row.title, comment });
  return toAdmin(row);
}

/** published → removed; the reason is stored as the review comment; records the reviewer; no email. */
export async function removeOpportunity(
  reviewerId: string,
  id: string,
  reason: string,
): Promise<AdminOpportunity> {
  const row = await transition(id, 'published', {
    status: 'removed',
    reviewComment: reason,
    reviewedBy: reviewerId,
  });
  return toAdmin(row);
}
