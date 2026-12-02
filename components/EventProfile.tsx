"use client";

import { useEffect, useState } from "react";
import { site } from "@/data/site";
import { jakartaNow } from "@/lib/calendar";
import DressIdeas from "./DressIdeas";
import Plumbob from "./Plumbob";
import SaveDate from "./SaveDate";
import SimsType from "./SimsType";
import { useInView } from "./useInView";

/** Calendar days between two "YYYY-MM-DD" dates. */
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

/** How far off the party is, in words, counted in calendar days in Surabaya. Shown under the date. */
function countdown(now: number) {
  const start = new Date(site.event.start).getTime();
  const end = new Date(site.event.end).getTime();
  if (now >= end) return "Thank you for coming";
  if (now >= start) return `Happening now on the ${site.venue.floor}`;
  const days = daysBetween(jakartaNow(new Date(now)).date, jakartaNow(new Date(start)).date);
  if (days <= 0) return `Today, doors open at ${site.agenda[0].start}`;
  return days === 1 ? "Tomorrow" : `In ${days} days`;
}

/** "Live band, gift exchange, games and certificates" */
function listOf(items: string[]) {
  const l = items.map((t, i) => (i === 0 ? t : t.charAt(0).toLowerCase() + t.slice(1)));
  return l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} and ${l[l.length - 1]}`;
}

export default function EventProfile() {
  const [ref, inView] = useInView<HTMLElement>();
  const [left, setLeft] = useState<string | null>(null);
  useEffect(() => {
    const tick = () => setLeft(countdown(Date.now()));
    tick();
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
  }, []);

  const e = site.event;

  return (
    <section ref={ref} id="details" className="scene cas" data-in={inView} aria-labelledby="details-title">
      <div className="scene-inner cas-grid">
        {/* The name tab from Create a Sim, docked to the top-left corner */}
        <h2 id="details-title" className="cas-tab">
          <span className="cas-tab-bob" aria-hidden="true">
            <Plumbob size={22} speed={70} bob={false} />
          </span>
          <SimsType k="invited" />
        </h2>

        {/* Laid out like the needs panel: white cells split by thin grey lines */}
        <dl className="cells">
          <div className="cell is-wide">
            <dt>Date</dt>
            <dd className="cell-lead cell-row">
              <span>
                {e.dateLabel}
                <small className="cell-when">{left ?? "\u00a0"}</small>
              </span>
              <SaveDate />
            </dd>
          </div>
          <div className="cell is-wide">
            <dt>Time, WIB (UTC+7)</dt>
            <dd>{e.timeLabel.replace(" WIB", "")}</dd>
          </div>
          <div className="cell is-wide">
            <dt>Dress code</dt>
            <dd className="cell-row">
              <span>
                {e.dresscode.title}
                <small className="cell-note">{e.dresscode.note}</small>
              </span>
              <DressIdeas />
            </dd>
          </div>
          <div className="cell is-wide">
            <dt>Place</dt>
            <dd className="cell-row">
              <span>{e.place}</span>
              <a className="cell-link" href={site.venue.mapsUrl} target="_blank" rel="noopener noreferrer">
                Directions
              </a>
            </dd>
          </div>
          <div className="cell is-wide">
            <dt>What&apos;s on</dt>
            <dd className="cell-plain">{listOf(e.traits.map((t) => t.label))}</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
