import { importPlaylistBodySchema } from '@mhq/contracts';
import { Hono } from 'hono';
import { validate } from '../../lib/validate';
import { requirePermission } from '../../middleware/require-permission';
import type { AppEnv } from '../../types';
import { accountReviewRoutes } from './accounts-routes';
import { courseReviewRoutes } from './courses-routes';
import { grantRoutes } from './grants-routes';
import { importPlaylist } from './import';
import { opportunityModerationRoutes } from './opportunities-routes';

/**
 * Admin routes (spec §6 Admin), mounted at /api/admin.
 * Each review queue owns its own sub-router file, so queues can be built in
 * parallel without touching this file. Validation only; logic in service files.
 */
export const adminRoutes = new Hono<AppEnv>()
  .post(
    '/courses/import-playlist',
    requirePermission('review_courses'),
    validate('json', importPlaylistBodySchema),
    async (c) => c.json(await importPlaylist(c.req.valid('json')), 201),
  )
  .route('/', accountReviewRoutes)
  .route('/', courseReviewRoutes)
  .route('/', opportunityModerationRoutes)
  .route('/', grantRoutes);
