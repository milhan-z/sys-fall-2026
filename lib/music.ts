/**
 * The invitation's song, served from this site as a plain audio file.
 * The file downloads while the loading screen plays (preloadMusic), so the
 * Play tap that opens the invitation starts it straight away. Browsers only
 * allow sound that starts inside a tap, so playing still waits for that tap.
 *
 * The music stops whenever the page is hidden (another tab, another app, the
 * phone locked) and picks up again when the guest comes back.
 */
import { site } from "@/data/site";

type Listener = (s: MusicState) => void;
export type MusicState = "idle" | "loading" | "ready" | "playing" | "paused" | "blocked" | "failed";

let audio: HTMLAudioElement | null = null;
let sources: string[] = [];
let state: MusicState = "idle";
let wantPlay = false; // the guest wants sound
let hiddenPause = false; // stopped because the page went away
let watching = false;
let blobUrl: string | null = null; // the whole song, once preloadMusic has it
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

/** AAC first where the browser plays it (smaller), MP3 otherwise. */
function pickSources() {
  const probe = document.createElement("audio");
  const aac = probe.canPlayType('audio/mp4; codecs="mp4a.40.2"') !== "";
  const { base } = site.music;
  return aac ? [`${base}.m4a`, `${base}.mp3`] : [`${base}.mp3`];
}

function create() {
  sources = pickSources();
  const a = new Audio();
  a.loop = true;
  a.preload = "auto";
  a.volume = site.music.volume; // ignored on iPhone, where only the side buttons set volume
  a.addEventListener("playing", () => set("playing"));
  a.addEventListener("waiting", () => {
    if (wantPlay) set("loading");
  });
  a.addEventListener("pause", () => {
    if (!wantPlay) set("paused");
  });
  a.addEventListener("error", () => {
    // Try the next file type before giving up.
    sources.shift();
    if (sources.length) {
      a.src = sources[0];
      if (wantPlay && !document.hidden) start();
    } else set("failed");
  });
  a.src = blobUrl ?? sources[0];
  audio = a;
}

/**
 * Downloads the song during the loading screen, reporting 0..1. Resolves
 * either way: a failed download just means the song streams on Play instead.
 */
export async function preloadMusic(onProgress: (p: number) => void) {
  if (blobUrl || audio) return onProgress(1);
  try {
    const src = pickSources()[0];
    const res = await fetch(src);
    if (!res.ok || !res.body) throw new Error(String(res.status));
    const total = Number(res.headers.get("content-length")) || 0;
    const reader = res.body.getReader();
    const parts: Uint8Array[] = [];
    let got = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value);
      got += value.length;
      if (total) onProgress(Math.min(0.99, got / total));
    }
    // Play may have been pressed while this was downloading; that audio keeps its stream.
    if (!audio) {
      // typed by extension: some servers send audio as a generic download, which Safari won't play from a blob
      const type = src.endsWith(".m4a") ? "audio/mp4" : "audio/mpeg";
      blobUrl = URL.createObjectURL(new Blob(parts as BlobPart[], { type }));
    }
  } catch {
    /* the song streams from the server on Play */
  }
  onProgress(1);
}

/** Call once on mount: listens for the page going away and coming back. */
export function loadMusic() {
  if (watching) return;
  watching = true;
  const away = () => {
    if (!wantPlay) return;
    hiddenPause = true;
    audio?.pause();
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

function start() {
  if (state === "failed") return;
  if (!audio) create();
  const a = audio!;
  if (a.paused) set("loading");
  a.play()?.catch((err: DOMException) => {
    // NotAllowedError: the browser wants a tap first, so the music button turns into "tap to play".
    // Other errors surface through the element's error event.
    if (err?.name === "NotAllowedError" && wantPlay && !document.hidden) set("blocked");
  });
}

/** The Play tap on the loading screen, and the music button. Must run inside the tap. */
export function play() {
  wantPlay = true;
  hiddenPause = false;
  start();
}

export function pause() {
  wantPlay = false;
  audio?.pause();
  set("paused");
}
