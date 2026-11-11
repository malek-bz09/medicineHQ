import { Hono } from 'hono';
import type { AppEnv } from '../../types';

/** Opportunity moderation queue (spec §6 Admin, review_opportunities): issue #39. Mounted at /api/admin by routes.ts. */
export const opportunityModerationRoutes = new Hono<AppEnv>();
