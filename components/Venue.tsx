"use client";

import { site } from "@/data/site";
import { pop } from "@/lib/sound";
import { useInView } from "./useInView";

export default function Venue() {
  const [ref, inView] = useInView<HTMLElement>();
  const v = site.venue;
  return (
    <section ref={ref} id="venue" className="scene build" data-in={inView} aria-labelledby="venue-title">
      <div className="scene-inner">
        <p className="scene-mode slide">
          <i aria-hidden="true" /> Build Mode
        </p>
        <h2 id="venue-title" className="scene-title slide" style={{ "--i": 1 } as React.CSSProperties}>
          Where to go
        </h2>

        <div className="build-grid">
          <div className="blueprint slide from-below" style={{ "--i": 2 } as React.CSSProperties}>
            <iframe title={`Map of ${v.name}`} src={v.mapEmbedUrl} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
          </div>

          <article className="lot-panel slide from-right" style={{ "--i": 3 } as React.CSSProperties}>
            <h3 className="lot-name">{v.name}</h3>
            <p className="lot-type">
              {v.neighborhood}
            </p>
            <dl className="lot-facts">
              <div>
                <dt>Lot type</dt>
                <dd>{v.lotType}</dd>
              </div>
              <div>
                <dt>Floor</dt>
                <dd>{v.floor}</dd>
              </div>
            </dl>
            <p className="lot-tip">Take the lift up to the 11th floor. Registration opens at {site.agenda[0].start}.</p>
            <a className="chip is-solid press" href={v.mapsUrl} target="_blank" rel="noopener noreferrer" onClick={() => pop()}>
              Open in Google Maps
            </a>
          </article>
        </div>
      </div>
    </section>
  );
}
