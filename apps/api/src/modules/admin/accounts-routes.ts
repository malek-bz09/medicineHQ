import { Hono } from 'hono';
import type { AppEnv } from '../../types';

/** Account review queue (spec §6 Admin, review_accounts): issue #21. Mounted at /api/admin by routes.ts. */
export const accountReviewRoutes = new Hono<AppEnv>();
