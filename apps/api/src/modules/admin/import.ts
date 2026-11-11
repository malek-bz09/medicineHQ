import type { ImportPlaylistBody, ImportPlaylistResult } from '@mhq/contracts';
import { randomBytes } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db } from '../../db/client';
import { courses, fields, lessons, modules } from '../../db/schema';
import { SYSTEM_TEACHER_ID } from '../../db/system-teacher';
import { AppError, errors } from '../../errors';
import {
  parsePlaylistId,
  youtubeClient,
  type PlaylistVideo,
  type YoutubeClient,
} from '../../services/youtube';

/**
 * Playlist import (spec §7): turns a YouTube playlist into a published, free
 * theoretical course authored by the system teacher, one lesson per public
 * video in playlist order. Not a review: no `course_reviews` row.
 */

const SKIPPED_TITLES = new Set(['Private video', 'Deleted video']);
const MODULE_TITLE = 'Playlist';
const INSERT_CHUNK = 500;

export function isUnavailable(video: PlaylistVideo): boolean {
  return video.privacyStatus === 'private' || SKIPPED_TITLES.has(video.title.trim());
}

/** `Anatomie générale` → `anatomie-generale-k3x9p2`; a title with no Latin letters gives `playlist-…`. */
export function makeCourseSlug(title: string): string {
  const base = title
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '');
  const suffix = randomBytes(4).toString('hex').slice(0, 6);
  return `${base || 'playlist'}-${suffix}`;
}

function isPlaylistIdConflict(error: unknown): boolean {
  for (let current: unknown = error; current; current = (current as { cause?: unknown }).cause) {
    const pg = current as { code?: string; constraint_name?: string; constraint?: string };
    if (pg.code === '23505') {
      const constraint = pg.constraint_name ?? pg.constraint ?? '';
      return constraint.includes('youtube_playlist_id');
    }
  }
  return false;
}

const alreadyImported = () =>
  new AppError('ALREADY_IMPORTED', 409, 'This playlist has already been imported');

export async function importPlaylist(
  input: ImportPlaylistBody,
  client: YoutubeClient = youtubeClient,
): Promise<ImportPlaylistResult> {
  const playlistId = parsePlaylistId(input.playlistUrl);
  if (!playlistId) {
    throw new AppError('VALIDATION', 400, 'Not a YouTube playlist URL', {
      fieldErrors: { playlistUrl: ['Not a YouTube playlist URL'] },
    });
  }

  const [field] = await db
    .select({ id: fields.id })
    .from(fields)
    .where(eq(fields.id, input.fieldId))
    .limit(1);
  if (!field) {
    throw new AppError('VALIDATION', 400, 'Unknown field', {
      fieldErrors: { fieldId: ['Unknown field'] },
    });
  }

  // Checked before calling YouTube to save quota; the unique index settles races.
  const [existing] = await db
    .select({ id: courses.id })
    .from(courses)
    .where(eq(courses.youtubePlaylistId, playlistId))
    .limit(1);
  if (existing) throw alreadyImported();

  const playlist = await client.getPlaylist(playlistId);
  if (!playlist) throw errors.notFound('Playlist not found');

  const items = (await client.listPlaylistItems(playlistId))
    .slice()
    .sort((a, b) => a.position - b.position);
  const candidates = items.filter((video) => !isUnavailable(video));
  const durations =
    candidates.length > 0
      ? await client.getVideoDurations(candidates.map((video) => video.videoId))
      : new Map<string, number>();
  // A video missing from videos.list is private or deleted.
  const kept = candidates.filter((video) => durations.has(video.videoId));
  if (kept.length === 0) throw errors.notFound('Playlist has no public videos');

  const title = playlist.title.trim() || `YouTube playlist ${playlistId}`;
  const slug = makeCourseSlug(title);

  try {
    const courseId = await db.transaction(async (tx) => {
      const [course] = await tx
        .insert(courses)
        .values({
          slug,
          title,
          description: playlist.description,
          fieldId: field.id,
          category: 'theoretical',
          academicYear: input.academicYear ?? null,
          format: 'video',
          authorId: SYSTEM_TEACHER_ID,
          source: 'youtube_playlist',
          youtubePlaylistId: playlistId,
          status: 'published',
          priceDzd: 0,
          publishedAt: new Date(),
        })
        .returning({ id: courses.id });
      const [module] = await tx
        .insert(modules)
        .values({ courseId: course!.id, title: MODULE_TITLE, position: 0 })
        .returning({ id: modules.id });

      const rows = kept.map((video, position) => {
        const seconds = durations.get(video.videoId)!;
        return {
          moduleId: module!.id,
          title: video.title.trim() || `Video ${position + 1}`,
          type: 'youtube' as const,
          position,
          youtubeVideoId: video.videoId,
          // Live or upcoming streams report P0D: no usable duration.
          durationSec: seconds > 0 ? seconds : null,
        };
      });
      for (let start = 0; start < rows.length; start += INSERT_CHUNK) {
        await tx.insert(lessons).values(rows.slice(start, start + INSERT_CHUNK));
      }
      return course!.id;
    });

    return { courseId, slug, title, lessonCount: kept.length, skipped: items.length - kept.length };
  } catch (error) {
    if (isPlaylistIdConflict(error)) throw alreadyImported();
    throw error;
  }
}
