import { createUploadBodySchema } from '@mhq/contracts';
import { Hono } from 'hono';
import { validate } from '../../lib/validate';
import { requireUser } from '../../middleware/access';
import { requireAuth } from '../../middleware/require-auth';
import type { AppEnv } from '../../types';
import { createUpload } from './service';

/**
 * Upload routes (spec §8), mounted at /api/uploads. Validation only; the
 * purpose rules and course lookups live in service.ts. The response carries a
 * signed URL: never log it.
 */
export const uploadsRoutes = new Hono<AppEnv>().post(
  '/',
  requireAuth,
  validate('json', createUploadBodySchema),
  async (c) => c.json(await createUpload(requireUser(c.get('user')), c.req.valid('json'))),
);
