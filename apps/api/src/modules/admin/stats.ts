import type { AdminStats } from '@mhq/contracts';
import { db } from '../../db/client';
import { courses, opportunities, user } from '../../db/schema';
import { effectivePermissions } from '../../middleware/access';
import type { SessionUser } from '../../types';
import { moderationQueueWhere } from '../opportunities/service';
import { accountQueueWhere } from './accounts';
import { courseQueueWhere } from './courses';

/**
 * GET /admin/stats (spec §6 Admin): how many items wait in each queue the
 * admin can open. Each count uses the queue's own filter, so it equals the
 * `total` of that queue's default listing. Queues the admin has no permission
 * for are left out of the response (not reported as 0).
 */
export async function getAdminStats(viewer: SessionUser): Promise<AdminStats> {
  const permissions = new Set(effectivePermissions(viewer));
  const [pendingAccounts, pendingCourses, pendingOpportunities] = await Promise.all([
    permissions.has('review_accounts') ? db.$count(user, accountQueueWhere('pending')) : undefined,
    permissions.has('review_courses')
      ? db.$count(courses, courseQueueWhere('pending_review'))
      : undefined,
    permissions.has('review_opportunities')
      ? db.$count(opportunities, moderationQueueWhere('pending'))
      : undefined,
  ]);
  return {
    ...(pendingAccounts === undefined ? {} : { pendingAccounts }),
    ...(pendingCourses === undefined ? {} : { pendingCourses }),
    ...(pendingOpportunities === undefined ? {} : { pendingOpportunities }),
  };
}
