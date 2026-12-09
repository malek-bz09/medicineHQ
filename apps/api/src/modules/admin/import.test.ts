import {
  apiErrorSchema,
  channelPlaylistsSchema,
  courseDetailSchema,
  courseListSchema,
  importPlaylistResultSchema,
} from '@mhq/contracts';
import { asc, eq, inArray } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { db } from '../../db/client';
import { env } from '../../env';
import { courseReviews, courses, fields, lessons, modules, user } from '../../db/schema';
import { runSeed } from '../../db/seed';
import { SYSTEM_TEACHER_ID } from '../../db/system-teacher';
import { app } from '../../index';
import {
  createYoutubeClient,
  setYoutubeClientForTests,
  type YoutubeClient,
} from '../../services/youtube';
import { hasTestDatabase } from '../../test/db';
import { createTestUser, TEST_ORIGIN, TEST_PASSWORD, type TestUser } from '../../test/users';
import { isUnavailable, makeCourseSlug } from './import';

describe('import helpers', () => {
  it('builds a slug from the title with a short unique suffix', () => {
    expect(makeCourseSlug('Anatomie générale : Le cœur!')).toMatch(
      /^anatomie-generale-le-coeur-[0-9a-f]{6}$/,
    );
    expect(makeCourseSlug('علم التشريح')).toMatch(/^playlist-[0-9a-f]{6}$/);
    expect(makeCourseSlug('A')).not.toBe(makeCourseSlug('A'));
  });

  it('treats private and deleted items as unavailable', () => {
    const base = { videoId: 'v', position: 0 };
    expect(isUnavailable({ ...base, title: 'Cours 1', privacyStatus: 'public' })).toBe(false);
    expect(isUnavailable({ ...base, title: 'Cours 1', privacyStatus: 'unlisted' })).toBe(false);
    expect(isUnavailable({ ...base, title: 'Cours 1', privacyStatus: 'private' })).toBe(true);
    expect(isUnavailable({ ...base, title: 'Private video' })).toBe(true);
    expect(isUnavailable({ ...base, title: 'Deleted video' })).toBe(true);
  });
});

const BIG_PLAYLIST = 'PLimportTestBig120Videos';
const SMALL_PLAYLIST = 'PLimportTestSmall';
const EMPTY_PLAYLIST = 'PLimportTestOnlyPrivate';
const FOREIGN_PLAYLIST = 'PLimportTestOtherChannel';
const PRIVATE_INDEX = 10;
const DELETED_INDEX = 64;
const FAKE_KEY = 'fake-youtube-key-for-tests';

/**
 * A fake YouTube API behind the real client: the real pagination, chunking
 * and duration parsing run, but nothing leaves the process.
 */
function fakeYoutube(): { client: YoutubeClient; requests: string[] } {
  const requests: string[] = [];
  const playlists: Record<string, { title: string; items: object[]; channelId?: string }> = {
    [BIG_PLAYLIST]: {
      title: 'Anatomie générale',
      items: Array.from({ length: 120 }, (_, i) => ({
        snippet: {
          title:
            i === PRIVATE_INDEX
              ? 'Private video'
              : i === DELETED_INDEX
                ? 'Deleted video'
                : `Cours ${i}`,
          position: i,
          resourceId: { videoId: `big${i}` },
        },
        status: { privacyStatus: i === PRIVATE_INDEX ? 'private' : 'public' },
      })),
    },
    [SMALL_PLAYLIST]: {
      title: 'Physiologie',
      items: [
        // Returned out of order: the import sorts by position.
        { snippet: { title: 'Deux', position: 1, resourceId: { videoId: 'small1' } } },
        { snippet: { title: 'Un', position: 0, resourceId: { videoId: 'small0' } } },
        // Public in the playlist but gone from videos.list: skipped.
        { snippet: { title: 'Gone', position: 2, resourceId: { videoId: 'smallGone' } } },
      ],
    },
    [FOREIGN_PLAYLIST]: {
      title: 'Another channel',
      channelId: 'UCsomeoneElse',
      items: [{ snippet: { title: 'Un', position: 0, resourceId: { videoId: 'small0' } } }],
    },
    [EMPTY_PLAYLIST]: {
      title: 'Only private',
      items: [
        {
          snippet: { title: 'Private video', position: 0, resourceId: { videoId: 'p0' } },
          status: { privacyStatus: 'private' },
        },
      ],
    },
  };

  const fetch = (url: string, init: { headers: Record<string, string> }) => {
    expect(init.headers['X-Goog-Api-Key']).toBe(FAKE_KEY);
    requests.push(url);
    const parsed = new URL(url);
    const endpoint = parsed.pathname.split('/').pop();
    const json = (body: unknown, status = 200) =>
      Promise.resolve(new Response(JSON.stringify(body), { status }));

    if (endpoint === 'playlists') {
      const channelId = parsed.searchParams.get('channelId');
      if (channelId) {
        return json({
          items: Object.entries(playlists)
            .filter(([, playlist]) => (playlist.channelId ?? env.YOUTUBE_CHANNEL_ID) === channelId)
            .map(([id, playlist]) => ({
              id,
              snippet: { title: playlist.title, thumbnails: {} },
              contentDetails: { itemCount: playlist.items.length },
            })),
        });
      }
      const playlist = playlists[parsed.searchParams.get('id')!];
      return json({
        items: playlist
          ? [
              {
                snippet: {
                  title: playlist.title,
                  description: 'Importée',
                  channelId: playlist.channelId ?? env.YOUTUBE_CHANNEL_ID,
                },
              },
            ]
          : [],
      });
    }
    if (endpoint === 'playlistItems') {
      const playlist = playlists[parsed.searchParams.get('playlistId')!];
      if (!playlist) return json({ error: { errors: [{ reason: 'playlistNotFound' }] } }, 404);
      const start = Number(parsed.searchParams.get('pageToken') ?? 0);
      const end = start + 50;
      return json({
        items: playlist.items.slice(start, end),
        ...(end < playlist.items.length ? { nextPageToken: String(end) } : {}),
      });
    }
    // videos: private and deleted videos and smallGone are absent.
    const ids = parsed.searchParams.get('id')!.split(',');
    return json({
      items: ids
        .filter((id) => !['big10', 'big64', 'smallGone', 'p0'].includes(id))
        .map((id) => {
          const n = Number(id.replace(/\D/g, ''));
          return { id, contentDetails: { duration: `PT${n}M${n}S` } };
        }),
    });
  };

  return { client: createYoutubeClient({ apiKey: FAKE_KEY, fetch }), requests };
}

describe.skipIf(!hasTestDatabase)('POST /api/admin/courses/import-playlist', () => {
  const FIELD_SLUG = 'import-test-field';
  let fieldId = '';
  let reviewer: TestUser;
  let otherAdmin: TestUser;
  let superAdminCookie = '';
  let student: TestUser;
  let fake: ReturnType<typeof fakeYoutube>;
  let previousClient: YoutubeClient;
  const createdUsers: string[] = [];

  function post(body: unknown, cookie: string) {
    return app.request('/api/admin/courses/import-playlist', {
      method: 'POST',
      headers: { origin: TEST_ORIGIN, cookie, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
  }

  async function errorOf(response: Response) {
    return apiErrorSchema.parse(await response.json());
  }

  beforeAll(async () => {
    await runSeed(db, { superAdminEmail: 'super@example.com', superAdminPassword: TEST_PASSWORD });
    const [field] = await db
      .insert(fields)
      .values({ slug: FIELD_SLUG, nameFr: 'Import', nameAr: 'استيراد' })
      .returning({ id: fields.id });
    fieldId = field!.id;

    reviewer = await createTestUser({ role: 'admin', permissions: ['review_courses'] });
    otherAdmin = await createTestUser({ role: 'admin', permissions: ['review_accounts'] });
    student = await createTestUser({ role: 'student', academicYear: 1 });
    createdUsers.push(reviewer.id, otherAdmin.id, student.id);

    const superAdmin = await createTestUser({ role: 'super_admin' });
    superAdminCookie = superAdmin.cookie;
    createdUsers.push(superAdmin.id);

    fake = fakeYoutube();
    previousClient = setYoutubeClientForTests(fake.client);
  });

  afterAll(async () => {
    setYoutubeClientForTests(previousClient);
    // Modules and lessons cascade from their course.
    await db
      .delete(courses)
      .where(inArray(courses.youtubePlaylistId, [BIG_PLAYLIST, SMALL_PLAYLIST, EMPTY_PLAYLIST]));
    await db.delete(fields).where(eq(fields.slug, FIELD_SLUG));
    await db.delete(user).where(inArray(user.id, createdUsers));
  });

  it('imports a multi-page playlist, skipping private and deleted videos, in order', async () => {
    const response = await post(
      { playlistUrl: `https://www.youtube.com/playlist?list=${BIG_PLAYLIST}`, fieldId },
      reviewer.cookie,
    );
    expect(response.status).toBe(201);
    const result = importPlaylistResultSchema.parse(await response.json());
    expect(result).toMatchObject({ title: 'Anatomie générale', lessonCount: 118, skipped: 2 });
    expect(result.slug).toMatch(/^anatomie-generale-[0-9a-f]{6}$/);

    // 3 pages of playlistItems, 3 chunks of videos.list, never the key in a URL.
    expect(fake.requests.filter((url) => url.includes('/playlistItems'))).toHaveLength(3);
    expect(fake.requests.filter((url) => url.includes('/videos?'))).toHaveLength(3);
    expect(fake.requests.join('\n')).not.toContain(FAKE_KEY);

    const [course] = await db.select().from(courses).where(eq(courses.id, result.courseId));
    expect(course).toMatchObject({
      slug: result.slug,
      title: 'Anatomie générale',
      description: 'Importée',
      fieldId,
      category: 'theoretical',
      academicYear: null,
      format: 'video',
      authorId: SYSTEM_TEACHER_ID,
      source: 'youtube_playlist',
      youtubePlaylistId: BIG_PLAYLIST,
      status: 'published',
      priceDzd: 0,
    });
    expect(course!.publishedAt).toBeInstanceOf(Date);

    const courseModules = await db
      .select()
      .from(modules)
      .where(eq(modules.courseId, result.courseId));
    expect(courseModules).toEqual([expect.objectContaining({ title: 'Playlist', position: 0 })]);

    const rows = await db
      .select({
        title: lessons.title,
        type: lessons.type,
        position: lessons.position,
        youtubeVideoId: lessons.youtubeVideoId,
        durationSec: lessons.durationSec,
      })
      .from(lessons)
      .where(eq(lessons.moduleId, courseModules[0]!.id))
      .orderBy(asc(lessons.position));
    expect(rows).toHaveLength(118);
    expect(rows.map((row) => row.position)).toEqual(Array.from({ length: 118 }, (_, i) => i));
    const expectedIds = Array.from({ length: 120 }, (_, i) => i)
      .filter((i) => i !== PRIVATE_INDEX && i !== DELETED_INDEX)
      .map((i) => `big${i}`);
    expect(rows.map((row) => row.youtubeVideoId)).toEqual(expectedIds);
    expect(rows[1]).toEqual({
      title: 'Cours 1',
      type: 'youtube',
      position: 1,
      youtubeVideoId: 'big1',
      durationSec: 61,
    });
    expect(rows[117]!.durationSec).toBe(119 * 60 + 119);
    // big0 lasts PT0M0S: no usable duration.
    expect(rows[0]!.durationSec).toBeNull();

    // Imports are not reviews.
    const reviews = await db
      .select({ id: courseReviews.id })
      .from(courseReviews)
      .where(eq(courseReviews.courseId, result.courseId));
    expect(reviews).toEqual([]);
  });

  it('lists the imported course under Theoretical with no year lock', async () => {
    const [course] = await db
      .select({ id: courses.id, slug: courses.slug })
      .from(courses)
      .where(eq(courses.youtubePlaylistId, BIG_PLAYLIST));

    const list = await app.request(`/api/courses?category=theoretical&fieldId=${fieldId}`, {
      headers: { cookie: student.cookie },
    });
    expect(list.status).toBe(200);
    const { items } = courseListSchema.parse(await list.json());
    const card = items.find((item) => item.id === course!.id);
    expect(card).toMatchObject({
      category: 'theoretical',
      academicYear: null,
      format: 'video',
      source: 'youtube_playlist',
      lessonCount: 118,
      author: { id: SYSTEM_TEACHER_ID },
    });

    const detail = await app.request(`/api/courses/${course!.slug}`, {
      headers: { cookie: student.cookie },
    });
    expect(detail.status).toBe(200);
    expect(courseDetailSchema.parse(await detail.json())).toMatchObject({
      canAccess: true,
      lockedReason: null,
    });
  });

  it('answers 409 ALREADY_IMPORTED for the same playlist, by URL or bare id', async () => {
    const before = fake.requests.length;
    for (const playlistUrl of [
      `https://youtube.com/watch?v=big1&list=${BIG_PLAYLIST}`,
      BIG_PLAYLIST,
    ]) {
      const response = await post({ playlistUrl, fieldId }, reviewer.cookie);
      expect(response.status).toBe(409);
      expect((await errorOf(response)).code).toBe('ALREADY_IMPORTED');
    }
    // Refused before any YouTube call.
    expect(fake.requests.length).toBe(before);
  });

  it('keeps playlist order, skips videos missing from videos.list and stores the year', async () => {
    const response = await post(
      { playlistUrl: SMALL_PLAYLIST, fieldId, academicYear: 3 },
      superAdminCookie,
    );
    expect(response.status).toBe(201);
    const result = importPlaylistResultSchema.parse(await response.json());
    expect(result).toMatchObject({ lessonCount: 2, skipped: 1 });

    const [course] = await db
      .select({ academicYear: courses.academicYear, category: courses.category })
      .from(courses)
      .where(eq(courses.id, result.courseId));
    expect(course).toEqual({ academicYear: 3, category: 'theoretical' });

    const rows = await db
      .select({ title: lessons.title, youtubeVideoId: lessons.youtubeVideoId })
      .from(lessons)
      .innerJoin(modules, eq(modules.id, lessons.moduleId))
      .where(eq(modules.courseId, result.courseId))
      .orderBy(asc(lessons.position));
    expect(rows).toEqual([
      { title: 'Un', youtubeVideoId: 'small0' },
      { title: 'Deux', youtubeVideoId: 'small1' },
    ]);
  });

  it('answers 404 NOT_FOUND for an unknown playlist or one with no public video', async () => {
    for (const playlistUrl of ['PLimportTestDoesNotExist', EMPTY_PLAYLIST]) {
      const response = await post({ playlistUrl, fieldId }, reviewer.cookie);
      expect(response.status).toBe(404);
      expect((await errorOf(response)).code).toBe('NOT_FOUND');
    }
    const created = await db
      .select({ id: courses.id })
      .from(courses)
      .where(eq(courses.youtubePlaylistId, EMPTY_PLAYLIST));
    expect(created).toEqual([]);
  });

  it('answers 400 VALIDATION for a bad URL, an unknown field or a bad year', async () => {
    const cases = [
      { playlistUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', fieldId },
      { playlistUrl: `https://evil.example/playlist?list=${SMALL_PLAYLIST}`, fieldId },
      { playlistUrl: SMALL_PLAYLIST, fieldId: '00000000-0000-4000-8000-000000000000' },
      { playlistUrl: SMALL_PLAYLIST, fieldId: 'not-a-uuid' },
      { playlistUrl: SMALL_PLAYLIST, fieldId, academicYear: 9 },
    ];
    for (const body of cases) {
      const response = await post(body, reviewer.cookie);
      expect(response.status).toBe(400);
      expect((await errorOf(response)).code).toBe('VALIDATION');
    }
  });

  it('answers 400 VALIDATION for a playlist of another channel', async () => {
    const response = await post({ playlistUrl: FOREIGN_PLAYLIST, fieldId }, reviewer.cookie);
    expect(response.status).toBe(400);
    expect((await errorOf(response)).code).toBe('VALIDATION');
    const created = await db
      .select({ id: courses.id })
      .from(courses)
      .where(eq(courses.youtubePlaylistId, FOREIGN_PLAYLIST));
    expect(created).toEqual([]);
  });

  it('lists only the channel playlists, with the course each was imported as', async () => {
    const response = await app.request('/api/admin/youtube/playlists', {
      headers: { origin: TEST_ORIGIN, cookie: reviewer.cookie },
    });
    expect(response.status).toBe(200);
    const { items } = channelPlaylistsSchema.parse(await response.json());
    const ids = items.map((item) => item.id);
    expect(ids).toContain(BIG_PLAYLIST);
    expect(ids).not.toContain(FOREIGN_PLAYLIST);
    const [big] = await db
      .select({ id: courses.id })
      .from(courses)
      .where(eq(courses.youtubePlaylistId, BIG_PLAYLIST));
    expect(items.find((item) => item.id === BIG_PLAYLIST)?.importedCourseId).toBe(big!.id);
    expect(items.find((item) => item.id === EMPTY_PLAYLIST)?.importedCourseId).toBeNull();

    const forbidden = await app.request('/api/admin/youtube/playlists', {
      headers: { origin: TEST_ORIGIN, cookie: otherAdmin.cookie },
    });
    expect(forbidden.status).toBe(403);
  });

  it('answers 403 MISSING_PERMISSION without review_courses, 403/401 for others', async () => {
    const body = { playlistUrl: 'PLimportTestPermission', fieldId };
    const missing = await post(body, otherAdmin.cookie);
    expect(missing.status).toBe(403);
    expect((await errorOf(missing)).code).toBe('MISSING_PERMISSION');

    const asStudent = await post(body, student.cookie);
    expect(asStudent.status).toBe(403);
    expect((await errorOf(asStudent)).code).toBe('FORBIDDEN');

    const anonymous = await post(body, '');
    expect(anonymous.status).toBe(401);
  });

  it('surfaces an upstream YouTube failure as 500 INTERNAL_ERROR without the key', async () => {
    const failing = createYoutubeClient({
      apiKey: FAKE_KEY,
      fetch: () =>
        Promise.resolve(
          new Response(JSON.stringify({ error: { errors: [{ reason: 'quotaExceeded' }] } }), {
            status: 403,
          }),
        ),
    });
    setYoutubeClientForTests(failing);
    try {
      const response = await post({ playlistUrl: 'PLimportTestQuota', fieldId }, reviewer.cookie);
      expect(response.status).toBe(500);
      const text = await response.text();
      expect(apiErrorSchema.parse(JSON.parse(text)).code).toBe('INTERNAL_ERROR');
      expect(text).not.toContain(FAKE_KEY);
    } finally {
      setYoutubeClientForTests(fake.client);
    }
  });
});
