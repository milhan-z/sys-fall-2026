"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { site } from "@/data/site";
import { loadMusic, onMusic, pause, play, type MusicState } from "@/lib/music";
import { pop } from "@/lib/sound";
import Plumbob from "./Plumbob";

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
const MIN_LOAD_MS = 2600;
const MAX_LOAD_MS = 7000;

export default function Experience({ children }: { children: React.ReactNode }) {
  const [phase, setPhase] = useState<"loading" | "ready" | "leaving" | "gone">("loading");
  const [progress, setProgress] = useState(0.06);
  const [tip, setTip] = useState(0);
  const [tipOut, setTipOut] = useState(false);
  const [music, setMusic] = useState<MusicState>("idle");
  const [rsvpName, setRsvpNameState] = useState<string | null>(null);
  const ytHost = useRef<HTMLDivElement>(null);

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

  // Loading: real readiness (fonts, page, music player) with a floor so the
  // loading lines get read, and a ceiling so a blocked YouTube never traps anyone.
  useEffect(() => {
    if (ytHost.current) loadMusic(ytHost.current);
    const t0 = performance.now();
    const done = { fonts: false, page: false };
    document.fonts?.ready.then(() => (done.fonts = true));
    if (document.readyState === "complete") done.page = true;
    else window.addEventListener("load", () => (done.page = true), { once: true });

    let musicDone = false;
    const off = onMusic((s) => {
      if (s === "ready" || s === "failed") musicDone = true;
    });

    const id = window.setInterval(() => {
      const elapsed = performance.now() - t0;
      const parts = [done.fonts, done.page, musicDone].filter(Boolean).length / 3;
      const time = Math.min(1, elapsed / MIN_LOAD_MS);
      const p = Math.min(parts, time) * 0.94 + 0.06;
      setProgress((prev) => Math.max(prev, p));
      if ((parts === 1 && elapsed >= MIN_LOAD_MS) || elapsed >= MAX_LOAD_MS) {
        setProgress(1);
        setPhase((ph) => (ph === "loading" ? "ready" : ph));
        window.clearInterval(id);
      }
    }, 120);
    return () => {
      window.clearInterval(id);
      off();
    };
  }, []);

  // cycle the loading lines
  useEffect(() => {
    if (phase !== "loading") return;
    const id = window.setInterval(() => {
      setTipOut(true);
      window.setTimeout(() => {
        setTip((i) => (i + 1) % site.loadingLines.length);
        setTipOut(false);
      }, 260);
    }, 1500);
    return () => window.clearInterval(id);
  }, [phase]);

  const enter = useCallback(() => {
    pop("confirm");
    play();
    setPhase("leaving");
    const root = document.documentElement;
    requestAnimationFrame(() => root.classList.remove("booting"));
    window.setTimeout(() => {
      setPhase("gone");
    }, 900);
  }, []);

  const toggleMusic = useCallback(() => {
    pop();
    if (music === "playing") pause();
    else play();
  }, [music]);

  const line = site.loadingLines[tip];

  return (
    <ExperienceCtx.Provider value={{ entered: phase === "leaving" || phase === "gone", rsvpName, setRsvpName, music, toggleMusic }}>
      <noscript>
        <style>{`.boot{display:none!important}`}</style>
      </noscript>

      {phase !== "gone" && (
        <div className="boot" data-phase={phase} role="dialog" aria-modal="true" aria-label="Loading the invitation">
          <div className="boot-center">
            <Plumbob size={92} speed={phase === "loading" ? 120 : 80} />
            <p className="boot-presents">{site.household} presents</p>
            <h1 className="boot-title">
              {site.title[0]}
              <br />
              {site.title[1]}
            </h1>
            <span className="boot-edition">{site.edition}</span>
          </div>

          <div className="boot-foot">
            {phase === "loading" ? (
              <>
                <p className="boot-tip" data-out={tipOut} aria-live="polite">
                  {line}
                </p>
                <div
                  className="boot-bar"
                  role="progressbar"
                  aria-label="Loading"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(progress * 100)}
                >
                  <span style={{ width: `${progress * 100}%` }} />
                </div>
              </>
            ) : (
              <>
                <button className="boot-play" onClick={enter} autoFocus>
                  <span className="round is-go press" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M7 4.5v15l13-7.5z" />
                    </svg>
                  </span>
                  Play
                </button>
                <p className="boot-hint">Sound on for the full experience</p>
              </>
            )}
          </div>
        </div>
      )}

      {children}

      <div ref={ytHost} className="yt-holder" aria-hidden="true" />
    </ExperienceCtx.Provider>
  );
}
