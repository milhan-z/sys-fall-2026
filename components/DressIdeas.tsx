"use client";

import { useEffect, useRef, useState } from "react";
import { site } from "@/data/site";
import { pop } from "@/lib/sound";
import Plumbob from "./Plumbob";

/**
 * "Dress code ideas" beside the dress code. Opens a character select, like
 * picking a Sim to play: one look stands on the stage under a plumbob, the
 * row below picks another. Arrows, a swipe or the arrow keys step through,
 * and the ends wrap around. Looks come from site.event.dresscode.ideas;
 * each has a full-body cut-out (src) and a head-and-shoulders crop (-face.webp).
 */
export default function DressIdeas() {
  const looks = site.event.dresscode.ideas.filter((i): i is { src: string; caption?: string } => !!i.src);
  const dlg = useRef<HTMLDialogElement>(null);
  const picks = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [cur, setCur] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const fromBack = useRef(false);
  const n = looks.length;

  // The panel takes a step in the browser history so the phone's Back gesture closes it.
  useEffect(() => {
    if (!isOpen) return;
    const onPop = () => {
      if (!dlg.current?.open) return;
      fromBack.current = true;
      dlg.current.close();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [isOpen]);

  // Keep the picked face in view in the row.
  useEffect(() => {
    if (!isOpen) return;
    const row = picks.current;
    const el = row?.children[cur] as HTMLElement | undefined;
    if (!row || !el) return;
    const r = row.getBoundingClientRect();
    const b = el.getBoundingClientRect();
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    row.scrollBy({ left: b.left + b.width / 2 - (r.left + r.width / 2), behavior: calm ? "auto" : "smooth" });
  }, [cur, isOpen]);

  const show = () => {
    pop();
    dlg.current?.showModal();
    setIsOpen(true);
    document.documentElement.classList.add("has-modal");
    history.pushState({ sysLayer: "dress" }, "");
  };

  const go = (i: number, d: 1 | -1) => {
    if (!n) return;
    const next = (i + n) % n;
    if (next === cur) return;
    pop();
    setDir(d);
    setCur(next);
  };

  return (
    <>
      <button type="button" className="chip press save-date-btn" aria-haspopup="dialog" onClick={show}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 7.5a2 2 0 1 1 2-2M12 7.5v1.2L3.6 15.2a1.3 1.3 0 0 0 .8 2.3h15.2a1.3 1.3 0 0 0 .8-2.3L12 8.7" />
        </svg>
        Dress code ideas
      </button>

      <dialog
        ref={dlg}
        className="album-dialog dress-dialog"
        aria-labelledby="dress-ideas-title"
        onClose={() => {
          setIsOpen(false);
          if (!document.querySelector("dialog[open]")) document.documentElement.classList.remove("has-modal");
          if (fromBack.current) fromBack.current = false;
          else history.back();
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(cur + 1, 1);
          else if (e.key === "ArrowLeft") go(cur - 1, -1);
        }}
      >
        <div className="dress-stack" style={{ "--tint": "var(--sims-blue)" } as React.CSSProperties}>
          <span className="dress-layer" aria-hidden="true" />
          <div className="dialog album-sheet dress-sheet">
            <div className="album-head">
              <div>
                <h3 id="dress-ideas-title" className="dialog-title">
                  Dress code ideas
                </h3>
                <p className="dress-sub">{site.event.dresscode.title}</p>
              </div>
              <button className="round press" aria-label="Close" onClick={() => dlg.current?.close()}>
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M18.3 5.7 16.9 4.3 12 9.2 7.1 4.3 5.7 5.7l4.9 4.9-4.9 4.9 1.4 1.4 4.9-4.9 4.9 4.9 1.4-1.4-4.9-4.9z" />
                </svg>
              </button>
            </div>

            {n > 0 ? (
              <>
                <div
                  className="dress-stage"
                  data-dir={dir}
                  onPointerDown={(e) => {
                    swipe.current = { x: e.clientX, y: e.clientY };
                  }}
                  onPointerUp={(e) => {
                    const s = swipe.current;
                    swipe.current = null;
                    if (!s) return;
                    const dx = e.clientX - s.x;
                    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - s.y)) go(cur + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
                  }}
                  onPointerCancel={() => (swipe.current = null)}
                >
                  <span className="dress-floor" aria-hidden="true" />
                  {isOpen && <Plumbob className="dress-bob" size={22} speed={80} />}
                  {looks.map((l, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={l.src}
                      className="dress-sim"
                      data-on={i === cur}
                      src={l.src}
                      alt={i === cur ? (l.caption ?? `Outfit idea ${i + 1}`) : ""}
                      aria-hidden={i !== cur}
                      draggable={false}
                      decoding="async"
                    />
                  ))}
                  {n > 1 && (
                    <>
                      <button className="pager-btn dress-arrow is-prev press" aria-label="Previous look" onClick={() => go(cur - 1, -1)}>
                        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <path d="M14.7 5.3 16.1 6.7 10.8 12l5.3 5.3-1.4 1.4L8 12z" />
                        </svg>
                      </button>
                      <button className="pager-btn dress-arrow is-next press" aria-label="Next look" onClick={() => go(cur + 1, 1)}>
                        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <path d="M9.3 5.3 7.9 6.7 13.2 12l-5.3 5.3 1.4 1.4L16 12z" />
                        </svg>
                      </button>
                    </>
                  )}
                </div>

                <p className="dress-name" aria-live="polite">
                  <b>{looks[cur].caption ?? `Look ${cur + 1}`}</b>
                  <span>
                    {cur + 1} of {n}
                  </span>
                </p>

                <div className="dress-picks" ref={picks}>
                  {looks.map((l, i) => (
                    <button
                      key={l.src}
                      type="button"
                      className="dress-pick press"
                      aria-pressed={i === cur}
                      aria-label={l.caption ?? `Look ${i + 1}`}
                      onClick={() => go(i, i > cur ? 1 : -1)}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={l.src.replace(/\.webp$/, "-face.webp")} alt="" draggable={false} />
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <p className="album-note">Looks are on the way. Check back before the party.</p>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
