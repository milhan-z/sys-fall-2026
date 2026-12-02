"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { site } from "@/data/site";
import { pop } from "@/lib/sound";
import SimsType from "./SimsType";
import type { UiTypeKey } from "@/data/ui-type";
import { useInView } from "./useInView";

type Album = (typeof site.memories.albums)[number];

/** An album without a cover photo borrows the flashback slide's art: the plate, with the Sims on top. */
function coverFor(id: string) {
  const s = site.slides.find((sl) => sl.id === id);
  return { bg: s?.bg ?? null, chars: s?.chars ?? null };
}

export default function Memories() {
  const albums = site.memories.albums as readonly Album[];
  const dlg = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<Album | null>(null);
  const [ref, inView] = useInView<HTMLElement>();

  const viewer = useRef<HTMLDialogElement>(null);
  const vtrack = useRef<HTMLDivElement>(null);
  const [photo, setPhoto] = useState<number | null>(null);
  const shots = open?.photos.filter((p): p is { src: string; caption?: string } => !!p.src) ?? [];

  // Each open layer (the album, then a photo) takes a step in the browser
  // history, so the phone's Back gesture closes it instead of leaving the page.
  const layers = useRef(0);
  const skipPops = useRef(0);
  const closingFromBack = useRef(false);
  const pushLayer = () => {
    layers.current += 1;
    document.documentElement.classList.add("has-modal");
    history.pushState({ sysLayer: layers.current }, "");
  };
  const dropLayer = useCallback(() => {
    layers.current = Math.max(0, layers.current - 1);
    if (!layers.current) document.documentElement.classList.remove("has-modal");
    if (closingFromBack.current) closingFromBack.current = false;
    else {
      skipPops.current += 1;
      history.back();
    }
  }, []);
  useEffect(() => {
    const onPop = () => {
      if (skipPops.current) {
        skipPops.current -= 1;
        return;
      }
      const top = viewer.current?.open ? viewer.current : dlg.current?.open ? dlg.current : null;
      if (!top) return;
      closingFromBack.current = true;
      top.close();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const show = (a: Album) => {
    pop();
    setOpen(a);
    dlg.current?.showModal();
    pushLayer();
  };

  const showPhoto = (i: number) => {
    pop();
    setPhoto(i);
    viewer.current?.showModal();
    pushLayer();
    requestAnimationFrame(() => {
      const t = vtrack.current;
      if (t) t.scrollTo({ left: i * t.clientWidth, behavior: "instant" as ScrollBehavior });
    });
  };
  const stepPhoto = (d: 1 | -1) => {
    const t = vtrack.current;
    if (!t || photo === null) return;
    const n = Math.min(shots.length - 1, Math.max(0, photo + d));
    if (n === photo) return;
    pop();
    t.scrollTo({ left: n * t.clientWidth, behavior: "smooth" });
  };
  const onPhotoScroll = () => {
    const t = vtrack.current;
    if (t) setPhoto(Math.round(t.scrollLeft / t.clientWidth));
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
        <p className="gallery-lede">
          {albums.some((a) => a.photos.some((p) => p.src))
            ? "One album for every event this semester. Tap one to look inside."
            : "One album for every event this semester. The photos go up before the party."}
        </p>

        {/* The albums, as the main menu's event cards */}
        <div className="albums" ref={track} onScroll={onScroll} role="group" aria-roledescription="carousel" aria-label="Albums">
          {albums.map((a, i) => {
            const c = coverFor(a.id);
            const filled = a.photos.filter((p) => p.src).length;
            return (
              <button
                key={a.id}
                className="album"
                onClick={() => show(a)}
                aria-label={`${a.title} album, ${i + 1} of ${albums.length}${filled ? `, ${filled} ${filled === 1 ? "photo" : "photos"}` : ""}`}
              >
                <span className="album-cover" aria-hidden="true">
                  {a.cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      className="album-photo"
                      src={a.cover}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      style={{ objectPosition: a.coverPos }}
                    />
                  ) : (
                    <>
                      {c.bg && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img className="album-bg" src={c.bg.replace(/\.webp$/, "-card.webp")} alt="" loading="lazy" decoding="async" />
                      )}
                      {c.chars && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img className="album-chars" src={c.chars} alt="" loading="lazy" decoding="async" />
                      )}
                    </>
                  )}
                </span>
                <span className="album-body">
                  {filled > 0 && (
                    <span className="album-tags">
                      <span className="tag">
                        {filled} {filled === 1 ? "photo" : "photos"}
                      </span>
                    </span>
                  )}
                  <SimsType k={a.id as UiTypeKey} className="album-title" />
                </span>
              </button>
            );
          })}
        </div>

        <div className="pager">
          <button className="pager-btn press" aria-label="Previous album" onClick={() => step(-1)} disabled={page <= 0}>
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M14.7 5.3 16.1 6.7 10.8 12l5.3 5.3-1.4 1.4L8 12z" />
            </svg>
          </button>
          <span className="pager-pill" aria-live="polite">
            <span className="sr-only">
              Album {page + 1} of {albums.length}
            </span>
            {albums.map((a, i) => (
              <i key={a.id} data-on={i === page} aria-hidden="true" />
            ))}
          </span>
          <button className="pager-btn press" aria-label="Next album" onClick={() => step(1)} disabled={page >= albums.length - 1}>
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M9.3 5.3 7.9 6.7 13.2 12l-5.3 5.3 1.4 1.4L16 12z" />
            </svg>
          </button>
        </div>

        <a className="slant gallery-cta" href="#rsvp" onClick={() => pop("confirm")}>
          <SimsType k="photo" />
        </a>
      </div>

      <dialog
        ref={dlg}
        className="album-dialog"
        aria-label={open ? `${open.title} album` : undefined}
        onClose={() => {
          setOpen(null);
          dropLayer();
        }}
        onClick={(e) => {
          // a tap on the dimmed backdrop closes the album
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        {open && (
          <div className="dialog album-sheet" style={{ "--tint": open.tint } as React.CSSProperties}>
            <div className="album-head">
              <h3 className="dialog-title">{open.title}</h3>
              <button className="round press" aria-label="Close" onClick={() => dlg.current?.close()}>
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M18.3 5.7 16.9 4.3 12 9.2 7.1 4.3 5.7 5.7l4.9 4.9-4.9 4.9 1.4 1.4 4.9-4.9 4.9 4.9 1.4-1.4-4.9-4.9z" />
                </svg>
              </button>
            </div>
            <div className="album-photos">
              {open.photos.map((p, i) => (
                <figure key={p.src ?? `${open.id}-${i}`} className={p.src ? "snap" : "snap is-empty"}>
                  {p.src ? (
                    <button
                      className="snap-open"
                      onClick={() => showPhoto(shots.findIndex((s) => s.src === p.src))}
                      aria-label={`Open photo: ${p.caption ?? `${i + 1} of ${open.photos.length}`}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.src.replace(/\.webp$/, "-sm.webp")} alt="" loading="lazy" />
                    </button>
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
            {shots.length < open.photos.length && (
              <p className="album-note">We&apos;re still collecting photos from this one. They&apos;ll be up before the party.</p>
            )}
          </div>
        )}
      </dialog>

      {/* One photo at a time, full screen: swipe or use the arrows, tap outside the photo or X to go back to the album. */}
      <dialog
        ref={viewer}
        className="photo-viewer"
        aria-label={open ? `${open.title} photos` : "Photos"}
        onClose={() => {
          setPhoto(null);
          dropLayer();
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") stepPhoto(1);
          if (e.key === "ArrowLeft") stepPhoto(-1);
        }}
      >
        <div className="viewer-bar">
          <p className="viewer-count" aria-live="polite">
            {photo !== null && shots.length ? `${photo + 1} of ${shots.length}` : ""}
          </p>
          <button className="round press" aria-label="Back to the album" onClick={() => viewer.current?.close()} autoFocus>
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M18.3 5.7 16.9 4.3 12 9.2 7.1 4.3 5.7 5.7l4.9 4.9-4.9 4.9 1.4 1.4 4.9-4.9 4.9 4.9 1.4-1.4-4.9-4.9z" />
            </svg>
          </button>
        </div>
        <div className="viewer-track" ref={vtrack} onScroll={onPhotoScroll}>
          {shots.map((p, i) => (
            <figure
              key={p.src}
              className="viewer-slide"
              onClick={(e) => {
                if (e.target === e.currentTarget) viewer.current?.close();
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.src} alt={p.caption ?? ""} loading={Math.abs(i - (photo ?? 0)) <= 1 ? "eager" : "lazy"} />
              {p.caption && <figcaption>{p.caption}</figcaption>}
            </figure>
          ))}
        </div>
        {shots.length > 1 && (
          <>
            <button className="viewer-arrow is-prev press" aria-label="Previous photo" onClick={() => stepPhoto(-1)} disabled={!photo}>
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M14.7 5.3 16.1 6.7 10.8 12l5.3 5.3-1.4 1.4L8 12z" />
              </svg>
            </button>
            <button
              className="viewer-arrow is-next press"
              aria-label="Next photo"
              onClick={() => stepPhoto(1)}
              disabled={photo === shots.length - 1}
            >
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M9.3 5.3 7.9 6.7 13.2 12l-5.3 5.3 1.4 1.4L16 12z" />
              </svg>
            </button>
          </>
        )}
      </dialog>
    </section>
  );
}
