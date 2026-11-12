import { idParamSchema, lessonProgressInputSchema } from '@mhq/contracts';
import { Hono } from 'hono';
import { validate } from '../../lib/validate';
import { requireUser } from '../../middleware/access';
import { requireOnboarded } from '../../middleware/require-onboarded';
import type { AppEnv } from '../../types';
import { getLessonContent, saveLessonProgress } from './lessons';
import { enroll, getContinueLearning, listEnrollments } from './service';

/**
 * Learning routes (spec §6 Learning), mounted at /api. `/me/enrollments` and
 * `/me/continue` live here, not in the /api/me sub-app, which does not define
 * them, so Hono falls through to this router. Validation only; access rules
 * and database access live in service.ts and lessons.ts.
 */
export const learningRoutes = new Hono<AppEnv>()
  .post('/courses/:id/enroll', requireOnboarded, validate('param', idParamSchema), async (c) =>
    c.json(await enroll(requireUser(c.get('user')), c.req.valid('param').id)),
  )
  .get('/me/enrollments', requireOnboarded, async (c) =>
    c.json(await listEnrollments(requireUser(c.get('user')).id)),
  )
  .get('/me/continue', requireOnboarded, async (c) =>
    c.json(await getContinueLearning(requireUser(c.get('user')).id)),
  )
  .get('/lessons/:id', requireOnboarded, validate('param', idParamSchema), async (c) =>
    c.json(await getLessonContent(requireUser(c.get('user')), c.req.valid('param').id)),
  )
  .put(
    '/lessons/:id/progress',
    requireOnboarded,
    validate('param', idParamSchema),
    validate('json', lessonProgressInputSchema),
    async (c) =>
      c.json(
        await saveLessonProgress(
          requireUser(c.get('user')),
          c.req.valid('param').id,
          c.req.valid('json'),
        ),
      ),
  );
