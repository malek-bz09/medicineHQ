import { meDocumentBodySchema, onboardingBodySchema, updateMeBodySchema } from '@mhq/contracts';
import { Hono } from 'hono';
import { validate } from '../../lib/validate';
import { requireUser } from '../../middleware/access';
import { requireAuth } from '../../middleware/require-auth';
import type { AppEnv } from '../../types';
import { getMe, resubmitDocument, submitOnboarding, updateMe } from './service';

/**
 * The signed-in user's own account (spec §6), mounted at /api/me. Every route
 * is open to every status (incomplete included); the service enforces which
 * status each action needs. Validation only here; logic lives in service.ts.
 */
export const meRoutes = new Hono<AppEnv>()
  .get('/', requireAuth, async (c) => c.json(await getMe(requireUser(c.get('user')))))
  .patch('/', requireAuth, validate('json', updateMeBodySchema), async (c) =>
    c.json(await updateMe(requireUser(c.get('user')), c.req.valid('json'))),
  )
  .post('/onboarding', requireAuth, validate('json', onboardingBodySchema), async (c) =>
    c.json(await submitOnboarding(requireUser(c.get('user')), c.req.valid('json'))),
  )
  .post('/document', requireAuth, validate('json', meDocumentBodySchema), async (c) =>
    c.json(await resubmitDocument(requireUser(c.get('user')), c.req.valid('json'))),
  );
