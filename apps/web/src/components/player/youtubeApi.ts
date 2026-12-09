/**
 * Minimal typing and loader for the YouTube IFrame Player API
 * (https://developers.google.com/youtube/iframe_api_reference). No API key is
 * needed. Only the members the lesson player uses are typed.
 */

export interface YtPlayer {
  getCurrentTime(): number;
  getDuration(): number;
  destroy(): void;
}

export interface YtPlayerEvent {
  target: YtPlayer;
  data: number;
}

export interface YtPlayerOptions {
  videoId: string;
  host?: string;
  width?: string | number;
  height?: string | number;
  playerVars?: Record<string, string | number>;
  events?: {
    onReady?: (event: YtPlayerEvent) => void;
    onStateChange?: (event: YtPlayerEvent) => void;
    onError?: (event: YtPlayerEvent) => void;
  };
}

export interface YtNamespace {
  Player: new (element: HTMLElement, options: YtPlayerOptions) => YtPlayer;
}

declare global {
  interface Window {
    YT?: YtNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

/** `YT.PlayerState` values (stable since the API launched). */
export const YT_STATE = {
  ENDED: 0,
  PLAYING: 1,
  PAUSED: 2,
} as const;

const SCRIPT_SRC = 'https://www.youtube.com/iframe_api';
const LOAD_TIMEOUT_MS = 15_000;

let loading: Promise<YtNamespace> | null = null;

/** Loads the IFrame API script once and resolves with `window.YT`. */
export function loadYoutubeApi(): Promise<YtNamespace> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('YouTube API needs a browser'));
  }
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (loading) return loading;

  loading = new Promise<YtNamespace>((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    const timer = window.setTimeout(() => {
      loading = null;
      reject(new Error('YouTube API timed out'));
    }, LOAD_TIMEOUT_MS);

    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      window.clearTimeout(timer);
      if (window.YT?.Player) resolve(window.YT);
      else reject(new Error('YouTube API unavailable'));
    };

    if (!document.querySelector(`script[src="${SCRIPT_SRC}"]`)) {
      const script = document.createElement('script');
      script.src = SCRIPT_SRC;
      script.async = true;
      script.onerror = () => {
        window.clearTimeout(timer);
        script.remove();
        loading = null;
        reject(new Error('YouTube API failed to load'));
      };
      document.head.appendChild(script);
    }
  });
  return loading;
}
