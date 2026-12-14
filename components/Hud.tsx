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
  const { rsvpName, rsvpGoing, music, toggleMusic } = useExperience();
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

  const happy = Boolean(rsvpName) && rsvpGoing;
  const sad = Boolean(rsvpName) && !rsvpGoing;

  return (
    <div className={atMenu ? (blocked ? "hud is-menu" : "hud is-away") : "hud"} aria-label="Status">
      <div className="hud-inner">
        <a className="mood press" href="#rsvp" data-mood={happy ? "happy" : sad ? "sad" : "fine"}>
          <span className="mood-badge" aria-hidden="true">
            <Plumbob size={20} speed={90} bob={false} />
          </span>
          <span className="mood-panel">
            <b>{happy ? "Happy" : sad ? "Sad" : "Fine"}</b>
            <small>
              {happy
                ? "You're on the guest list"
                : sad
                  ? "We\u2019ll miss you"
                  : site.rsvp.closed
                    ? site.rsvp.closedShort
                    : site.rsvp.deadlineShort}
            </small>
          </span>
        </a>

        {!unavailable && (
          <div className="radio" data-state={blocked ? "blocked" : playing ? "playing" : "paused"}>
            <p className={toast ? "radio-card is-open" : "radio-card"} aria-live="polite">
              <small>{blocked ? "Music is off" : "Now playing"}</small>
              <b>{blocked ? "Tap to play the song" : site.music.title}</b>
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
                // a music note, so it doesn't read as a video's play button
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M10 3.6v10.1a3.6 3.6 0 1 0 2 3.2V8.3l6-1.5V12a3.6 3.6 0 1 0 2 3.2V2z" />
                </svg>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
