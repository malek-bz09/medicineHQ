import {
  adminOpportunityListQuerySchema,
  idParamSchema,
  refuseOpportunitySchema,
  removeOpportunitySchema,
} from '@mhq/contracts';
import { Hono } from 'hono';
import { validate } from '../../lib/validate';
import { requireUser } from '../../middleware/access';
import { requirePermission } from '../../middleware/require-permission';
import type { AppEnv } from '../../types';
import {
  getForModeration,
  listForModeration,
  publishOpportunity,
  refuseOpportunity,
  removeOpportunity,
} from '../opportunities/service';

const canReview = requirePermission('review_opportunities');

/**
 * Opportunity moderation queue (spec §6 Admin, review_opportunities): issue #39.
 * Mounted at /api/admin by routes.ts. Validation only; logic in the service.
 */
export const opportunityModerationRoutes = new Hono<AppEnv>()
  .get('/opportunities', canReview, validate('query', adminOpportunityListQuerySchema), async (c) =>
    c.json(await listForModeration(c.req.valid('query'))),
  )
  .get('/opportunities/:id', canReview, validate('param', idParamSchema), async (c) =>
    c.json(await getForModeration(c.req.valid('param').id)),
  )
  .post('/opportunities/:id/publish', canReview, validate('param', idParamSchema), async (c) =>
    c.json(await publishOpportunity(requireUser(c.get('user')).id, c.req.valid('param').id)),
  )
  .post(
    '/opportunities/:id/refuse',
    canReview,
    validate('param', idParamSchema),
    validate('json', refuseOpportunitySchema),
    async (c) =>
      c.json(
        await refuseOpportunity(
          requireUser(c.get('user')).id,
          c.req.valid('param').id,
          c.req.valid('json').comment,
        ),
      ),
  )
  .post(
    '/opportunities/:id/remove',
    canReview,
    validate('param', idParamSchema),
    validate('json', removeOpportunitySchema),
    async (c) =>
      c.json(
        await removeOpportunity(
          requireUser(c.get('user')).id,
          c.req.valid('param').id,
          c.req.valid('json').reason,
        ),
      ),
  );
