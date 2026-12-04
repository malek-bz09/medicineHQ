import {
  createOpportunitySchema,
  idParamSchema,
  opportunityListQuerySchema,
  updateOpportunitySchema,
} from '@mhq/contracts';
import { Hono } from 'hono';
import { validate } from '../../lib/validate';
import { requireUser } from '../../middleware/access';
import { requireAuth } from '../../middleware/require-auth';
import { requireOnboarded } from '../../middleware/require-onboarded';
import { requireRole } from '../../middleware/require-role';
import { requireValidated } from '../../middleware/require-validated';
import type { AppEnv } from '../../types';
import {
  deleteOwnOpportunity,
  listLabels,
  listMine,
  listPublished,
  submitOpportunity,
  updateOwnOpportunity,
} from './service';

/**
 * Opportunity routes (spec §6 Opportunities), mounted at /api.
 * Validation only; all logic and database access live in service.ts.
 * Moderation routes live under /api/admin (#39).
 */
export const opportunitiesRoutes = new Hono<AppEnv>()
  .get('/opportunity-labels', async (c) => c.json(await listLabels()))
  // The board is for onboarded users (spec v3, D-24); labels stay public.
  .get(
    '/opportunities',
    requireOnboarded,
    validate('query', opportunityListQuerySchema),
    async (c) => c.json(await listPublished(c.req.valid('query'))),
  )
  .get('/me/opportunities', requireAuth, async (c) =>
    c.json(await listMine(requireUser(c.get('user')).id)),
  )
  .post(
    '/opportunities',
    // Role first, so an admin gets FORBIDDEN whatever their status (spec §4).
    requireRole('student', 'teacher'),
    requireValidated,
    validate('json', createOpportunitySchema),
    async (c) =>
      c.json(await submitOpportunity(requireUser(c.get('user')).id, c.req.valid('json')), 201),
  )
  .patch(
    '/opportunities/:id',
    requireAuth,
    validate('param', idParamSchema),
    validate('json', updateOpportunitySchema),
    async (c) =>
      c.json(
        await updateOwnOpportunity(
          requireUser(c.get('user')).id,
          c.req.valid('param').id,
          c.req.valid('json'),
        ),
      ),
  )
  .delete('/opportunities/:id', requireAuth, validate('param', idParamSchema), async (c) => {
    await deleteOwnOpportunity(requireUser(c.get('user')).id, c.req.valid('param').id);
    return c.body(null, 204);
  });
