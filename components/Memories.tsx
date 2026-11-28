"use client";

import { useRef, useState } from "react";
import { site } from "@/data/site";
import { pop } from "@/lib/sound";
import { useInView } from "./useInView";

type Album = (typeof site.memories.albums)[number];

/** The album's cover borrows the flashback slide's art: the plate, with the Sims on top. */
function coverFor(id: string) {
  const s = site.slides.find((sl) => sl.id === id);
  return { bg: s?.bg ?? null, chars: s?.chars ?? null };
}

const TILT = [-2, 1.5, -1, 2, -1.5];

export default function Memories() {
  const albums = site.memories.albums as readonly Album[];
  const dlg = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<Album | null>(null);
  const [ref, inView] = useInView<HTMLElement>();

  const show = (a: Album) => {
    pop();
    setOpen(a);
    dlg.current?.showModal();
  };

  return (
    <section ref={ref} id="memories" className="scene gallery" data-in={inView} aria-labelledby="memories-title">
      <div className="scene-inner">
        <p className="scene-mode slide">
          <i aria-hidden="true" /> Gallery
        </p>
        <h2 id="memories-title" className="scene-title slide" style={{ "--i": 1 } as React.CSSProperties}>
          Memories
        </h2>
        <p className="gallery-lede slide" style={{ "--i": 2 } as React.CSSProperties}>
          One album for every flashback this semester.
        </p>

        <div className="albums slide from-below" style={{ "--i": 3 } as React.CSSProperties}>
          {albums.map((a, i) => {
            const c = coverFor(a.id);
            const filled = a.photos.filter((p) => p.src).length;
            return (
              <button
                key={a.id}
                className="album press"
                style={{ "--tint": a.tint, "--r": `${TILT[i % TILT.length]}deg` } as React.CSSProperties}
                onClick={() => show(a)}
              >
                <span className="album-cover" aria-hidden="true">
                  {c.bg && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className="album-bg" src={c.bg} alt="" loading="lazy" />
                  )}
                  {c.chars && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className="album-chars" src={c.chars} alt="" loading="lazy" />
                  )}
                </span>
                <span className="album-label">
                  <b>{a.title}</b>
                  <small>{filled ? `${filled} photos` : "Photos coming soon"}</small>
                </span>
              </button>
            );
          })}
        </div>

        <a className="chip is-solid press gallery-cta slide" style={{ "--i": 4 } as React.CSSProperties} href="#rsvp" onClick={() => pop()}>
          Send your favorite photo with your RSVP
        </a>
      </div>

      <dialog ref={dlg} className="album-dialog" onClose={() => setOpen(null)} aria-label={open?.title}>
        {open && (
          <div className="dialog album-sheet" style={{ "--tint": open.tint } as React.CSSProperties}>
            <div className="album-head">
              <h3 className="dialog-title">{open.title}</h3>
              <button className="round press" aria-label="Close" onClick={() => dlg.current?.close()}>
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.3 5.7 16.9 4.3 12 9.2 7.1 4.3 5.7 5.7l4.9 4.9-4.9 4.9 1.4 1.4 4.9-4.9 4.9 4.9 1.4-1.4-4.9-4.9z" /></svg>
              </button>
            </div>
            <div className="album-photos">
              {open.photos.map((p, i) => (
                <figure key={p.src ?? `${open.id}-${i}`} className={p.src ? "snap" : "snap is-empty"}>
                  {p.src ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.src} alt={p.caption ?? ""} loading="lazy" />
                  ) : (
                    <span className="snap-empty" aria-hidden="true">
                      <svg viewBox="0 0 40 64">
                        <path d="M20 2 L34 24 L20 62 L6 24 Z M6 24 H34 M20 2 L14 24 L20 62 L26 24 Z" />
                      </svg>
                    </span>
                  )}
                  {p.caption && <figcaption>{p.caption}</figcaption>}
                </figure>
              ))}
            </div>
            <p className="album-note">Photos are still being collected. They&apos;ll show up here before the party.</p>
          </div>
        )}
      </dialog>
    </section>
  );
}
