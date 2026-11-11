import { z } from 'zod';
import { academicYearSchema } from './enums';

/**
 * Admin review queues, stats, playlist import and super admin contracts.
 * TODO: review action schemas.
 */

// Playlist import (spec §6 Admin, §7 Playlist import).

/**
 * POST /admin/courses/import-playlist body. `playlistUrl` is a YouTube URL
 * with a `list=` parameter, or a bare playlist id; the API answers 400
 * `VALIDATION` when it holds no playlist id.
 */
export const importPlaylistBodySchema = z.object({
  playlistUrl: z.string().trim().min(1).max(2048),
  fieldId: z.string().uuid(),
  academicYear: academicYearSchema.optional(),
});
export type ImportPlaylistBody = z.infer<typeof importPlaylistBodySchema>;

/**
 * POST /admin/courses/import-playlist response (201). `skipped` counts the
 * private and deleted videos left out of the course.
 */
export const importPlaylistResultSchema = z.object({
  courseId: z.string().uuid(),
  slug: z.string(),
  title: z.string(),
  lessonCount: z.number().int().min(1),
  skipped: z.number().int().min(0),
});
export type ImportPlaylistResult = z.infer<typeof importPlaylistResultSchema>;

// Typed fixtures so the web app can build screens before the API is live.

export const adminFixtures = {
  importPlaylistResult: {
    courseId: '3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f',
    slug: 'anatomie-generale-k3x9p2',
    title: 'Anatomie générale',
    lessonCount: 118,
    skipped: 2,
  } satisfies ImportPlaylistResult,
};
