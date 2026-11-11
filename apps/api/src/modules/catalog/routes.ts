import { courseListQuerySchema, slugParamSchema, teacherIdParamSchema } from '@mhq/contracts';
import { Hono } from 'hono';
import { validate } from '../../lib/validate';
import type { AppEnv } from '../../types';
import {
  getCourseDetail,
  getTeacherProfile,
  listCourses,
  listFields,
  listMajors,
  listUniversities,
} from './service';

/**
 * Public catalogue routes (spec §6 Catalogue), mounted at /api.
 * Validation only; all logic and database access live in service.ts.
 */
export const catalogRoutes = new Hono<AppEnv>()
  .get('/fields', async (c) => c.json(await listFields()))
  .get('/courses', validate('query', courseListQuerySchema), async (c) =>
    c.json(await listCourses(c.req.valid('query'))),
  )
  .get('/courses/:slug', validate('param', slugParamSchema), async (c) => {
    // The session middleware (#8) sets `user`; until then it is unset: a visitor.
    const viewer = c.get('user') ?? null;
    return c.json(await getCourseDetail(c.req.valid('param').slug, viewer));
  })
  .get('/teachers/:id', validate('param', teacherIdParamSchema), async (c) =>
    c.json(await getTeacherProfile(c.req.valid('param').id)),
  )
  // Reference lists for the onboarding selects (#9).
  .get('/universities', async (c) => c.json(await listUniversities()))
  .get('/majors', async (c) => c.json(await listMajors()));
