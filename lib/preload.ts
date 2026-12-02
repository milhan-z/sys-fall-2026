/**
 * Everything the invitation shows, fetched while the loading screen plays, so
 * no picture pops in late and the song starts the moment Play is pressed.
 * Files land in the browser's cache (art is cached for a day, see
 * next.config.ts), and the <img> tags later in the page read them from there.
 */
import { site } from "@/data/site";
import { UI_TYPE } from "@/data/ui-type";

/** Every image path the page uses, each once. */
export function imageList(): string[] {
  const list = new Set<string>();
  for (const s of site.slides) {
    list.add(`/art/title-${s.id}.webp`);
    if (s.chars) list.add(s.chars);
    if (s.bg) {
      list.add(s.bg);
      list.add(s.bg.replace(/\.webp$/, "-soft.webp")); // loading screen plate
      list.add(s.bg.replace(/\.webp$/, "-card.webp")); // album cover
    }
  }
  if (site.art.cast) list.add(site.art.cast);
  if (site.art.lot) list.add(site.art.lot);
  list.add("/art/venue-map.webp");
  for (const k of Object.keys(UI_TYPE)) list.add(`/ui/${k}.webp`);
  // Album covers only: the photos inside load when an album opens.
  for (const a of site.memories.albums) if (a.cover) list.add(a.cover);
  return [...list];
}

/** Loads one image and decodes it, so drawing it later costs nothing. A miss counts as done. */
function loadImage(src: string) {
  return new Promise<void>((done) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      (img.decode?.() ?? Promise.resolve()).catch(() => {}).finally(() => done());
    };
    img.onerror = () => done();
    img.src = src;
  });
}

/**
 * Loads every image, calling onProgress with 0..1 as files arrive.
 * Six at a time, the order above, so the loading screen's own art comes first.
 */
export async function preloadImages(onProgress: (p: number) => void) {
  const list = imageList();
  let finished = 0;
  let next = 0;
  const worker = async () => {
    while (next < list.length) {
      const src = list[next++];
      await loadImage(src);
      finished += 1;
      onProgress(finished / list.length);
    }
  };
  await Promise.all(Array.from({ length: Math.min(6, list.length) }, worker));
}
