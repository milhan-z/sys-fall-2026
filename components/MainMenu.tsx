"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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

const HOLD_MS = 6500;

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

/**
 * The opening screen works like the game's loading screen: full-screen scenes
 * that take turns, each with the title restyled the way an expansion pack's
 * key art restyles its name. The first scene is the farewell stage itself;
 * the rest are flashbacks to this semester's events.
 */
/** A handful of drifting bits for the scene's mood: confetti, lantern glow or dust. */
function Particles({ kind }: { kind: "confetti" | "glow" | "dust" | "sparkle" }) {
  // fixed positions so server and client render the same thing
  const spots = [
    [6, 0.0], [17, 2.6], [28, 1.1], [39, 3.4], [51, 0.6], [62, 2.1],
    [73, 3.9], [84, 1.5], [93, 2.9], [11, 4.6], [46, 4.2], [79, 0.3],
  ];
  return (
    <div className={`fx fx-${kind}`}>
      {spots.map(([x, d], i) => (
        <i key={i} style={{ "--x": `${x}%`, "--d": `${-d}s`, "--k": i % 4 } as React.CSSProperties} />
      ))}
    </div>
  );
}

export default function MainMenu() {
  const { rsvpName, entered } = useExperience();
  const e = site.event;
  const slides = site.slides;
  const [index, setIndex] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const [dir, setDir] = useState<1 | -1>(1);
  const [moved, setMoved] = useState(false); // the first scene just appears; later ones wipe in
  const [running, setRunning] = useState(false);
  const [round, setRound] = useState(0); // restarts the pip timer after a manual pick
  const root = useRef<HTMLElement>(null);
  const lockup = useRef<HTMLDivElement>(null);
  const foot = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLSpanElement>(null);
  // "play" while the title drops in after the guest presses Play, then "done"
  const [intro, setIntro] = useState<"wait" | "play" | "done">("wait");

  useEffect(() => {
    if (!entered || intro !== "wait") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setIntro("done");
      return;
    }
    setIntro("play");
    const id = window.setTimeout(() => setIntro("done"), 1500);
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
      // knees framing: heads live in the top 42% of the square picture
      const knees = Math.min(m.width, 640, room / 0.42);
      // stage framing: a 3:2 full-body group standing on the ring
      const stage = Math.min(m.width, 640, (room + 16) * 1.5);
      menu.style.setProperty("--chars-top", `${Math.round(top)}px`);
      menu.style.setProperty("--chars-w", `${Math.round(knees)}px`);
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

  // Rotate only once the guest has pressed Play, while the menu is on screen
  // and the tab is visible. Reduced motion: no auto-advance at all.
  useEffect(() => {
    if (!entered) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    let onScreen = true;
    const update = () => setRunning(onScreen && document.visibilityState === "visible");
    const io = new IntersectionObserver(([en]) => {
      onScreen = en.intersectionRatio > 0.4;
      update();
    }, { threshold: [0, 0.4, 1] });
    if (root.current) io.observe(root.current);
    document.addEventListener("visibilitychange", update);
    update();
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [entered]);

  useEffect(() => {
    if (!running || slides.length < 2) return;
    const id = window.setTimeout(() => go(index + 1, 1), HOLD_MS);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, index, round, slides.length]);

  // Warm the next pictures so the crossfade never shows a half-loaded image.
  useEffect(() => {
    const next = slides[(index + 1) % slides.length];
    for (const src of [next?.bg, next?.chars]) {
      if (!src) continue;
      const im = new Image();
      im.src = src;
    }
  }, [index, slides]);

  // Move to a scene. dir 1 comes in from the right, -1 from the left.
  const go = useCallback(
    (to: number, d: 1 | -1) => {
      const n = slides.length;
      const next = ((to % n) + n) % n;
      setIndex((cur) => {
        if (cur === next) return cur;
        setPrev(cur);
        setDir(d);
        setMoved(true);
        return next;
      });
    },
    [slides.length]
  );

  const pick = useCallback(
    (i: number) => {
      pop();
      go(i, i >= index ? 1 : -1);
      setRound((r) => r + 1);
    },
    [go, index]
  );

  // Swipe sideways to flip through the scenes; vertical drags still scroll the page.
  const touch = useRef<{ x: number; y: number; t: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touch.current = { x: t.clientX, y: t.clientY, t: performance.now() };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touch.current;
    touch.current = null;
    if (!start) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    const fast = Math.abs(dx) / Math.max(1, performance.now() - start.t) > 0.5;
    if (Math.abs(dx) < (fast ? 24 : 56) || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    pop();
    go(index + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    setRound((r) => r + 1);
  };

  // The title gives a small bounce as its colour changes, like the pack art swapping.
  useEffect(() => {
    if (!moved || !titleRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    titleRef.current.animate(
      [{ scale: 1 }, { scale: 1.045, offset: 0.4 }, { scale: 1 }],
      { duration: 380, delay: 440, easing: "cubic-bezier(0.3, 0.7, 0.4, 1)" }
    );
  }, [index, moved]);

  // The old scene only needs to stay up while it leaves.
  useEffect(() => {
    if (prev === null) return;
    const id = window.setTimeout(() => setPrev(null), 900);
    return () => window.clearTimeout(id);
  }, [prev, index]);

  const s = slides[index];
  const theme = {
    "--t-fill": s.fill,
    "--t-depth": s.depth,
    "--t-pill": s.pill,
    "--t-pill-ink": s.pillInk,
    "--hold": `${HOLD_MS}ms`,
  } as React.CSSProperties;

  return (
    <header
      className="menu"
      id="top"
      ref={root}
      style={theme}
      data-scene={s.id}
      data-running={running}
      data-dir={dir > 0 ? "next" : "prev"}
      data-moved={moved}
      data-intro={intro}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {/* Scene layers, built like pack key art: a background plate, the
          Sims as a separate cut-out on top, and a few drifting particles. */}
      <div className="scenes" aria-hidden="true">
        {slides.map((sl, i) => (
          <div
            key={sl.id}
            className={i === index ? "scene-layer is-on" : i === prev ? "scene-layer is-leaving" : "scene-layer"}
            data-framing={sl.framing}
          >
            <div className="plate">
              {sl.bg ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="photo-fill" src={sl.bg} alt="" loading={i < 2 ? "eager" : "lazy"} />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="photo" src={sl.bg} alt="" loading={i < 2 ? "eager" : "lazy"} style={{ objectPosition: sl.focus }} />
                </>
              ) : (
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
              )}
              {sl.fx && <Particles kind={sl.fx} />}
            </div>
            {sl.chars && (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="chars" src={sl.chars} alt="" loading={i < 2 ? "eager" : "lazy"} />
            )}
          </div>
        ))}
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
              one picture per scene colour, so no font file ships with the site. */}
          <span ref={titleRef} className="pack-title-stack" aria-hidden="true">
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
            {slides.map((sl, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={sl.id}
                className={i === index ? "pack-title-img is-on" : "pack-title-img"}
                src={`/art/title-${sl.id}.webp`}
                alt=""
                width={1207}
                height={537}
                decoding="async"
                loading={i < 2 ? "eager" : "lazy"}
              />
            ))}
          </span>
        </h1>
        <p className="pack-pill" key={`${s.id}-pill`}>
          {s.label}
        </p>
      </div>

      <div className="menu-gap" />

      <div ref={foot} className="menu-foot enter" style={{ "--i": 2 } as React.CSSProperties}>
        <div className="loading-tip">
          <p className="tip-text" key={`${s.id}-tip`} aria-live="polite">
            {s.tip}
          </p>
          <div className="pips" role="tablist" aria-label="Scenes">
            {slides.map((sl, i) => (
              <button
                key={sl.id}
                role="tab"
                className="pip"
                aria-selected={i === index}
                aria-label={sl.label}
                onClick={() => pick(i)}
              >
                {i === index && <i key={round} className="pip-fill" />}
              </button>
            ))}
          </div>
        </div>
        <a className="ribbon" href="#details" onClick={() => pop("confirm")}>
          <span className="ribbon-label">{rsvpName ? "Continue" : "Open invitation"}</span>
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
