"use client";

import { useState } from "react";
import { site } from "@/data/site";
import { pop } from "@/lib/sound";
import Plumbob from "./Plumbob";
import SimsType from "./SimsType";
import { useInView } from "./useInView";

export default function Venue() {
  const [ref, inView] = useInView<HTMLElement>();
  const v = site.venue;
  // Google's map pulls in about a megabyte of scripts and tiles, so a drawn
  // plan shows first and the live map loads only when asked for.
  const [showMap, setShowMap] = useState(false);
  return (
    <section ref={ref} id="venue" className="scene build" data-in={inView} aria-labelledby="venue-title">
      <div className="scene-inner">
        <h2 id="venue-title" className="scene-head">
          <SimsType k="venue" />
        </h2>

        <div className="build-grid">
          <div className={showMap ? "blueprint is-map" : "blueprint"}>
            {showMap ? (
              <iframe title={`Map of ${v.name}`} src={v.mapEmbedUrl} referrerPolicy="no-referrer-when-downgrade" />
            ) : (
              <>
                {/* The neighbourhood view: a drawn plan of the campus around the lot,
                    with the lot marked the way the world map marks a household. */}
<svg className="hood" viewBox="0 0 400 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                  <path className="hood-park" d="M-10 330c44-16 90-6 118 12s40 60 10 92-108 30-138 10z" />
                  <path className="hood-park" d="M300 -10c30 22 70 26 110 14v120c-40 12-92 0-114-32s-18-74 4-102z" />
                  <rect className="hood-field" x="300" y="372" width="84" height="120" rx="10" />
                  <path className="hood-field-line" d="M300 432h84M342 372v120" />
                  <path className="hood-river" d="M-20 352c70 8 124-16 184-8s108 36 168 32 70-10 90-14" />
                  <path className="hood-road" d="M-20 196h440M-20 470h440M96 -20v560M286 -20v560" />
                  <path className="hood-lane" d="M96 260h68M286 120c-30 0-50 40-60 76" />
                  <rect className="hood-block" x="16" y="30" width="62" height="56" rx="6" />
                  <rect className="hood-block" x="16" y="108" width="62" height="70" rx="6" />
                  <rect className="hood-block" x="116" y="26" width="76" height="62" rx="6" />
                  <rect className="hood-block" x="116" y="108" width="150" height="70" rx="6" />
                  <rect className="hood-block" x="306" y="214" width="78" height="46" rx="6" />
                  <rect className="hood-block" x="306" y="276" width="78" height="40" rx="6" />
                  <rect className="hood-block" x="16" y="214" width="62" height="70" rx="6" />
                  <rect className="hood-block" x="116" y="400" width="150" height="54" rx="6" />
                  <rect className="hood-lot" x="160" y="232" width="80" height="56" rx="8" />
                  <rect className="hood-tower" x="182" y="244" width="36" height="32" rx="4" />
                </svg>
                <span className="hood-pin">
                  <Plumbob size={40} speed={80} />
                </span>
                <button
                  type="button"
                  className="chip press lot-map-btn"
                  onClick={() => {
                    pop();
                    setShowMap(true);
                  }}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" />
                    <circle cx="12" cy="10" r="2.4" />
                  </svg>
                  Show the map here
                </button>
              </>
            )}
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
