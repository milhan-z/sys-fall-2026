"use client";

import { useEffect, useState } from "react";
import { site } from "@/data/site";
import Plumbob from "./Plumbob";
import { useExperience } from "./Experience";

/**
 * Live Mode corner pieces, the way the game lays them out: the Sim's mood
 * badge bottom-left, and a small round music control bottom-right that
 * pops a "now playing" card when the song starts, like the game's radio.
 */
export default function Hud() {
  const { rsvpName, music, toggleMusic } = useExperience();
  const playing = music === "playing";
  const blocked = music === "blocked";
  const unavailable = music === "failed";
  const [atMenu, setAtMenu] = useState(true);
  const [toast, setToast] = useState(false);

  useEffect(() => {
    const menu = document.getElementById("top");
    if (!menu || !("IntersectionObserver" in window)) {
      setAtMenu(false);
      return;
    }
    const io = new IntersectionObserver(([e]) => setAtMenu(e.intersectionRatio > 0.35), { threshold: [0, 0.35, 1] });
    io.observe(menu);
    return () => io.disconnect();
  }, []);

  // The card shows for a few seconds each time the song starts, then folds back into the button.
  // Same when the browser blocks the song, so the hint never sits on top of the page.
  useEffect(() => {
    if (!playing && !blocked) return;
    setToast(true);
    const id = window.setTimeout(() => setToast(false), 4200);
    return () => window.clearTimeout(id);
  }, [playing, blocked]);

  const happy = Boolean(rsvpName);

  return (
    <div className={atMenu && !blocked ? "hud is-away" : "hud"} aria-label="Status">
      <div className="hud-inner">
        <a className="mood press" href="#rsvp" data-mood={happy ? "happy" : "fine"}>
          <span className="mood-badge" aria-hidden="true">
            <Plumbob size={20} speed={90} bob={false} />
          </span>
          <span className="mood-panel">
            <b>{happy ? "Happy" : "Fine"}</b>
            <small>{happy ? "You're on the guest list" : "RSVP and this turns green"}</small>
          </span>
        </a>

        {!unavailable && (
          <div className="radio" data-state={blocked ? "blocked" : playing ? "playing" : "paused"}>
            <p className={toast ? "radio-card is-open" : "radio-card"} aria-live="polite">
              <small>{blocked ? "Music is off" : "Now playing"}</small>
              <b>{blocked ? "Tap to play the Sims theme" : site.music.title}</b>
            </p>
            <button
              className="radio-btn press"
              aria-pressed={playing}
              aria-label={playing ? `Pause ${site.music.title}` : `Play ${site.music.title}`}
              onClick={toggleMusic}
            >
              {playing ? (
                <span className="eq" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
              ) : (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.2-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" />
                </svg>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
