import { idParamSchema, qcmAttemptInputSchema } from '@mhq/contracts';
import { Hono } from 'hono';
import { validate } from '../../lib/validate';
import { requireUser } from '../../middleware/access';
import { requireOnboarded } from '../../middleware/require-onboarded';
import type { AppEnv } from '../../types';
import { listAttempts, submitAttempt } from './service';

/**
 * QCM attempt routes (spec §6 Learning), mounted at /api. Validation only;
 * access, grading and database access live in service.ts.
 */
export const qcmRoutes = new Hono<AppEnv>()
  .post(
    '/lessons/:id/qcm/attempts',
    requireOnboarded,
    validate('param', idParamSchema),
    validate('json', qcmAttemptInputSchema),
    async (c) =>
      c.json(
        await submitAttempt(
          requireUser(c.get('user')),
          c.req.valid('param').id,
          c.req.valid('json'),
        ),
        201,
      ),
  )
  .get('/lessons/:id/qcm/attempts', requireOnboarded, validate('param', idParamSchema), async (c) =>
    c.json(await listAttempts(requireUser(c.get('user')), c.req.valid('param').id)),
  );
