"use client";

import { site } from "@/data/site";
import { pop } from "@/lib/sound";
import SimsType from "./SimsType";
import { useInView } from "./useInView";

export default function Venue() {
  const [ref, inView] = useInView<HTMLElement>();
  const v = site.venue;
  return (
    <section ref={ref} id="venue" className="scene build" data-in={inView} aria-labelledby="venue-title">
      <div className="scene-inner">
        <h2 id="venue-title" className="scene-head">
          <SimsType k="venue" />
        </h2>

        <div className="build-grid">
          <div className="blueprint">
            <iframe title={`Map of ${v.name}`} src={v.mapEmbedUrl} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
          </div>

          {/* Lot info, cut like the main menu's cards: one corner square, the rest rounded */}
          <article className="lot-panel">
            <p className="lot-tags">
              <span className="tag">{v.lotType} lot</span>
              <span className="tag">{v.floor}</span>
            </p>
            <h3 className="lot-name">{v.name}</h3>
            <p className="lot-tip">
              {v.neighborhood}. Take the lift to the {v.floor}. Registration opens at {site.agenda[0].start}.
            </p>
            <a className="slant lot-go" href={v.mapsUrl} target="_blank" rel="noopener noreferrer" onClick={() => pop()}>
              <SimsType k="maps" />
            </a>
          </article>
        </div>
      </div>
    </section>
  );
}
