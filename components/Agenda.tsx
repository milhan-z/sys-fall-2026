"use client";

import { useEffect, useState } from "react";
import { site, type AgendaItem } from "@/data/site";
import { jakartaNow, toMinutes } from "@/lib/calendar";
import SimsType from "./SimsType";
import { useInView } from "./useInView";

const FIRST = toMinutes(site.agenda[0].start);
const LAST = toMinutes(site.agenda[site.agenda.length - 1].end);
const DAY = site.event.start.slice(0, 10);

type Phase = "before" | "day" | "after";

/** Where the afternoon stands. Before the day nothing is marked; on the day the
 *  list follows the real clock in Jakarta; afterwards everything is done.
 *  `?at=14:05` previews the day at that time, so the committee can check it. */
function readClock(): { phase: Phase; minutes: number } {
  const at = new URLSearchParams(window.location.search).get("at");
  if (at && /^\d{1,2}:\d{2}$/.test(at)) return { phase: "day", minutes: toMinutes(at) };
  const { date, minutes } = jakartaNow();
  if (date < DAY) return { phase: "before", minutes };
  if (date > DAY) return { phase: "after", minutes };
  return { phase: "day", minutes };
}

function stateOf(a: AgendaItem, phase: Phase, now: number) {
  if (phase === "before") return "next";
  if (phase === "after") return "done";
  const s = toMinutes(a.start);
  const e = toMinutes(a.end);
  if (now >= e) return "done";
  if (now >= s) return "now";
  return "next";
}

const PARTS = ["Arriving", "The programme", "Wrapping up"] as const;

export default function Agenda() {
  const [ref, inView] = useInView<HTMLElement>(0.25);
  const [clock, setClock] = useState<{ phase: Phase; minutes: number } | null>(null);

  useEffect(() => {
    const tick = () => setClock(readClock());
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, []);

  const phase = clock?.phase ?? "before";
  const now = clock?.minutes ?? 0;
  const running = phase === "day" && now >= FIRST && now < LAST;
  const over = phase === "after" || (phase === "day" && now >= LAST);
  const share = Math.min(1, Math.max(0, (now - FIRST) / (LAST - FIRST)));

  const status = over ? "That's a wrap" : running ? "Happening now" : phase === "day" ? "Today" : null;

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
      </div>

      {/* The whole afternoon on one card, the way the game lists an event's
          goals: what's done gets a tick, what's on now sits in a green box. */}
      <div className="plan">
        <div className="plan-head">
          <p>
            <b>{site.event.dateLabel.replace(/ \d{4}$/, "")}</b>
            <span>
              {site.agenda[0].start} to {site.agenda[site.agenda.length - 1].end} WIB
            </span>
          </p>
          {status && <span className={`plan-status${running ? " is-live" : ""}`}>{status}</span>}
          {running && (
            <span
              className="plan-bar"
              role="progressbar"
              aria-label="How far into the afternoon"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(share * 100)}
            >
              <span style={{ width: `${share * 100}%` }} />
            </span>
          )}
        </div>

        {PARTS.map((part) => (
          <div className="plan-part" key={part}>
            <h3>{part}</h3>
            <ol>
              {site.agenda
                .filter((a) => a.part === part)
                .map((a) => {
                  const st = stateOf(a, phase, now);
                  return (
                    <li key={a.start} data-state={st} aria-current={st === "now" ? "time" : undefined}>
                      <time aria-label={`${a.start} to ${a.end}`}>
                        {a.start}–{a.end}
                      </time>
                      <span className="plan-what">
                        <b>{a.title}</b>
                        {a.note && <small>{a.note}</small>}
                      </span>
                      {st === "now" && <span className="plan-tag">Now</span>}
                      {st === "done" && (
                        <svg className="plan-tick" viewBox="0 0 16 16" role="img" aria-label="Done">
                          <path
                            d="M3.5 8.5l3 3 6-7"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      )}
                    </li>
                  );
                })}
            </ol>
          </div>
        ))}

        <p className="plan-foot">
          {over
            ? "Thank you for coming."
            : phase === "day"
              ? "Following the real clock in Surabaya."
              : "On the day, this list follows the real clock."}
        </p>
      </div>
    </section>
  );
}
