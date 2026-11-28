"use client";

import { useEffect, useState } from "react";
import { EMOTION_COLOR, site } from "@/data/site";
import { jakartaNow } from "@/lib/calendar";
import Glyph, { type GlyphName } from "./Glyph";
import { useInView } from "./useInView";

const DAY = 86_400_000;
const TRAIT_GLYPH: Record<string, GlyphName> = {
  "Live band": "music",
  "Gift exchange": "gift",
  Games: "dice",
  Certificates: "medal",
};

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
        <article className="sheet" aria-labelledby="details-title">
          <h2 id="details-title" className="sheet-title">
            {e.dateLabel}
          </h2>
          <dl className="facts">
            <div className="fact">
              <dt>Time</dt>
              <dd>{e.timeLabel}</dd>
            </div>
            <div className="fact">
              <dt>Place</dt>
              <dd>{e.place}</dd>
            </div>
            <div className="fact">
              <dt>Dress code</dt>
              <dd>{e.dresscode}</dd>
            </div>
          </dl>
          <div className="sheet-need">
            <div className="need">
              <span className="need-badge">
                <Glyph name="social" />
              </span>
              <span className="need-label">
                Social
                <span>{need?.label ?? " "}</span>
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
            </div>
            {need?.note && <p>{need.note}</p>}
          </div>
        </article>

        <div>
          <div className="aspiration">
            <span className="aspiration-icon">
              <Glyph name="star" />
            </span>
            <p>
              Aspiration
              <b>{e.aspiration}</b>
            </p>
          </div>

          <ul className="traits" aria-label="Traits">
            {e.traits.map((t) => (
              <li key={t.label} className="trait">
                <span className="hex" style={{ "--c": EMOTION_COLOR[t.emotion] } as React.CSSProperties}>
                  <Glyph name={TRAIT_GLYPH[t.label] ?? "star"} />
                </span>
                {t.label}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
