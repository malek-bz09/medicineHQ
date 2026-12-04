import {
  adminCourseListQuerySchema,
  courseReviewCommentBodySchema,
  idParamSchema,
} from '@mhq/contracts';
import { Hono } from 'hono';
import { validate } from '../../lib/validate';
import { requireUser } from '../../middleware/access';
import { requirePermission } from '../../middleware/require-permission';
import type { AppEnv } from '../../types';
import {
  getCourseForReview,
  listCourses,
  publishCourse,
  refuseCourse,
  unpublishCourse,
} from './courses';

const canReview = requirePermission('review_courses');

/**
 * Course review queue (spec §6 Admin, review_courses): issue #33. Mounted at
 * /api/admin by routes.ts. Validation only; logic in courses.ts.
 */
export const courseReviewRoutes = new Hono<AppEnv>()
  .get('/courses', canReview, validate('query', adminCourseListQuerySchema), async (c) =>
    c.json(await listCourses(c.req.valid('query'))),
  )
  .get('/courses/:id', canReview, validate('param', idParamSchema), async (c) =>
    c.json(await getCourseForReview(c.req.valid('param').id)),
  )
  .post('/courses/:id/publish', canReview, validate('param', idParamSchema), async (c) =>
    c.json(await publishCourse(requireUser(c.get('user')).id, c.req.valid('param').id)),
  )
  .post(
    '/courses/:id/refuse',
    canReview,
    validate('param', idParamSchema),
    validate('json', courseReviewCommentBodySchema),
    async (c) =>
      c.json(
        await refuseCourse(
          requireUser(c.get('user')).id,
          c.req.valid('param').id,
          c.req.valid('json').comment,
        ),
      ),
  )
  .post(
    '/courses/:id/unpublish',
    canReview,
    validate('param', idParamSchema),
    validate('json', courseReviewCommentBodySchema),
    async (c) =>
      c.json(
        await unpublishCourse(
          requireUser(c.get('user')).id,
          c.req.valid('param').id,
          c.req.valid('json').comment,
        ),
      ),
  );
