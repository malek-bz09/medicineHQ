import {
  adminAccountIdParamSchema,
  courseAccessGrantParamSchema,
  createCourseAccessGrantBodySchema,
} from '@mhq/contracts';
import { Hono } from 'hono';
import { validate } from '../../lib/validate';
import { requireUser } from '../../middleware/access';
import { requirePermission } from '../../middleware/require-permission';
import type { AppEnv } from '../../types';
import { grantCourseAccess, listGrants, revokeCourseAccess } from './grants';

/**
 * Paid course access grants (spec §6 Admin, §7 Paid courses, D-27): issue #69.
 * Mounted at /api/admin by routes.ts; needs `review_accounts`. Validation
 * only; logic in grants.ts.
 */
export const grantRoutes = new Hono<AppEnv>()
  .use('/accounts/:id/grants', requirePermission('review_accounts'))
  .use('/accounts/:id/grants/*', requirePermission('review_accounts'))
  .get('/accounts/:id/grants', validate('param', adminAccountIdParamSchema), async (c) =>
    c.json(await listGrants(c.req.valid('param').id)),
  )
  .post(
    '/accounts/:id/grants',
    validate('param', adminAccountIdParamSchema),
    validate('json', createCourseAccessGrantBodySchema),
    async (c) => {
      const { grant, created } = await grantCourseAccess(
        requireUser(c.get('user')),
        c.req.valid('param').id,
        c.req.valid('json'),
      );
      return c.json(grant, created ? 201 : 200);
    },
  )
  .delete(
    '/accounts/:id/grants/:courseId',
    validate('param', courseAccessGrantParamSchema),
    async (c) => {
      const { id, courseId } = c.req.valid('param');
      await revokeCourseAccess(id, courseId);
      return c.body(null, 204);
    },
  );
