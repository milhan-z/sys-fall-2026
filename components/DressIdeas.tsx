"use client";

import { useEffect, useRef, useState } from "react";
import { site } from "@/data/site";
import { pop } from "@/lib/sound";

/**
 * "Dress code ideas" beside the dress code. Opens a layered panel, like a
 * Create a Sim outfit picker, with the pictures from site.event.dresscode.ideas.
 * Entries without a picture show as empty frames until the committee fills them.
 */
export default function DressIdeas() {
  const ideas = site.event.dresscode.ideas;
  const dlg = useRef<HTMLDialogElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const fromBack = useRef(false);
  const filled = ideas.filter((i) => i.src).length;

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

  const show = () => {
    pop();
    dlg.current?.showModal();
    setIsOpen(true);
    document.documentElement.classList.add("has-modal");
    history.pushState({ sysLayer: "dress" }, "");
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
            <div className="album-photos dress-photos">
              {ideas.map((p, i) => (
                <figure key={p.src ?? `idea-${i}`} className={p.src ? "snap" : "snap is-empty"}>
                  {p.src ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.src} alt={p.caption ?? `Outfit idea ${i + 1}`} loading="lazy" />
                  ) : (
                    <span className="snap-empty" aria-hidden="true">
                      <svg viewBox="0 0 24 24">
                        <path d="M12 7.5a2 2 0 1 1 2-2M12 7.5v1.2L3.6 15.2a1.3 1.3 0 0 0 .8 2.3h15.2a1.3 1.3 0 0 0 .8-2.3L12 8.7" />
                      </svg>
                    </span>
                  )}
                  {p.caption && <figcaption>{p.caption}</figcaption>}
                </figure>
              ))}
            </div>
            {filled < ideas.length && <p className="album-note">More looks are on the way. Check back before the party.</p>}
          </div>
        </div>
      </dialog>
    </>
  );
}
