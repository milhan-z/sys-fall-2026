/**
 * Theme music through the official YouTube player (IFrame API).
 * The player is created while the loading screen shows, then started from
 * inside the guest's "Play" tap, which is what browsers require for sound.
 */
import { site } from "@/data/site";

interface YTPlayer {
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  setVolume(v: number): void;
  unMute(): void;
  getPlayerState(): number;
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
let state: MusicState = "idle";
let wantPlay = false;
const listeners = new Set<Listener>();

function set(s: MusicState) {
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

export function musicState() {
  return state;
}

export function loadMusic(host: HTMLElement) {
  if (state !== "idle") return;
  set("loading");
  const w = window as Win;

  const create = () => {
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
        loop: 1,
        playlist: site.music.youtubeId,
        playsinline: 1,
        rel: 0,
        iv_load_policy: 3,
        origin: window.location.origin,
      },
      events: {
        onReady: () => {
          player?.setVolume(site.music.volume);
          set("ready");
          if (wantPlay) play();
        },
        onStateChange: (e) => {
          // 1 playing, 2 paused, 0 ended. The loop playerVar is unreliable
          // inside the IFrame API, so restart the song ourselves at the end.
          if (e.data === 0 && wantPlay) {
            player?.seekTo(0, true);
            player?.playVideo();
            return;
          }
          if (e.data === 1) set("playing");
          else if (e.data === 2 && state === "playing") set("paused");
        },
        onError: () => set("failed"),
      },
    });
  };

  if (w.YT?.Player) return create();
  const prev = w.onYouTubeIframeAPIReady;
  w.onYouTubeIframeAPIReady = () => {
    prev?.();
    create();
  };
  const s = document.createElement("script");
  s.src = "https://www.youtube.com/iframe_api";
  s.async = true;
  s.onerror = () => set("failed");
  document.head.appendChild(s);
}

export function play() {
  wantPlay = true;
  if (!player || state === "loading" || state === "idle") return;
  try {
    player.unMute();
    player.setVolume(site.music.volume);
    player.playVideo();
  } catch {
    set("failed");
    return;
  }
  // Some phones refuse sound started from outside the player itself.
  // If nothing is playing shortly after, show the music button as "tap to play".
  window.setTimeout(() => {
    if (state !== "playing" && state !== "failed") set("blocked");
  }, 2500);
}

export function pause() {
  wantPlay = false;
  player?.pauseVideo();
  set("paused");
}
