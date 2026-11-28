"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { site } from "@/data/site";
import { loadMusic, onMusic, pause, play, playLoading, playTheme, type MusicState } from "@/lib/music";
import { pop } from "@/lib/sound";
import Plumbob from "./Plumbob";
import SimsType from "./SimsType";

// The loading screen plays the semester back, like the game's newer loading
// screens: one flashback after another under the See You Soon title, tips in
// a blue band, and its own song until the guest presses Play.
const SHOTS = site.slides.filter((s) => s.bg && s.chars);
const SHOT_MS = 1500;
const LAP_MS = SHOTS.length * SHOT_MS; // every flashback shows once while loading
const MAX_LOAD_MS = LAP_MS + 5000; // a slow network never traps anyone
const soft = (src: string) => src.replace(/\.webp$/, "-soft.webp");

type Phase = "intro" | "loading" | "ready" | "leaving" | "gone";

interface Ctx {
  entered: boolean;
  rsvpName: string | null;
  setRsvpName: (n: string | null) => void;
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

export default function Experience({ children }: { children: React.ReactNode }) {
  const [phase, setPhase] = useState<Phase>("intro");
  const [progress, setProgress] = useState(0);
  const [tip, setTip] = useState(0);
  const [tipOut, setTipOut] = useState(false);
  const [shot, setShot] = useState(0);
  const [music, setMusic] = useState<MusicState>("idle");
  const [rsvpName, setRsvpNameState] = useState<string | null>(null);
  const ytHost = useRef<HTMLDivElement>(null);
  const boot = useRef<HTMLDivElement>(null);
  const lockup = useRef<HTMLDivElement>(null);
  const shots = useRef<HTMLDivElement>(null);
  const ready = useRef({ fonts: false, page: false });

  // returning guests who already replied
  useEffect(() => {
    try {
      const saved = localStorage.getItem(RSVP_KEY);
      if (saved) setRsvpNameState(saved);
    } catch {
      /* storage blocked */
    }
  }, []);

  const setRsvpName = useCallback((n: string | null) => {
    setRsvpNameState(n);
    try {
      if (n) localStorage.setItem(RSVP_KEY, n);
      else localStorage.removeItem(RSVP_KEY);
    } catch {
      /* storage blocked */
    }
  }, []);

  useEffect(() => onMusic(setMusic), []);

  // Everything starts loading at once, behind the Start button.
  useEffect(() => {
    if (ytHost.current) loadMusic(ytHost.current);
    document.fonts?.ready.then(() => (ready.current.fonts = true));
    if (document.readyState === "complete") ready.current.page = true;
    else window.addEventListener("load", () => (ready.current.page = true), { once: true });
  }, []);

  // Loading: one lap of the flashbacks, longer only if the page isn't ready.
  useEffect(() => {
    if (phase !== "loading") return;
    const t0 = performance.now();
    const id = window.setInterval(() => {
      const elapsed = performance.now() - t0;
      const r = ready.current;
      const parts = (Number(r.fonts) + Number(r.page)) / 2;
      setProgress((prev) => Math.max(prev, Math.min(elapsed / LAP_MS, 0.25 + parts * 0.75)));
      setShot(Math.min(SHOTS.length - 1, Math.floor(elapsed / SHOT_MS)));
      if ((parts === 1 && elapsed >= LAP_MS) || elapsed >= MAX_LOAD_MS) {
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

  const start = useCallback(() => {
    pop("confirm");
    playLoading();
    setPhase("loading");
  }, []);

  const enter = useCallback(() => {
    pop("confirm");
    playTheme();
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
    <ExperienceCtx.Provider value={{ entered: !booting, rsvpName, setRsvpName, music, toggleMusic }}>
      <noscript>
        <style>{`.boot{display:none!important}html.booting,html.booting body{overflow:auto!important}`}</style>
      </noscript>

      {phase !== "gone" && (
        <div ref={boot} className="boot" data-phase={phase} role="dialog" aria-modal="true" aria-label="See You Soon, Fall 2026">
          <div ref={shots} className="boot-shots" aria-hidden="true">
            {SHOTS.map((s, i) => (
              <div key={s.id} className={i === shot ? "boot-shot is-on" : "boot-shot"} data-intro={phase === "intro" || undefined}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="boot-plate" src={soft(s.bg!)} alt="" style={{ objectPosition: s.focus }} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="boot-chars" src={s.chars!} alt="" fetchPriority={i === 0 ? "high" : "auto"} />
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
              <span className="sr-only">{site.title.join(" ")}, {site.edition}</span>
              {SHOTS.map((s, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={s.id} className={i === shot ? "is-on" : undefined} src={`/art/title-${s.id}.webp`} alt="" width={1207} height={537} aria-hidden="true" />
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
            {phase === "intro" && (
              <div className="boot-ready">
                <button className="boot-play slant" onClick={start} autoFocus>
                  <SimsType k="start" />
                </button>
                <p className="boot-hint">Turn your sound on, there&apos;s music</p>
              </div>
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
                <button className="boot-play slant" onClick={enter} autoFocus>
                  <SimsType k="play" />
                </button>
                <p className="boot-hint">Opens your invitation</p>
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

      <div ref={ytHost} className="yt-holder" aria-hidden="true" />
    </ExperienceCtx.Provider>
  );
}
