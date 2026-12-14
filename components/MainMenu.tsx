"use client";

import { useEffect, useRef, useState } from "react";
import { site } from "@/data/site";
import { pop } from "@/lib/sound";
import Plumbob from "./Plumbob";
import { useExperience } from "./Experience";

const TABS = [
  { href: "#details", label: "Details" },
  { href: "#rundown", label: "Rundown" },
  { href: "#venue", label: "Venue" },
  { href: "#rsvp", label: "RSVP" },
];

/** A wireframe plumbob hanging from the lighting rig, like the ones above the menu stage. */
function HangingBob({ x, drop, size, delay }: { x: string; drop: number; size: number; delay: number }) {
  return (
    <span className="rig-bob" style={{ "--x": x, "--drop": `${drop}px`, "--s": `${size}px`, "--d": `${delay}s` } as React.CSSProperties}>
      <svg viewBox="0 0 40 64" aria-hidden="true">
        <path d="M20 2 L34 24 L20 62 L6 24 Z M6 24 H34 M20 2 L14 24 L20 62 L26 24 Z" />
      </svg>
    </span>
  );
}

/** A handful of drifting bits for the scene's mood: confetti, lantern glow or dust. */
function Particles({ kind }: { kind: "confetti" | "glow" | "dust" | "sparkle" }) {
  // fixed positions so server and client render the same thing
  const spots = [
    [6, 0.0],
    [17, 2.6],
    [28, 1.1],
    [39, 3.4],
    [51, 0.6],
    [62, 2.1],
    [73, 3.9],
    [84, 1.5],
    [93, 2.9],
    [11, 4.6],
    [46, 4.2],
    [79, 0.3],
  ];
  return (
    <div className={`fx fx-${kind}`}>
      {spots.map(([x, d], i) => (
        <i key={i} style={{ "--x": `${x}%`, "--d": `${-d}s`, "--k": i % 4 } as React.CSSProperties} />
      ))}
    </div>
  );
}

/**
 * The main menu after Play: the farewell stage, the title in the game's own
 * lettering, and the way in. The flashbacks play on the loading screen before it.
 */
export default function MainMenu() {
  const { rsvpName, rsvpGoing, guest, entered } = useExperience();
  const e = site.event;
  const s = site.slides[0];
  const root = useRef<HTMLElement>(null);
  const lockup = useRef<HTMLDivElement>(null);
  const foot = useRef<HTMLDivElement>(null);
  // "play" while the title drops in after the guest presses Play, then "done"
  const [intro, setIntro] = useState<"wait" | "play" | "done">("wait");

  useEffect(() => {
    if (!entered || intro !== "wait") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setIntro("done");
      return;
    }
    setIntro("play");
    const id = window.setTimeout(() => setIntro("done"), 1900);
    return () => window.clearTimeout(id);
  }, [entered, intro]);

  // Lay the Sims out between the title and the buttons, whatever the phone:
  // their heads start just under the pill and stay clear of the buttons.
  useEffect(() => {
    const menu = root.current;
    if (!menu) return;
    const fit = () => {
      const m = menu.getBoundingClientRect();
      const l = lockup.current?.getBoundingClientRect();
      const f = foot.current?.getBoundingClientRect();
      if (!l || !f) return;
      const top = l.bottom - m.top + 2;
      const footTop = f.top - m.top - 8;
      const room = Math.max(120, footTop - top);
      // stage framing: a 3:2 full-body group standing on the ring
      const stage = Math.min(m.width, 640, (room + 16) * 1.5);
      menu.style.setProperty("--chars-top", `${Math.round(top)}px`);
      menu.style.setProperty("--stage-w", `${Math.round(stage)}px`);
      menu.style.setProperty("--foot-h", `${Math.round(m.height - (f.top - m.top))}px`);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(menu);
    if (lockup.current) ro.observe(lockup.current);
    if (foot.current) ro.observe(foot.current);
    return () => ro.disconnect();
  }, []);

  const theme = {
    "--t-fill": s.fill,
    "--t-depth": s.depth,
    "--t-pill": s.pill,
    "--t-pill-ink": s.pillInk,
  } as React.CSSProperties;

  return (
    <header className="menu" id="top" ref={root} style={theme} data-scene={s.id} data-intro={intro}>
      <div className="scenes" aria-hidden="true">
        <div className="scene-layer is-on" data-framing="stage">
          <div className="plate">
            <div className="stage-plate">
              <div className="stage-lights">
                <i className="beam beam-l" />
                <i className="beam beam-r" />
                <i className="beam beam-c" />
              </div>
              <div className="rig">
                <HangingBob x="8%" drop={84} size={30} delay={0} />
                <HangingBob x="21%" drop={34} size={18} delay={0.8} />
                <HangingBob x="81%" drop={52} size={24} delay={0.4} />
                <HangingBob x="93%" drop={110} size={16} delay={1.2} />
              </div>
              <div className="ring" />
            </div>
            <Particles kind="confetti" />
          </div>
          {s.chars && (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="chars" src={s.chars} alt="" width={1100} height={790} />
          )}
        </div>
        <div className="scene-scrim" />
      </div>

      <div ref={lockup} className="lockup">
        <p className="lockup-house">
          <span className="lockup-bob">
            <Plumbob size={13} speed={90} bob={false} />
          </span>
          {site.household}
        </p>
        <h1 className="pack-title">
          <span className="sr-only">{site.title.join(" ")}</span>
          {/* The headline is lettered in the game's own typeface, baked into
              a picture, so no font file ships with the site. */}
          <span className="pack-title-stack" aria-hidden="true">
            {/* First time in, the two lines of the name drop onto the stage
                one after the other, the way the game's logo lands. */}
            {intro !== "done" && (
              <span className="title-intro">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="title-line l1" src="/art/title-farewell.webp" alt="" width={1207} height={537} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="title-line l2" src="/art/title-farewell.webp" alt="" width={1207} height={537} />
              </span>
            )}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="pack-title-img is-on" src="/art/title-farewell.webp" alt="" width={1207} height={537} />
          </span>
        </h1>
        <p className="pack-pill">{s.label}</p>
      </div>

      <div className="menu-gap" />

      <div ref={foot} className="menu-foot">
        {/* A returning guest sees where they stand; a personal link is greeted by name. */}
        <p className="tip-text">
          {rsvpName
            ? rsvpGoing
              ? `You're on the guest list, ${rsvpName.split(" ")[0]}. See you there.`
              : `Thanks for letting us know, ${rsvpName.split(" ")[0]}.${site.rsvp.closed ? "" : " You can still change your answer."}`
            : guest
              ? `Sul sul, ${guest.split(" ")[0]}! You're invited to our farewell party for the Fall 2026 international students.`
              : s.tip}
        </p>
        <a className="ribbon" href="#details" onClick={() => pop("confirm")}>
          <span className="ribbon-label">{rsvpName ? "See the details" : "Open invitation"}</span>
          <small>
            {e.dateShort}, {e.timeLabel}
          </small>
        </a>
        <nav className="tabs" aria-label="Sections">
          {TABS.map((t) => (
            <a key={t.href} className="tab" href={t.href} onClick={() => pop()}>
              {t.label === "RSVP" && rsvpName ? "RSVP sent" : t.label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}
