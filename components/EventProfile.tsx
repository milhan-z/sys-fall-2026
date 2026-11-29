"use client";

import { useEffect, useState } from "react";
import { site } from "@/data/site";
import { jakartaNow } from "@/lib/calendar";
import Glyph from "./Glyph";
import Plumbob from "./Plumbob";
import SaveDate from "./SaveDate";
import SimsType from "./SimsType";
import { useInView } from "./useInView";

const DAY = 86_400_000;

function socialNeed(now: number) {
  const start = new Date(site.event.start).getTime();
  const end = new Date(site.event.end).getTime();
  const days = Math.ceil((start - now) / DAY);
  if (now >= end) return { fill: 1, label: "Fully satisfied", note: "Thank you for coming. See you soon, for real." };
  if (now >= start) return { fill: 1, label: "Party time", note: "It's happening right now on the 11th floor." };
  const today = jakartaNow(new Date(now)).date === jakartaNow(new Date(start)).date;
  if (today) return { fill: 0.96, label: "Today", note: "Party starts at 12:30. Bring your buddy." };
  const fill = Math.max(0.08, Math.min(0.92, 1 - days / 45));
  return { fill, label: days === 1 ? "1 day to go" : `${days} days to go`, note: "" };
}

const needColor = (f: number) => (f < 0.34 ? "var(--need-orange)" : f < 0.67 ? "var(--need-yellow)" : "var(--need-green)");

export default function EventProfile() {
  const [ref, inView] = useInView<HTMLElement>();
  const [need, setNeed] = useState<ReturnType<typeof socialNeed> | null>(null);
  useEffect(() => {
    const tick = () => setNeed(socialNeed(Date.now()));
    tick();
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
  }, []);

  const e = site.event;
  const fill = inView ? (need?.fill ?? 0) : 0;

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
              <span>{e.dateLabel}</span>
              <SaveDate />
            </dd>
          </div>
          <div className="cell">
            <dt>Time, WIB (UTC+7)</dt>
            <dd>{e.timeLabel.replace(" WIB", "")}</dd>
          </div>
          <div className="cell">
            <dt>Dress code</dt>
            <dd>{e.dresscode}</dd>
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
          <div className="cell is-wide cell-need">
            <dt>Social</dt>
            <dd>
              <span className="need-bar" style={{ "--c": needColor(need?.fill ?? 0) } as React.CSSProperties}>
                <span className="need-badge" aria-hidden="true">
                  <Glyph name="social" />
                </span>
                <span
                  className="capsule"
                  role="meter"
                  aria-label="Days until the party"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round((need?.fill ?? 0) * 100)}
                  aria-valuetext={need?.label}
                >
                  <i style={{ "--fill": fill, "--c": needColor(need?.fill ?? 0) } as React.CSSProperties} />
                </span>
              </span>
              <span className="need-count">{need?.label ?? " "}</span>
              {need?.note && <span className="need-note">{need.note}</span>}
            </dd>
          </div>
        </dl>

        <div className="aspiration">
          <span className="asp-hex" aria-hidden="true">
            <Glyph name="star" />
          </span>
          <div>
            <SimsType k="aspiration" className="cas-label" />
            <p>{e.aspiration}</p>
          </div>
        </div>

        <div className="traits">
          <SimsType k="traits" className="cas-label" />
          <ul>
            {e.traits.map((t) => (
              <li key={t.label} className="tag">
                {t.label}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
