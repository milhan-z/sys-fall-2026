/** The few pictograms the game's panels use. Filled, rounded, one colour. */
const PATHS: Record<string, string> = {
  music: "M9 17.5a3 3 0 1 1-2-2.83V5.5l11-2.5v11a3 3 0 1 1-2-2.83V7.1l-7 1.6z",
  gift: "M4 10h16v3H4zM5 13h6v8H5zM13 13h6v8h-6zM11 10h2v11h-2zM12 9c-1.5-3-5.5-4-6-1.5S10 9.5 12 9zm0 0c1.5-3 5.5-4 6-1.5S14 9.5 12 9z",
  dice: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm3 3.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm8 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm-4 4a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm-4 4a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm8 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z",
  medal:
    "M7 2h4l2 5H9zm6 0h4l-2 5h-4zM12 8a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zm0 2.6-1.3 2.6-2.9.4 2.1 2-.5 2.9 2.6-1.4 2.6 1.4-.5-2.9 2.1-2-2.9-.4z",
  star: "M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z",
  social:
    "M8.5 11a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7zm7.5 0a3 3 0 1 1 0-6 3 3 0 0 1 0 6zM2 19c0-3.3 2.9-6 6.5-6s6.5 2.7 6.5 6v1H2zm14.5 1v-1c0-1.8-.7-3.4-1.8-4.6.5-.1 1-.2 1.5-.2 3.1 0 5.8 2.3 5.8 5.2V20z",
  check: "M9.5 16.2 5.3 12l-1.8 1.8 6 6L21 8.3l-1.8-1.8z",
  close: "M18.3 5.7 16.9 4.3 12 9.2 7.1 4.3 5.7 5.7l4.9 4.9-4.9 4.9 1.4 1.4 4.9-4.9 4.9 4.9 1.4-1.4-4.9-4.9z",
  play: "M7 4.5v15l13-7.5z",
  pause: "M6 4h4.5v16H6zm7.5 0H18v16h-4.5z",
  ff: "M3 5l9 7-9 7zm9 0 9 7-9 7z",
  pin: "M12 2a7 7 0 0 1 7 7c0 5-7 13-7 13S5 14 5 9a7 7 0 0 1 7-7zm0 4.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z",
  wall: "M3 4h8v5H3zm10 0h8v5h-8zM3 11h4v5H3zm6 0h8v5H9zm10 0h2v5h-2zM3 18h8v3H3zm10 0h8v3h-8z",
  door: "M6 3h12v18h-2V5H8v16H6zm8 9a1 1 0 1 0 0 2 1 1 0 0 0 0-2z",
  stairs: "M3 21v-4h4v-4h4V9h4V5h6v3h-3v4h-4v4h-4v4H7v1z",
  calendar: "M7 2h2v2h6V2h2v2h3v17H4V4h3zm-1 7v10h12V9z",
  camera: "M9 4h6l1.5 2H20a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h3.5zm3 4.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z",
};

export type GlyphName = keyof typeof PATHS;

export default function Glyph({ name, className }: { name: GlyphName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d={PATHS[name]} fillRule="evenodd" />
    </svg>
  );
}
