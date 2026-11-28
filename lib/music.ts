/**
 * Music through the official YouTube player (IFrame API), in two tracks:
 * a quiet loading-screen song while the flashbacks play, then the main theme
 * from the moment the guest presses Play. Browsers only allow sound that starts
 * inside a tap, so each track is started from one: Start, then Play.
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
type TrackId = "loading" | "theme";

interface Track {
  id: string;
  volume: number;
  player: YTPlayer | null;
  ready: boolean;
  failed: boolean;
  playing: boolean;
}

const tracks: Record<TrackId, Track> = {
  loading: { id: site.music.loading.youtubeId, volume: site.music.loading.volume, player: null, ready: false, failed: false, playing: false },
  theme: { id: site.music.youtubeId, volume: site.music.volume, player: null, ready: false, failed: false, playing: false },
};

// iOS ignores setVolume on embedded players, so a crossfade becomes a cut there.
function canFade() {
  const n = navigator;
  return !/iPad|iPhone|iPod/.test(n.userAgent) && !(n.platform === "MacIntel" && n.maxTouchPoints > 1);
}

let current: TrackId = "loading";
let state: MusicState = "idle";
let wantPlay = false; // the guest wants sound
let hiddenPause = false; // stopped because the page went away
let blockTimer = 0;
let fadeTimer = 0;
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

/** Reflect the track the guest is hearing now. */
function sync() {
  const t = tracks[current];
  if (t.failed) return set("failed");
  if (t.playing) return set("playing");
  if (!t.ready) return set(state === "idle" ? "idle" : "loading");
  if (state === "playing") set("paused");
  else if (state === "loading" || state === "idle") set("ready");
}

function create(which: TrackId, host: HTMLElement, w: Win) {
  const t = tracks[which];
  const mount = document.createElement("div");
  host.appendChild(mount);
  t.player = new w.YT!.Player(mount, {
    videoId: t.id,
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
        t.ready = true;
        t.player?.setVolume(t.volume);
        if (which === current) {
          sync();
          if (wantPlay && !document.hidden) start(which);
        }
      },
      onStateChange: (e) => {
        // 1 playing, 2 paused, 0 ended. The loop playerVar is unreliable
        // inside the IFrame API, so the song restarts itself at the end.
        if (e.data === 0) {
          t.playing = false;
          if (which === current && wantPlay && !document.hidden) {
            t.player?.seekTo(0, true);
            t.player?.playVideo();
          }
          return;
        }
        if (e.data === 1) {
          t.playing = true;
          // a track that isn't the current one never gets to sound
          if (which !== current && !fadeTimer) {
            t.player?.pauseVideo();
            return;
          }
          if (document.hidden) {
            t.player?.pauseVideo();
            return;
          }
          window.clearTimeout(blockTimer);
        } else if (e.data === 2) {
          t.playing = false;
        }
        if (which === current) sync();
      },
      onError: () => {
        t.failed = true;
        if (which === current) sync();
      },
    },
  });
}

export function loadMusic(host: HTMLElement) {
  if (state !== "idle") return;
  set("loading");
  const w = window as Win;
  const make = () => {
    create("loading", host, w);
    create("theme", host, w);
  };
  if (w.YT?.Player) make();
  else {
    const prev = w.onYouTubeIframeAPIReady;
    w.onYouTubeIframeAPIReady = () => {
      prev?.();
      make();
    };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    s.async = true;
    s.onerror = () => {
      tracks.loading.failed = tracks.theme.failed = true;
      sync();
    };
    document.head.appendChild(s);
  }

  // Leaving the page stops the music; coming back starts it again.
  const away = () => {
    if (!wantPlay) return;
    hiddenPause = true;
    stopAll();
  };
  const back = () => {
    if (document.hidden || !hiddenPause) return;
    hiddenPause = false;
    if (wantPlay) start(current);
  };
  document.addEventListener("visibilitychange", () => (document.hidden ? away() : back()));
  window.addEventListener("pagehide", away);
  window.addEventListener("pageshow", back);
}

function stopAll() {
  window.clearTimeout(fadeTimer);
  fadeTimer = 0;
  window.clearTimeout(blockTimer);
  for (const t of Object.values(tracks)) {
    try {
      t.player?.pauseVideo();
      t.player?.setVolume(t.volume);
    } catch {
      /* player gone */
    }
  }
}

function start(which: TrackId) {
  const t = tracks[which];
  if (!t.player || !t.ready || t.failed) return;
  try {
    t.player.unMute();
    t.player.setVolume(t.volume);
    t.player.playVideo();
  } catch {
    t.failed = true;
    sync();
    return;
  }
  // Some phones refuse sound started outside a tap. If nothing plays shortly
  // after, the music button turns into "tap to play".
  window.clearTimeout(blockTimer);
  blockTimer = window.setTimeout(() => {
    if (which === current && !t.playing && !t.failed && wantPlay && !document.hidden) set("blocked");
  }, 2500);
}

/** Start tap on the loading screen: the loading song. */
export function playLoading() {
  current = "loading";
  wantPlay = true;
  start("loading");
  sync();
}

/** Play tap: the loading song fades out as the main theme fades in. */
export function playTheme() {
  const from = tracks.loading;
  const to = tracks.theme;
  current = "theme";
  wantPlay = true;
  window.clearTimeout(fadeTimer);
  fadeTimer = 0;

  if (!from.playing || !canFade()) {
    try {
      from.player?.pauseVideo();
    } catch {
      /* player gone */
    }
    start("theme");
    sync();
    return;
  }

  // The theme has to start inside this tap, so it starts silent and rises.
  start("theme");
  to.player?.setVolume(0);
  const t0 = performance.now();
  const FADE = 1400;
  const tick = () => {
    const k = Math.min(1, (performance.now() - t0) / FADE);
    try {
      from.player?.setVolume(Math.round(from.volume * (1 - k)));
      to.player?.setVolume(Math.round(to.volume * k));
    } catch {
      /* player gone */
    }
    if (k < 1) fadeTimer = window.setTimeout(tick, 60);
    else {
      fadeTimer = 0;
      from.player?.pauseVideo();
      from.player?.setVolume(from.volume);
    }
  };
  tick();
  sync();
}

/** The music button: plays or stops whichever track is current. */
export function play() {
  wantPlay = true;
  hiddenPause = false;
  start(current);
  sync();
}

export function pause() {
  wantPlay = false;
  stopAll();
  tracks[current].playing = false;
  set("paused");
}
