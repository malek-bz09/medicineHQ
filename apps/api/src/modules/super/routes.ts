import { Hono } from 'hono';

/**
 * super routes (see spec §6).
 * Validate with zValidator + @mhq/contracts, then call service.ts.
 * No database queries in this file.
 */
export const superRoutes = new Hono();
