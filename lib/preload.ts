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
  // Album covers and every album's grid thumbnails, so an album opens full.
  for (const a of site.memories.albums) if (a.cover) list.add(a.cover);
  for (const src of albumPhotos()) list.add(src.replace(/\.webp$/, "-sm.webp"));
  // Dress code looks and their faces, so the character select opens ready.
  for (const i of site.event.dresscode.ideas) {
    if (!i.src) continue;
    list.add(i.src);
    list.add(i.src.replace(/\.webp$/, "-face.webp"));
  }
  return [...list];
}

/** Every full-size album photo, the first of each album up front. */
export function albumPhotos(): string[] {
  const albums = site.memories.albums.map((a) => a.photos.flatMap((p) => (p.src ? [p.src] : [])));
  const firsts = albums.flatMap((ps) => ps.slice(0, 1));
  return [...new Set([...firsts, ...albums.flat()])];
}

/**
 * Loads one image. With decode, it is also decoded so drawing it later costs
 * nothing. A miss counts as done.
 */
function loadImage(src: string, decode = true) {
  return new Promise<void>((done) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      if (!decode) return done();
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
  void preloadFullPhotos();
}

/**
 * The full-size album photos (about 4 MB in all), fetched into the cache after
 * everything above, two at a time so they never slow the page down. Not
 * decoded, so a phone doesn't hold dozens of big pictures in memory.
 */
async function preloadFullPhotos() {
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (conn?.saveData) return;
  const list = albumPhotos();
  let next = 0;
  const worker = async () => {
    while (next < list.length) await loadImage(list[next++], false);
  };
  await Promise.all([worker(), worker()]);
}
