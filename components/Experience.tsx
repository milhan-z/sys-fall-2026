"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { site } from "@/data/site";
import { loadMusic, onMusic, pause, play, preloadMusic, type MusicState } from "@/lib/music";
import { preloadImages } from "@/lib/preload";
import { pop } from "@/lib/sound";
import Plumbob from "./Plumbob";
import SimsType from "./SimsType";

// The loading screen plays the semester back, like the game's newer loading
// screens: one flashback after another under the See You Soon title, tips in
// a blue band. Behind it every picture and the song download, and the bar
// shows how far that has got. It starts by itself; the one tap is Play, which
// also starts the song (browsers only allow sound that starts from a tap).
const SHOTS = site.slides.filter((s) => s.bg && s.chars);
const SHOT_MS = 1500;
const LAP_MS = SHOTS.length * SHOT_MS; // every flashback shows once while loading
const MAX_LOAD_MS = 20000; // a slow network never traps anyone: Play shows anyway, the rest keeps loading
// How much of the bar each part fills. Pictures and the song are most of the wait.
const WEIGHT = { page: 0.05, fonts: 0.05, images: 0.55, music: 0.35 };
const soft = (src: string) => src.replace(/\.webp$/, "-soft.webp");

type Phase = "loading" | "ready" | "leaving" | "gone";

interface Ctx {
  entered: boolean;
  rsvpName: string | null;
  /** false when the guest replied that they can't come */
  rsvpGoing: boolean;
  setRsvpName: (n: string | null, going?: boolean) => void;
  /** a name from a personal link, ?to=Name */
  guest: string | null;
  music: MusicState;
  toggleMusic: () => void;
}

const ExperienceCtx = createContext<Ctx | null>(null);
export const useExperience = () => {
  const c = useContext(ExperienceCtx);
  if (!c) throw new Error("useExperience outside provider");
  return c;
};

const RSVP_KEY = "sys-fall-2026-rsvp";
// Set the first time a guest presses Play. Next visit, Play is ready after
// the first flashback instead of the full lap; the rest keep turning behind it.
const SEEN_KEY = "sys-fall-2026-seen";
const GOING_KEY = "sys-fall-2026-rsvp-going";

/**
 * A personal link, ?to=Maria or ?to=Maria%20Lopez, greets the guest by name and
 * fills in the RSVP. Letters, spaces, dots, hyphens and apostrophes only.
 */
function guestFromUrl() {
  try {
    const raw = new URLSearchParams(window.location.search).get("to") ?? "";
    const name = raw
      .replace(/[^\p{L}\p{M} .'\u2019-]/gu, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 40);
    return name.length >= 2 ? name : null;
  } catch {
    return null;
  }
}

export default function Experience({ children }: { children: React.ReactNode }) {
  const [phase, setPhase] = useState<Phase>("loading");
  const [progress, setProgress] = useState(0);
  const [tip, setTip] = useState(0);
  const [tipOut, setTipOut] = useState(false);
  const [shot, setShot] = useState(0);
  const [music, setMusic] = useState<MusicState>("idle");
  const [rsvpName, setRsvpNameState] = useState<string | null>(null);
  const [rsvpGoing, setRsvpGoing] = useState(true);
  const [guest, setGuest] = useState<string | null>(null);
  const boot = useRef<HTMLDivElement>(null);
  const lockup = useRef<HTMLDivElement>(null);
  const shots = useRef<HTMLDivElement>(null);
  const loaded = useRef({ page: 0, fonts: 0, images: 0, music: 0 });
  const playBtn = useRef<HTMLButtonElement>(null);
  const seen = useRef(false);

  // returning guests who already replied
  useEffect(() => {
    try {
      seen.current = localStorage.getItem(SEEN_KEY) === "1";
      const saved = localStorage.getItem(RSVP_KEY);
      if (saved) setRsvpNameState(saved);
      if (localStorage.getItem(GOING_KEY) === "no") setRsvpGoing(false);
    } catch {
      /* storage blocked */
    }
    setGuest(guestFromUrl());
  }, []);

  const setRsvpName = useCallback((n: string | null, going = true) => {
    setRsvpNameState(n);
    setRsvpGoing(going);
    try {
      if (n) localStorage.setItem(RSVP_KEY, n);
      else localStorage.removeItem(RSVP_KEY);
      if (n && !going) localStorage.setItem(GOING_KEY, "no");
      else localStorage.removeItem(GOING_KEY);
    } catch {
      /* storage blocked */
    }
  }, []);

  useEffect(() => onMusic(setMusic), []);

  // Every section is laid out to fit one screen, and the page snaps from one
  // to the next. If a section ends up taller than the screen (a phone on its
  // side, large text in the phone's settings), strict snapping would jump
  // past part of it, so the page switches to a gentle snap that lets you read.
  useEffect(() => {
    const root = document.documentElement;
    const check = () => {
      const vh = window.innerHeight;
      const tall = Array.from(document.querySelectorAll<HTMLElement>(".menu, .scene")).some((s) => s.offsetHeight > vh + 4);
      if (tall) root.dataset.snap = "loose";
      else delete root.dataset.snap;
    };
    check();
    const ro = new ResizeObserver(check);
    document.querySelectorAll(".menu, .scene").forEach((s) => ro.observe(s));
    window.addEventListener("resize", check);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", check);
    };
  }, []);

  // Everything starts loading at once, while the flashbacks play.
  useEffect(() => {
    const l = loaded.current;
    loadMusic();
    if (document.fonts) document.fonts.ready.then(() => (l.fonts = 1));
    else l.fonts = 1;
    if (document.readyState === "complete") l.page = 1;
    else window.addEventListener("load", () => (l.page = 1), { once: true });
    void preloadImages((p) => (l.images = p));
    void preloadMusic((p) => (l.music = p));
  }, []);

  // Loading: at least one lap of the flashbacks (one flashback for a returning
  // guest, whose files are cached), longer while files are still arriving.
  useEffect(() => {
    if (phase !== "loading") return;
    const t0 = performance.now();
    const lap = seen.current ? SHOT_MS : LAP_MS;
    const id = window.setInterval(() => {
      const elapsed = performance.now() - t0;
      const l = loaded.current;
      const real = l.page * WEIGHT.page + l.fonts * WEIGHT.fonts + l.images * WEIGHT.images + l.music * WEIGHT.music;
      const done = real > 0.999;
      // The bar follows the real download, but never outruns the flashbacks.
      setProgress((prev) => Math.max(prev, Math.min(real, elapsed / lap)));
      setShot(Math.floor(elapsed / SHOT_MS) % SHOTS.length);
      if ((done && elapsed >= lap) || elapsed >= MAX_LOAD_MS) {
        setProgress(1);
        setPhase((ph) => (ph === "loading" ? "ready" : ph));
        window.clearInterval(id);
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [phase]);

  // the loading lines
  useEffect(() => {
    if (phase !== "loading") return;
    let swap = 0;
    const id = window.setInterval(() => {
      setTipOut(true);
      swap = window.setTimeout(() => {
        setTip((i) => (i + 1) % site.loadingLines.length);
        setTipOut(false);
      }, 260);
    }, 1900);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(swap);
    };
  }, [phase]);

  // Enter on a keyboard presses Play, but no focus ring shows on a phone.
  useEffect(() => {
    if (phase !== "ready") return;
    playBtn.current?.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
  }, [phase]);

  // once loaded, the flashbacks keep turning slowly behind the Play button
  useEffect(() => {
    if (phase !== "ready") return;
    const id = window.setInterval(() => setShot((i) => (i + 1) % SHOTS.length), SHOT_MS * 1.6);
    return () => window.clearInterval(id);
  }, [phase]);

  // The Sims stand under the title on every screen: their width is whatever
  // fits between the pill and the blue band.
  useEffect(() => {
    const el = boot.current;
    if (!el) return;
    const fit = () => {
      const l = lockup.current?.getBoundingClientRect();
      const s = shots.current?.getBoundingClientRect();
      if (!l || !s) return;
      const room = s.bottom - l.bottom - 6;
      el.style.setProperty("--chars-room", `${Math.max(160, Math.round(room))}px`);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    if (lockup.current) ro.observe(lockup.current);
    return () => ro.disconnect();
  }, [phase === "gone"]); // eslint-disable-line react-hooks/exhaustive-deps

  const enter = useCallback(() => {
    try {
      localStorage.setItem(SEEN_KEY, "1");
    } catch {
      /* storage blocked */
    }
    pop("confirm");
    play();
    setPhase("leaving");
    const root = document.documentElement;
    requestAnimationFrame(() => root.classList.remove("booting"));
    window.setTimeout(() => setPhase("gone"), 760);
  }, []);

  const toggleMusic = useCallback(() => {
    pop();
    if (music === "playing") pause();
    else play();
  }, [music]);

  const booting = phase !== "gone" && phase !== "leaving";
  const sl = SHOTS[shot];

  return (
    <ExperienceCtx.Provider value={{ entered: !booting, rsvpName, rsvpGoing, setRsvpName, guest, music, toggleMusic }}>
      <noscript>
        <style>{`.boot{display:none!important}html.booting,html.booting body{overflow:auto!important}`}</style>
      </noscript>

      {phase !== "gone" && (
        <div ref={boot} className="boot" data-phase={phase} role="dialog" aria-modal="true" aria-label="See You Soon, Fall 2026">
          <div ref={shots} className="boot-shots" aria-hidden="true">
            {SHOTS.map((s, i) => (
              <div key={s.id} className={i === shot ? "boot-shot is-on" : "boot-shot"}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="boot-plate" src={soft(s.bg!)} alt="" style={{ objectPosition: s.focus }} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="boot-chars" src={s.chars!} alt="" fetchPriority={i === 0 ? "high" : "low"} />
              </div>
            ))}
            <i className="boot-scrim" />
          </div>

          <div ref={lockup} className="boot-lockup">
            <p className="lockup-house">
              <span className="lockup-bob">
                <Plumbob size={13} speed={90} bob={false} />
              </span>
              {site.household}
            </p>
            <h1 className="boot-title">
              <span className="sr-only">
                {site.title.join(" ")}, {site.edition}
              </span>
              {SHOTS.map((s, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={s.id}
                  className={i === shot ? "is-on" : undefined}
                  src={`/art/title-${s.id}.webp`}
                  alt=""
                  width={1207}
                  height={537}
                  aria-hidden="true"
                />
              ))}
            </h1>
            <p key={sl.id} className="boot-pill" style={{ "--t-pill": sl.pill, "--t-pill-ink": sl.pillInk } as React.CSSProperties}>
              {sl.label}
            </p>
          </div>

          <div className="boot-band">
            {phase === "loading" && (
              <i
                className="boot-progress"
                style={{ "--p": progress } as React.CSSProperties}
                role="progressbar"
                aria-label="Loading"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(progress * 100)}
              />
            )}
            {phase === "loading" && (
              <>
                <p className="boot-tip" data-out={tipOut}>
                  {site.loadingLines[tip]}
                </p>
                <button className="boot-skip press" onClick={enter} aria-label="Skip the flashbacks">
                  <SimsType k="skip" />
                </button>
              </>
            )}
            {(phase === "ready" || phase === "leaving") && (
              <div className="boot-ready">
                <button ref={playBtn} className="boot-play slant" onClick={enter}>
                  <SimsType k="play" />
                </button>
                <p className="boot-hint">
                  {guest ? <b className="boot-guest">Sul sul, {guest.split(" ")[0]}! </b> : null}
                  Turn your sound on for the song
                </p>
              </div>
            )}
            <span className="boot-bob" aria-hidden="true">
              <Plumbob size={40} speed={phase === "loading" ? 140 : 60} bob={false} />
            </span>
          </div>
        </div>
      )}

      {/* the page behind the loading screen can't be reached until Play */}
      <div className="experience" inert={booting}>
        {children}
      </div>
    </ExperienceCtx.Provider>
  );
}
