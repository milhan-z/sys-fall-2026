"use client";

import { useEffect, useId, useRef, useState } from "react";
import { googleCalendarUrl, ICS_PATH, inAppBrowser } from "@/lib/calendar";
import { pop } from "@/lib/sound";

/**
 * "Save the date", opened as a small interaction menu the way a Sim's pie
 * menu offers a short list of actions. Two choices only: Google Calendar, or
 * the .ics file that Apple Calendar and Outlook open. In Instagram or LINE the
 * file won't open, so the menu says to open the page in the browser first.
 */
export default function SaveDate({ tone = "light" }: { tone?: "light" | "dark" }) {
  const [open, setOpen] = useState(false);
  const [inApp, setInApp] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => setInApp(inAppBrowser()), []);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        btn.current?.focus();
      }
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    box.current?.querySelector<HTMLElement>("a")?.focus();
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  return (
    <div className={`save-date is-${tone}`} ref={box}>
      <button
        ref={btn}
        type="button"
        className="chip press save-date-btn"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => {
          pop();
          setOpen((o) => !o);
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
          <path d="M3.5 10h17M8 3v4M16 3v4" />
        </svg>
        Save the date
      </button>
      <div id={id} className={open ? "pie is-open" : "pie"} hidden={!open}>
        <a className="pie-item" href={googleCalendarUrl()} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}>
          Google Calendar
        </a>
        <a className="pie-item" href={ICS_PATH} download="see-you-soon-fall-2026.ics" onClick={() => setOpen(false)}>
          Apple Calendar or Outlook
        </a>
        {inApp && <p className="pie-hint">Calendar not opening? Open this page in your browser first, from the ••• menu.</p>}
      </div>
    </div>
  );
}
