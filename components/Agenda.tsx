"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { EMOTION_COLOR, inkOn, site } from "@/data/site";
import { jakartaNow, toMinutes } from "@/lib/calendar";
import Glyph from "./Glyph";
import SimsType from "./SimsType";
import { useInView } from "./useInView";
import { pop } from "@/lib/sound";

const FIRST = toMinutes(site.agenda[0].start);
const LAST = toMinutes(site.agenda[site.agenda.length - 1].end);
// game speeds: minutes of party per real second
const SPEEDS = [0, 8, 20, 60] as const;

const fmt = (m: number) => {
  const h = Math.floor(m / 60);
  const mm = Math.floor(m % 60);
  return `${String(h).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
};

export default function Agenda() {
  const [ref, inView] = useInView<HTMLElement>(0.25);
  const [clock, setClock] = useState(FIRST);
  const [speed, setSpeed] = useState(0);
  const [live, setLive] = useState(false); // true on the event day: the clock follows real time
  const started = useRef(false);

  // On the day itself, the clock is the real one.
  useEffect(() => {
    const eventDate = site.event.start.slice(0, 10);
    const tick = () => {
      const { date, minutes } = jakartaNow();
      const today = date === eventDate && minutes >= FIRST - 60 && minutes <= LAST + 60;
      setLive(today);
      if (today) setClock(Math.min(Math.max(minutes, FIRST), LAST));
    };
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, []);

  // First time the lot comes into view, run the afternoon once at normal speed.
  useEffect(() => {
    if (!inView || started.current || live) return;
    started.current = true;
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) setSpeed(1);
  }, [inView, live]);

  useEffect(() => {
    if (!speed || live) return;
    let last = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const dt = (t - last) / 1000;
      last = t;
      setClock((c) => {
        const next = c + dt * SPEEDS[speed];
        if (next >= LAST) {
          setSpeed(0);
          return LAST;
        }
        return next;
      });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [speed, live]);

  const choose = useCallback(
    (s: number) => {
      pop();
      if (s > 0 && clock >= LAST) setClock(FIRST);
      setSpeed(s);
    },
    [clock]
  );

  const jump = (start: string) => {
    if (live) return;
    pop();
    setClock(toMinutes(start));
    setSpeed(0);
  };

  const nowIdx = site.agenda.findIndex((a) => clock >= toMinutes(a.start) && clock < toMinutes(a.end));
  const current = site.agenda[nowIdx] ?? (clock >= LAST ? site.agenda[site.agenda.length - 1] : site.agenda[0]);

  const doneAll = clock >= LAST;
  const cs = toMinutes(current.start);
  const ce = toMinutes(current.end);
  const cf = doneAll ? 1 : Math.min(1, Math.max(0, (clock - cs) / (ce - cs)));
  const cc = EMOTION_COLOR[current.emotion];

  // Keep the session that's on now in view in the queue.
  const queue = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const q = queue.current;
    const el = q?.querySelector<HTMLElement>('li[data-state="now"]');
    if (!q || !el) return;
    q.scrollTo({ left: el.offsetLeft - (q.clientWidth - el.offsetWidth) / 2, behavior: "smooth" });
  }, [nowIdx]);

  return (
    <section ref={ref} id="rundown" className="scene live" data-in={inView} aria-labelledby="rundown-title">
      {site.art.lot && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="lot-img" src={site.art.lot} alt="" loading="lazy" />
      )}
      <div className="live-top">
        <h2 id="rundown-title" className="scene-head">
          <SimsType k="rundown" />
        </h2>
        <div className="clock" role="group" aria-label="Party clock">
          <span className="clock-time">
            <b>{fmt(clock)}</b>
            <small>{live ? "Live, WIB" : "Sat 19 Dec, WIB"}</small>
          </span>
          {!live &&
            ([0, 1, 2, 3] as const).map((s) => (
              <button
                key={s}
                className="speed press"
                aria-pressed={speed === s}
                aria-label={s === 0 ? "Pause" : `Play at speed ${s}`}
                onClick={() => choose(s)}
              >
                {s === 0 ? (
                  <Glyph name="pause" />
                ) : (
                  <svg viewBox={`0 0 ${8 * s + 4} 14`} fill="currentColor" aria-hidden="true" style={{ width: 8 * s + 4 }}>
                    {Array.from({ length: s }, (_, k) => (
                      <path key={k} d={`M${k * 8} 1 L${k * 8 + 10} 7 L${k * 8} 13Z`} />
                    ))}
                  </svg>
                )}
              </button>
            ))}
        </div>
      </div>

      <div className="live-bottom">
        {/* What's on now, the way the game shows a Sim's current action:
            a round bubble that fills as it goes, the name beside it */}
        <div
          className="now"
          style={{ "--c": cc, "--on": inkOn(cc), "--fill": cf } as React.CSSProperties}
          aria-live="polite"
        >
          <span className="now-bubble" aria-hidden="true">
            <b>{current.start}</b>
          </span>
          <div className="now-text">
            <small>{doneAll ? "That's a wrap. Dag dag!" : "Now"}</small>
            <b>{current.title}</b>
            <time>
              {current.start} to {current.end}
            </time>
            {current.note && <p>{current.note}</p>}
          </div>
        </div>

        {/* The whole afternoon as the action queue: a row of bubbles on one
            line that fills up as the party goes. Swipe along, tap to jump. */}
        <div className="queue">
          <p className="queue-head">{live ? "Following the real clock" : "Tap a session to jump there"}</p>
          <ol className="q" ref={queue}>
            {site.agenda.map((a, i) => {
              const s = toMinutes(a.start);
              const e = toMinutes(a.end);
              const f = Math.min(1, Math.max(0, (clock - s) / (e - s)));
              const state = i === nowIdx ? "now" : clock >= e ? "done" : "next";
              const c = EMOTION_COLOR[a.emotion];
              return (
                <li
                  key={a.start}
                  data-state={state}
                  style={{ "--c": c, "--on": inkOn(c), "--fill": state === "done" ? 1 : state === "now" ? f : 0 } as React.CSSProperties}
                >
                  <button type="button" className="q-item" onClick={() => jump(a.start)} aria-current={state === "now" ? "step" : undefined} aria-label={`${a.start}, ${a.title}`}>
                    <span className="q-bubble" aria-hidden="true">
                      {a.start}
                    </span>
                    <span className="q-title">
                      {a.short ?? a.title}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
