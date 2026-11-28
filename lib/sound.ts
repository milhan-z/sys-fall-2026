/**
 * The small "pop" the game makes on every UI press, synthesised with Web Audio
 * so there's no file to load. Created lazily inside the first tap.
 */
type Win = typeof window & { webkitAudioContext?: typeof AudioContext };

let ctx: AudioContext | null = null;

function getCtx() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const C = window.AudioContext ?? (window as Win).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

export function pop(kind: "tap" | "confirm" = "tap") {
  const c = getCtx();
  if (!c) return;
  const t = c.currentTime;
  const notes = kind === "confirm" ? [660, 990] : [720];
  notes.forEach((f, i) => {
    const o = c.createOscillator();
    const g = c.createGain();
    const start = t + i * 0.075;
    o.type = "sine";
    o.frequency.setValueAtTime(f * 0.8, start);
    o.frequency.exponentialRampToValueAtTime(f, start + 0.05);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(0.16, start + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);
    o.connect(g).connect(c.destination);
    o.start(start);
    o.stop(start + 0.18);
  });
}
