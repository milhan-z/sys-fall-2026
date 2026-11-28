"use client";

import { useRef, useState } from "react";
import { site } from "@/data/site";
import { pop } from "@/lib/sound";
import SimsType from "./SimsType";
import type { UiTypeKey } from "@/data/ui-type";
import { useInView } from "./useInView";

type Album = (typeof site.memories.albums)[number];

/** The album's cover borrows the flashback slide's art: the plate, with the Sims on top. */
function coverFor(id: string) {
  const s = site.slides.find((sl) => sl.id === id);
  return { bg: s?.bg ?? null, chars: s?.chars ?? null };
}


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

  const track = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(0);
  const step = (d: 1 | -1) => {
    const t = track.current;
    const card = t?.querySelector<HTMLElement>(".album");
    if (!t || !card) return;
    pop();
    t.scrollBy({ left: d * (card.offsetWidth + 12), behavior: "smooth" });
  };
  const onScroll = () => {
    const t = track.current;
    const card = t?.querySelector<HTMLElement>(".album");
    if (!t || !card) return;
    setPage(Math.round(t.scrollLeft / (card.offsetWidth + 12)));
  };

  return (
    <section ref={ref} id="memories" className="scene gallery" data-in={inView} aria-labelledby="memories-title">
      <div className="scene-inner">
        <h2 id="memories-title" className="scene-head">
          <SimsType k="memories" />
        </h2>
        <p className="gallery-lede">One album for every flashback this semester.</p>

        {/* The albums, as the main menu's event cards */}
        <div className="albums" ref={track} onScroll={onScroll}>
          {albums.map((a) => {
            const c = coverFor(a.id);
            const filled = a.photos.filter((p) => p.src).length;
            return (
              <button key={a.id} className="album" onClick={() => show(a)}>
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
                <span className="album-body">
                  <span className="album-tags">
                    <span className="tag">Flashback</span>
                    <span className="tag">{filled ? `${filled} photos` : "Photos soon"}</span>
                  </span>
                  <SimsType k={a.id as UiTypeKey} className="album-title" />
                </span>
              </button>
            );
          })}
        </div>

        <div className="pager">
          <button className="pager-btn press" aria-label="Previous album" onClick={() => step(-1)} disabled={page <= 0}>
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14.7 5.3 16.1 6.7 10.8 12l5.3 5.3-1.4 1.4L8 12z" /></svg>
          </button>
          <span className="pager-pill" aria-hidden="true">
            {albums.map((a, i) => (
              <i key={a.id} data-on={i === page} />
            ))}
          </span>
          <button className="pager-btn press" aria-label="Next album" onClick={() => step(1)} disabled={page >= albums.length - 1}>
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9.3 5.3 7.9 6.7 13.2 12l-5.3 5.3 1.4 1.4L16 12z" /></svg>
          </button>
        </div>

        <a className="slant gallery-cta" href="#rsvp" onClick={() => pop("confirm")}>
          <SimsType k="photo" />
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
