import { UI_TYPE, type UiTypeKey } from "@/data/ui-type";

/**
 * A label set in the game's small caps. The letters are a pre-rendered mask
 * (no font file ships), painted with currentColor so any panel can tint it.
 * Screen readers get the real words.
 */
export default function SimsType({ k, className }: { k: UiTypeKey; className?: string }) {
  const m = UI_TYPE[k];
  return (
    <span
      className={className ? `st ${className}` : "st"}
      style={
        {
          "--st-src": `url(/ui/${k}.webp)`,
          "--st-ar": `${m.w} / ${m.h}`,
          "--st-w": m.w / 100,
        } as React.CSSProperties
      }
    >
      <span className="sr-only">{m.text}</span>
      <i aria-hidden="true" />
    </span>
  );
}
