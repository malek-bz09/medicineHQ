import { Hono } from 'hono';
import type { AppEnv } from '../../types';

/** Course review queue (spec §6 Admin, review_courses): issue #33. Mounted at /api/admin by routes.ts. */
export const courseReviewRoutes = new Hono<AppEnv>();
