import { importPlaylistBodySchema } from '@mhq/contracts';
import { Hono } from 'hono';
import { validate } from '../../lib/validate';
import { requirePermission } from '../../middleware/require-permission';
import type { AppEnv } from '../../types';
import { importPlaylist } from './import';

/**
 * Admin routes (spec §6 Admin), mounted at /api/admin.
 * Validation only; all logic and database access live in the service files.
 */
export const adminRoutes = new Hono<AppEnv>().post(
  '/courses/import-playlist',
  requirePermission('review_courses'),
  validate('json', importPlaylistBodySchema),
  async (c) => c.json(await importPlaylist(c.req.valid('json')), 201),
);
