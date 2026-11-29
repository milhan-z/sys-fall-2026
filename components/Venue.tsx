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
  // Google's map pulls in about a megabyte of scripts and tiles, so a still
  // map shows first and the live map loads only when asked for.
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
                {/* The real streets around the venue (OpenStreetMap), shown at
                    reading size and centred on Tower 2, with the lot marked by a
                    plumbob the way the world map marks a household. */}
                <span className="lot-still" aria-hidden="true">
                  <img src="/art/venue-map.webp" alt="" width={1000} height={700} decoding="async" loading="lazy" />
                </span>
                <span className="lot-pin" aria-hidden="true">
                  <Plumbob size={34} speed={80} />
                </span>
                <small className="lot-credit">© OpenStreetMap contributors</small>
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
