import { env } from '../env';

/**
 * YouTube Data API v3 service (spec §7 Playlist import).
 * The API key travels in the `X-Goog-Api-Key` header, never in a URL, and
 * errors carry only the endpoint name, the HTTP status and YouTube's reason,
 * so neither the key nor a request URL can reach a log.
 */

export type PlaylistVideo = {
  videoId: string;
  title: string;
  /** Zero-based position in the playlist. */
  position: number;
  /** `status.privacyStatus` when YouTube sent it (`public`, `unlisted`, `private`). */
  privacyStatus?: string;
};

/** `channelId` is null when YouTube left it out (never for a real playlist). */
export type PlaylistInfo = { title: string; description: string; channelId: string | null };

/** One playlist of a channel, as listed for the admin import picker. */
export type ChannelPlaylist = {
  id: string;
  title: string;
  videoCount: number;
  thumbnailUrl: string | null;
};

export interface YoutubeClient {
  /** The playlist's own title and description; null when it does not exist. */
  getPlaylist(playlistId: string): Promise<PlaylistInfo | null>;
  /** Every item of the playlist (all pages), private and deleted ones included. */
  listPlaylistItems(playlistId: string): Promise<PlaylistVideo[]>;
  /** Duration in seconds per video id; private and deleted videos are absent. */
  getVideoDurations(videoIds: string[]): Promise<Map<string, number>>;
  /** Every public playlist of a channel (all pages), in YouTube's order. */
  listChannelPlaylists(channelId: string): Promise<ChannelPlaylist[]>;
}

/** An upstream YouTube failure. The message never contains the key or a URL. */
export class YoutubeApiError extends Error {
  constructor(
    readonly endpoint: string,
    readonly status: number | null,
    readonly reason: string | null,
  ) {
    super(
      `YouTube ${endpoint} failed: ${status === null ? 'network error' : status}${reason ? ` ${reason}` : ''}`,
    );
    this.name = 'YoutubeApiError';
  }
}

const PLAYLIST_ID = /^[A-Za-z0-9_-]{10,64}$/;
// A bare id must also look like one (PL…, UU…, OLAK5uy_…), so a stray word is not taken for an id.
const BARE_PLAYLIST_ID = /^(?:PL|UU|FL|LL|OL|RD|UL|PU)[A-Za-z0-9_-]{8,62}$/;
const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
  'www.youtube-nocookie.com',
]);

/**
 * Reads the playlist id from a YouTube URL's `list=` parameter, or accepts a
 * bare playlist id. Returns null for anything else.
 */
export function parsePlaylistId(input: string): string | null {
  const value = input.trim();
  if (BARE_PLAYLIST_ID.test(value)) return value;

  let url: URL;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  if (!YOUTUBE_HOSTS.has(url.hostname.toLowerCase())) return null;

  const list = url.searchParams.get('list');
  return list && PLAYLIST_ID.test(list) ? list : null;
}

const ISO_DURATION =
  /^P(?:(\d+(?:\.\d+)?)W)?(?:(\d+(?:\.\d+)?)D)?(?:T(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?)?$/;

/**
 * ISO 8601 duration as YouTube sends it (`PT1H2M3S`, `P1DT2S`, `P0D`) →
 * whole seconds. Returns null when the value is not a duration.
 */
export function parseIsoDuration(value: string): number | null {
  const trimmed = value.trim();
  const match = ISO_DURATION.exec(trimmed);
  // The pattern makes every part optional: reject the empty forms `P` and `PT`.
  if (!match || trimmed === 'P' || trimmed.endsWith('T')) return null;
  const units = [604800, 86400, 3600, 60, 1];
  const total = match
    .slice(1)
    .reduce((sum, part, index) => sum + Number(part ?? 0) * units[index]!, 0);
  return Math.round(total);
}

const API_BASE = 'https://www.googleapis.com/youtube/v3';
const PAGE_SIZE = 50;
// YouTube caps playlists at 5,000 items (100 pages); stop there whatever happens.
const MAX_PAGES = 100;

type FetchLike = (url: string, init: { headers: Record<string, string> }) => Promise<Response>;

type ApiItems<T> = { items?: T[]; nextPageToken?: string };
type PlaylistResource = {
  id?: string;
  snippet?: {
    title?: string;
    description?: string;
    channelId?: string;
    thumbnails?: Record<string, { url?: string } | undefined>;
  };
  contentDetails?: { itemCount?: number };
};
type PlaylistItemResource = {
  snippet?: { title?: string; position?: number; resourceId?: { videoId?: string } };
  status?: { privacyStatus?: string };
};
type VideoResource = { id?: string; contentDetails?: { duration?: string } };

async function readReason(response: Response): Promise<string | null> {
  try {
    const body = (await response.json()) as { error?: { errors?: { reason?: string }[] } };
    return body.error?.errors?.[0]?.reason ?? null;
  } catch {
    return null;
  }
}

/** Real client over `fetch`. `fetchImpl` is injectable so tests never hit the network. */
export function createYoutubeClient(options: { apiKey: string; fetch?: FetchLike }): YoutubeClient {
  const fetchImpl: FetchLike = options.fetch ?? ((url, init) => fetch(url, init));

  async function call<T>(
    endpoint: string,
    params: Record<string, string>,
    notFoundAsEmpty = false,
  ): Promise<ApiItems<T>> {
    const url = `${API_BASE}/${endpoint}?${new URLSearchParams(params).toString()}`;
    let response: Response;
    try {
      response = await fetchImpl(url, {
        headers: { 'X-Goog-Api-Key': options.apiKey, accept: 'application/json' },
      });
    } catch {
      // Drop the cause: it may describe the request.
      throw new YoutubeApiError(endpoint, null, null);
    }
    if (response.status === 404 && notFoundAsEmpty) return { items: [] };
    if (!response.ok) {
      throw new YoutubeApiError(endpoint, response.status, await readReason(response));
    }
    return (await response.json()) as ApiItems<T>;
  }

  return {
    async getPlaylist(playlistId) {
      const body = await call<PlaylistResource>('playlists', {
        part: 'snippet',
        id: playlistId,
        maxResults: '1',
      });
      const snippet = body.items?.[0]?.snippet;
      if (!snippet) return null;
      return {
        title: snippet.title ?? '',
        description: snippet.description ?? '',
        channelId: snippet.channelId ?? null,
      };
    },

    async listChannelPlaylists(channelId) {
      const playlists: ChannelPlaylist[] = [];
      let pageToken: string | undefined;
      for (let page = 0; page < MAX_PAGES; page += 1) {
        const body = await call<PlaylistResource>('playlists', {
          part: 'snippet,contentDetails',
          channelId,
          maxResults: String(PAGE_SIZE),
          ...(pageToken ? { pageToken } : {}),
        });
        for (const item of body.items ?? []) {
          if (!item.id) continue;
          const thumbs = item.snippet?.thumbnails ?? {};
          playlists.push({
            id: item.id,
            title: item.snippet?.title ?? '',
            videoCount: item.contentDetails?.itemCount ?? 0,
            thumbnailUrl: thumbs.medium?.url ?? thumbs.default?.url ?? null,
          });
        }
        pageToken = body.nextPageToken;
        if (!pageToken) break;
      }
      return playlists;
    },

    async listPlaylistItems(playlistId) {
      const videos: PlaylistVideo[] = [];
      let pageToken: string | undefined;
      for (let page = 0; page < MAX_PAGES; page += 1) {
        const body = await call<PlaylistItemResource>(
          'playlistItems',
          {
            part: 'snippet,status',
            playlistId,
            maxResults: String(PAGE_SIZE),
            ...(pageToken ? { pageToken } : {}),
          },
          true,
        );
        for (const item of body.items ?? []) {
          const videoId = item.snippet?.resourceId?.videoId;
          if (!videoId) continue;
          videos.push({
            videoId,
            title: item.snippet?.title ?? '',
            position: item.snippet?.position ?? videos.length,
            ...(item.status?.privacyStatus ? { privacyStatus: item.status.privacyStatus } : {}),
          });
        }
        pageToken = body.nextPageToken;
        if (!pageToken) break;
      }
      return videos;
    },

    async getVideoDurations(videoIds) {
      const durations = new Map<string, number>();
      const unique = [...new Set(videoIds)];
      for (let start = 0; start < unique.length; start += PAGE_SIZE) {
        const chunk = unique.slice(start, start + PAGE_SIZE);
        const body = await call<VideoResource>('videos', {
          part: 'contentDetails',
          id: chunk.join(','),
          maxResults: String(PAGE_SIZE),
        });
        for (const video of body.items ?? []) {
          const seconds = parseIsoDuration(video.contentDetails?.duration ?? '');
          if (video.id && seconds !== null) durations.set(video.id, seconds);
        }
      }
      return durations;
    },
  };
}

export let youtubeClient: YoutubeClient = createYoutubeClient({ apiKey: env.YOUTUBE_API_KEY });

/** Replaces the client used by the import route (tests only). Returns the previous one. */
export function setYoutubeClientForTests(client: YoutubeClient): YoutubeClient {
  const previous = youtubeClient;
  youtubeClient = client;
  return previous;
}
