import { Hono } from 'hono';

/**
 * learning routes (see spec §6).
 * Validate with zValidator + @mhq/contracts, then call service.ts.
 * No database queries in this file.
 */
export const learningRoutes = new Hono();
