import { describe, expect, it } from 'vitest';
import { createYoutubeClient, parseIsoDuration, parsePlaylistId, YoutubeApiError } from './youtube';

const ID = 'PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG';
const FAKE_KEY = 'fake-youtube-key-for-tests';

describe('parsePlaylistId', () => {
  it('reads the list= parameter of YouTube URLs', () => {
    expect(parsePlaylistId(`https://www.youtube.com/playlist?list=${ID}`)).toBe(ID);
    expect(parsePlaylistId(`https://youtube.com/watch?v=dQw4w9WgXcQ&list=${ID}&index=3`)).toBe(ID);
    expect(parsePlaylistId(`https://m.youtube.com/playlist?list=${ID}`)).toBe(ID);
    expect(parsePlaylistId(`https://youtu.be/dQw4w9WgXcQ?list=${ID}`)).toBe(ID);
    expect(parsePlaylistId(`  www.youtube.com/playlist?list=${ID}  `)).toBe(ID);
  });

  it('accepts a bare playlist id', () => {
    expect(parsePlaylistId(ID)).toBe(ID);
    expect(parsePlaylistId(` ${ID} `)).toBe(ID);
    expect(parsePlaylistId('OLAK5uy_kM2uvG4Gq0JfCmwZ4D0Xq3GLFCQ8V2ckY')).toBe(
      'OLAK5uy_kM2uvG4Gq0JfCmwZ4D0Xq3GLFCQ8V2ckY',
    );
  });

  it('rejects anything else', () => {
    expect(parsePlaylistId('')).toBeNull();
    expect(parsePlaylistId('not a playlist')).toBeNull();
    expect(parsePlaylistId('just-some-words-here')).toBeNull();
    expect(parsePlaylistId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBeNull();
    expect(parsePlaylistId(`https://evil.example/playlist?list=${ID}`)).toBeNull();
    expect(parsePlaylistId(`ftp://www.youtube.com/playlist?list=${ID}`)).toBeNull();
    expect(parsePlaylistId('https://www.youtube.com/playlist?list=bad id!')).toBeNull();
  });
});

describe('parseIsoDuration', () => {
  it('converts ISO 8601 durations to seconds', () => {
    expect(parseIsoDuration('PT15S')).toBe(15);
    expect(parseIsoDuration('PT4M13S')).toBe(253);
    expect(parseIsoDuration('PT1H2M3S')).toBe(3723);
    expect(parseIsoDuration('PT2H')).toBe(7200);
    expect(parseIsoDuration('P1DT2S')).toBe(86402);
    expect(parseIsoDuration('P1W')).toBe(604800);
    expect(parseIsoDuration('P0D')).toBe(0);
  });

  it('rejects malformed values', () => {
    for (const value of ['', 'P', 'PT', '15S', 'PT1X', 'abc', 'PT-1S']) {
      expect(parseIsoDuration(value)).toBeNull();
    }
  });
});

type Call = { url: URL; headers: Record<string, string> };

function fakeFetch(handler: (url: URL) => { status?: number; body: unknown }) {
  const calls: Call[] = [];
  const fetch = (url: string, init: { headers: Record<string, string> }) => {
    const parsed = new URL(url);
    calls.push({ url: parsed, headers: init.headers });
    const { status = 200, body } = handler(parsed);
    return Promise.resolve(new Response(JSON.stringify(body), { status }));
  };
  return { calls, fetch };
}

function item(index: number) {
  return {
    snippet: { title: `Video ${index}`, position: index, resourceId: { videoId: `vid${index}` } },
    status: { privacyStatus: 'public' },
  };
}

describe('createYoutubeClient', () => {
  it('follows nextPageToken through every playlistItems page, 50 at a time', async () => {
    const { calls, fetch } = fakeFetch((url) => {
      const page = Number(url.searchParams.get('pageToken') ?? 0);
      const start = page * 50;
      const count = Math.min(50, 120 - start);
      return {
        body: {
          items: Array.from({ length: count }, (_, i) => item(start + i)),
          ...(start + count < 120 ? { nextPageToken: String(page + 1) } : {}),
        },
      };
    });
    const videos = await createYoutubeClient({ apiKey: FAKE_KEY, fetch }).listPlaylistItems(ID);

    expect(videos).toHaveLength(120);
    expect(videos[119]).toEqual({
      videoId: 'vid119',
      title: 'Video 119',
      position: 119,
      privacyStatus: 'public',
    });
    expect(calls).toHaveLength(3);
    for (const call of calls) {
      expect(call.url.pathname).toBe('/youtube/v3/playlistItems');
      expect(call.url.searchParams.get('part')).toBe('snippet,status');
      expect(call.url.searchParams.get('maxResults')).toBe('50');
      expect(call.url.searchParams.get('playlistId')).toBe(ID);
    }
    expect(calls.map((call) => call.url.searchParams.get('pageToken'))).toEqual([null, '1', '2']);
  });

  it('sends the key in a header, never in the URL', async () => {
    const { calls, fetch } = fakeFetch(() => ({
      body: { items: [{ snippet: { title: 'Anatomie', description: 'Desc' } }] },
    }));
    const client = createYoutubeClient({ apiKey: FAKE_KEY, fetch });

    expect(await client.getPlaylist(ID)).toEqual({
      title: 'Anatomie',
      description: 'Desc',
      channelId: null,
    });
    expect(calls[0]!.url.pathname).toBe('/youtube/v3/playlists');
    expect(calls[0]!.url.toString()).not.toContain(FAKE_KEY);
    expect(calls[0]!.headers['X-Goog-Api-Key']).toBe(FAKE_KEY);
  });

  it('returns null for an unknown playlist and an empty list on a playlistItems 404', async () => {
    const { fetch } = fakeFetch((url) =>
      url.pathname.endsWith('/playlists')
        ? { body: { items: [] } }
        : { status: 404, body: { error: { errors: [{ reason: 'playlistNotFound' }] } } },
    );
    const client = createYoutubeClient({ apiKey: FAKE_KEY, fetch });
    expect(await client.getPlaylist(ID)).toBeNull();
    expect(await client.listPlaylistItems(ID)).toEqual([]);
  });

  it('fetches durations in chunks of 50 and leaves out missing videos', async () => {
    const ids = Array.from({ length: 75 }, (_, i) => `vid${i}`);
    const { calls, fetch } = fakeFetch((url) => ({
      body: {
        items: url.searchParams
          .get('id')!
          .split(',')
          .filter((id) => id !== 'vid3')
          .map((id) => ({ id, contentDetails: { duration: 'PT1M5S' } })),
      },
    }));
    const durations = await createYoutubeClient({ apiKey: FAKE_KEY, fetch }).getVideoDurations(ids);

    expect(calls.map((call) => call.url.searchParams.get('id')!.split(',').length)).toEqual([
      50, 25,
    ]);
    expect(calls[0]!.url.searchParams.get('part')).toBe('contentDetails');
    expect(durations.size).toBe(74);
    expect(durations.get('vid0')).toBe(65);
    expect(durations.has('vid3')).toBe(false);
  });

  it('reports upstream failures without the key or the URL', async () => {
    const quota = fakeFetch(() => ({
      status: 403,
      body: { error: { errors: [{ reason: 'quotaExceeded' }] } },
    }));
    const error = await createYoutubeClient({ apiKey: FAKE_KEY, fetch: quota.fetch })
      .getPlaylist(ID)
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(YoutubeApiError);
    expect((error as Error).message).toBe('YouTube playlists failed: 403 quotaExceeded');

    const offline = createYoutubeClient({
      apiKey: FAKE_KEY,
      fetch: () => Promise.reject(new Error(`connect failed https://x/?key=${FAKE_KEY}`)),
    });
    const networkError = await offline
      .getVideoDurations(['vid1'])
      .catch((caught: unknown) => caught);
    expect((networkError as Error).message).toBe('YouTube videos failed: network error');
    expect(JSON.stringify(networkError)).not.toContain(FAKE_KEY);
    expect((networkError as Error).cause).toBeUndefined();
  });
});
