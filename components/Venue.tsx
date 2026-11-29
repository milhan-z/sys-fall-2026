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
                <svg className="hood" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                  <path className="hood-park" d="M-10 196c40-14 84-6 112 10s46 52 18 80-110 26-140 8z" />
                  <path className="hood-park" d="M300 -10c30 18 70 22 110 12v86c-40 10-90-2-112-28s-20-56 2-70z" />
                  <path className="hood-river" d="M-20 206c70 6 120-14 180-8s110 34 170 30 70-10 90-14" />
                  <path className="hood-road" d="M-20 92h440M-20 276h440M96 -20v340M286 -20v340" />
                  <path className="hood-lane" d="M96 150c26 0 40 0 68 0M286 60c-30 0-50 20-60 32" />
                  <rect className="hood-block" x="18" y="22" width="58" height="50" rx="6" />
                  <rect className="hood-block" x="116" y="20" width="72" height="54" rx="6" />
                  <rect className="hood-block" x="306" y="110" width="76" height="40" rx="6" />
                  <rect className="hood-block" x="306" y="230" width="80" height="34" rx="6" />
                  <rect className="hood-lot" x="164" y="128" width="72" height="44" rx="8" />
                </svg>
                <span className="hood-pin">
                  <Plumbob size={26} speed={80} />
                </span>
                <span className="hood-label">
                  <b>{v.name}</b>
                  <small>{v.neighborhood.split(",")[0]}</small>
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
