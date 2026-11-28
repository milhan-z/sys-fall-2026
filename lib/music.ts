/**
 * The Sims theme through the official YouTube player (IFrame API). Browsers
 * only allow sound that starts inside a tap, so it starts on the Play tap that
 * opens the invitation.
 *
 * The music stops whenever the page is hidden (another tab, another app, the
 * phone locked) and picks up again when the guest comes back.
 */
import { site } from "@/data/site";

interface YTPlayer {
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  setVolume(v: number): void;
  unMute(): void;
}
interface YTNamespace {
  Player: new (
    el: HTMLElement,
    opts: {
      videoId: string;
      width?: number;
      height?: number;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: () => void;
        onStateChange?: (e: { data: number }) => void;
        onError?: () => void;
      };
    }
  ) => YTPlayer;
}
type Win = typeof window & { YT?: YTNamespace; onYouTubeIframeAPIReady?: () => void };

type Listener = (s: MusicState) => void;
export type MusicState = "idle" | "loading" | "ready" | "playing" | "paused" | "blocked" | "failed";

let player: YTPlayer | null = null;
let ready = false;
let failed = false;
let playing = false;
let state: MusicState = "idle";
let wantPlay = false; // the guest wants sound
let hiddenPause = false; // stopped because the page went away
let blockTimer = 0;
const listeners = new Set<Listener>();

function set(s: MusicState) {
  if (s === state) return;
  state = s;
  listeners.forEach((l) => l(s));
}

export function onMusic(l: Listener) {
  listeners.add(l);
  l(state);
  return () => {
    listeners.delete(l);
  };
}

function sync() {
  if (failed) return set("failed");
  if (playing) return set("playing");
  if (!ready) return set(state === "idle" ? "idle" : "loading");
  if (state === "playing") set("paused");
  else if (state === "loading" || state === "idle") set("ready");
}

function create(host: HTMLElement, w: Win) {
  const mount = document.createElement("div");
  host.appendChild(mount);
  player = new w.YT!.Player(mount, {
    videoId: site.music.youtubeId,
    width: 320,
    height: 180,
    playerVars: {
      autoplay: 0,
      controls: 0,
      disablekb: 1,
      fs: 0,
      playsinline: 1,
      rel: 0,
      iv_load_policy: 3,
      origin: window.location.origin,
    },
    events: {
      onReady: () => {
        ready = true;
        player?.setVolume(site.music.volume);
        sync();
        if (wantPlay && !document.hidden) start();
      },
      onStateChange: (e) => {
        // 1 playing, 2 paused, 0 ended. The loop playerVar is unreliable
        // inside the IFrame API, so the song restarts itself at the end.
        if (e.data === 0) {
          playing = false;
          if (wantPlay && !document.hidden) {
            player?.seekTo(0, true);
            player?.playVideo();
          }
          return;
        }
        if (e.data === 1) {
          playing = true;
          if (document.hidden) {
            player?.pauseVideo();
            return;
          }
          window.clearTimeout(blockTimer);
        } else if (e.data === 2) {
          playing = false;
        }
        sync();
      },
      onError: () => {
        failed = true;
        sync();
      },
    },
  });
}

export function loadMusic(host: HTMLElement) {
  if (state !== "idle") return;
  set("loading");
  const w = window as Win;
  if (w.YT?.Player) create(host, w);
  else {
    const prev = w.onYouTubeIframeAPIReady;
    w.onYouTubeIframeAPIReady = () => {
      prev?.();
      create(host, w);
    };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    s.async = true;
    s.onerror = () => {
      failed = true;
      sync();
    };
    document.head.appendChild(s);
  }

  // Leaving the page stops the music; coming back starts it again.
  const away = () => {
    if (!wantPlay) return;
    hiddenPause = true;
    stop();
  };
  const back = () => {
    if (document.hidden || !hiddenPause) return;
    hiddenPause = false;
    if (wantPlay) start();
  };
  document.addEventListener("visibilitychange", () => (document.hidden ? away() : back()));
  window.addEventListener("pagehide", away);
  window.addEventListener("pageshow", back);
}

function stop() {
  window.clearTimeout(blockTimer);
  try {
    player?.pauseVideo();
  } catch {
    /* player gone */
  }
}

function start() {
  if (!player || !ready || failed) return;
  try {
    player.unMute();
    player.setVolume(site.music.volume);
    player.playVideo();
  } catch {
    failed = true;
    sync();
    return;
  }
  // Some phones refuse sound started outside a tap. If nothing plays shortly
  // after, the music button turns into "tap to play".
  window.clearTimeout(blockTimer);
  blockTimer = window.setTimeout(() => {
    if (!playing && !failed && wantPlay && !document.hidden) set("blocked");
  }, 2500);
}

/** The Play tap on the loading screen, and the music button. */
export function play() {
  wantPlay = true;
  hiddenPause = false;
  start();
  sync();
}

export function pause() {
  wantPlay = false;
  stop();
  playing = false;
  set("paused");
}
