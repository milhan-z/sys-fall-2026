/**
 * SEE YOU SOON, FALL 2026 (ITS Global Engagement)
 * Every word a guest reads lives here. Edit, save, redeploy.
 *
 * Values marked MOCK are placeholders until the committee confirms them.
 */

export type Emotion = "happy" | "energized" | "confident" | "playful" | "inspired" | "tense";

export const EMOTION_COLOR: Record<Emotion, string> = {
  // community-compiled Sims 4 emotion colours (Sims Wiki, "Emotion")
  happy: "#28b552",
  energized: "#9dc948",
  confident: "#3279c2",
  playful: "#b646ad",
  inspired: "#33bcc1",
  tense: "#df841c",
};

/** White or dark text, whichever reads better on an emotion colour. */
export function inkOn(hex: string) {
  const c = hex
    .replace("#", "")
    .match(/../g)!
    .map((h) => {
      const v = parseInt(h, 16) / 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
  const L = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  const vsWhite = 1.05 / (L + 0.05);
  const vsInk = (L + 0.05) / 0.074; // #0d2a55
  return vsWhite >= vsInk ? "#ffffff" : "#0d2a55";
}

export interface AgendaItem {
  start: string; // "13:00", WIB
  end: string;
  title: string;
  note?: string;
  /** which part of the afternoon it belongs to, for the headings in the rundown */
  part: "Arriving" | "The programme" | "Wrapping up";
}

export const site = {
  meta: {
    url: "https://sys-fall-2026.vercel.app",
    title: "See You Soon Fall 2026 | ITS Global Engagement",
    // what a WhatsApp or Instagram preview shows: day, time and place first
    shareTitle: "See You Soon Fall 2026",
    shareDescription: "Sat 19 Dec, 12:30 WIB, Tower 2 ITS. One last afternoon before you fly home.",
    shareAlt: "Five Sims-style students posing on a stage under the words See You Soon",
    description:
      "Sul sul! One last afternoon with ITS Global Engagement before the Fall 2026 students fly home. Saturday 19 December, Tower 2 ITS.",
  },

  household: "ITS Global Engagement",
  title: ["See You", "Soon"],
  edition: "Fall 2026",

  hero: {
    greeting: "Sul sul!",
    line: "You're invited to our farewell party for the Fall 2026 international students.",
  },

  // The opening screen takes turns through these, like the game's loading
  // screen. Each one restyles the title the way a pack's key art does: one
  // fill colour, a darker extruded edge, a pill under the name.
  // The flashbacks are MOCK until the committee confirms this semester's events.
  slides: [
    {
      id: "farewell",
      label: "Fall 2026 Farewell",
      tip: "Sul sul! You're invited to our farewell party for the Fall 2026 international students.",
      bg: null, // the drawn violet stage
      chars: "/art/cast.webp",
      framing: "stage",
      fx: "confetti",
      focus: "50% 50%",
      fill: "#ffffff",
      depth: "#3b22ad",
      pill: "#9bd431",
      pillInk: "#1e3a05",
    },
    {
      id: "oweek",
      label: "Flashback: O-Week",
      tip: "O-Week, when everyone still needed the campus map.",
      bg: "/art/bg-oweek.webp",
      chars: "/art/chars-oweek.webp",
      framing: "knees",
      fx: "confetti",
      focus: "50% 50%",
      fill: "#ffd84a",
      depth: "#b8541a",
      pill: "#ffffff",
      pillInk: "#8a3c0c",
    },
    {
      id: "globalnight",
      label: "Flashback: Global Night",
      tip: "Global Night, when food from every home ended up on one long table.",
      bg: "/art/bg-gn.webp",
      chars: "/art/chars-gn.webp",
      framing: "knees",
      fx: "glow",
      focus: "50% 40%",
      fill: "#ffd166",
      depth: "#a3123f",
      pill: "#ff4f7b",
      pillInk: "#ffffff",
    },
    {
      id: "jcc",
      label: "Flashback: JCC",
      tip: "JCC, where everyone learned that jamu tastes exactly like it looks.",
      bg: "/art/bg-jcc.webp",
      chars: "/art/chars-jcc.webp",
      framing: "knees",
      fx: "sparkle",
      focus: "50% 40%",
      fill: "#fff3b0",
      depth: "#1f6b3a",
      pill: "#ffb703",
      pillInk: "#3a2600",
    },
    {
      id: "sports",
      label: "Flashback: Sports Day",
      tip: "Sports Day, where nobody remembers the score but everyone remembers the smash.",
      bg: "/art/bg-sports.webp",
      chars: "/art/chars-sports.webp",
      framing: "knees",
      fx: "sparkle",
      focus: "50% 40%",
      fill: "#ffffff",
      depth: "#1356b8",
      pill: "#c6f432",
      pillInk: "#173300",
    },
    {
      id: "bromo",
      label: "Flashback: Bromo",
      tip: "Bromo, when a 3 AM alarm turned out to be worth it.",
      bg: "/art/bg-bromo.webp",
      chars: "/art/chars-bromo.webp",
      framing: "knees",
      fx: "dust",
      focus: "50% 40%",
      fill: "#ffe0a3",
      depth: "#7a2e12",
      pill: "#ff7a3d",
      pillInk: "#ffffff",
    },
  ] as {
    id: string;
    label: string;
    tip: string;
    bg: string | null;
    chars: string | null;
    /** "stage": full-body Sims standing on the ring; "knees": key-art crop, cut by the bottom edge */
    framing: "stage" | "knees";
    fx: "confetti" | "glow" | "dust" | "sparkle" | null;
    focus: string;
    fill: string;
    depth: string;
    pill: string;
    pillInk: string;
  }[],

  event: {
    // From the committee's Fall 2026 rundown. Still MOCK until final.
    dateLabel: "Saturday, 19 December 2026",
    dateShort: "Sat, 19 Dec",
    timeLabel: "12:30 – 16:10 WIB",
    start: "2026-12-19T12:30:00+07:00",
    end: "2026-12-19T16:10:00+07:00",
    place: "Tower 2 ITS, 11th floor",
    dresscode: {
      title: "Main Character Energy",
      note: "Dresses, suits, traditional wear, or anything that makes you feel like the main character!",
      // Looks for the "Dress code ideas" character select. Each src is a
      // full-body cut-out with a transparent background in public/images/dresscode/,
      // with a round-portrait crop beside it named NN-face.webp.
      // Entries without src are skipped.
      ideas: [
        { src: "/images/dresscode/01.webp", caption: "Ruffled evening gown" },
        { src: "/images/dresscode/02.webp", caption: "Pinstripe suit" },
        { src: "/images/dresscode/03.webp", caption: "Batik with a jeweled tailcoat" },
        { src: "/images/dresscode/04.webp", caption: "Lace kebaya and tuxedo jacket" },
        { src: "/images/dresscode/05.webp", caption: "Batik, jabot and a red sash" },
        { src: "/images/dresscode/06.webp", caption: "Sharara set" },
        { src: "/images/dresscode/07.webp", caption: "Sherwani and shawl" },
      ] as { src?: string; caption?: string }[],
    },
    aspiration: "Send off the Fall 2026 students properly",
    traits: [
      { label: "Live band", emotion: "energized" },
      { label: "Gift exchange", emotion: "playful" },
      { label: "Games", emotion: "confident" },
      { label: "Certificates", emotion: "inspired" },
    ] as { label: string; emotion: Emotion }[],
  },

  agenda: [
    // From the committee's master sheet (Rundown tab), with Mas Haris's notes.
    { start: "12:30", end: "13:00", part: "Arriving", title: "Registration", note: "Drop your gift for the exchange at the admin table" },
    { start: "13:00", end: "13:15", part: "Arriving", title: "Band performance" },
    { start: "13:15", end: "13:25", part: "The programme", title: "Opening" },
    { start: "13:25", end: "13:35", part: "The programme", title: "Farewell remark from ITS Global Engagement" },
    {
      start: "13:35",
      end: "13:50",
      part: "The programme",
      title: "Students' farewell words",
      note: "A spin wheel picks who takes the mic",
    },
    { start: "13:50", end: "14:00", part: "The programme", title: "Certificate awarding" },
    { start: "14:00", end: "14:20", part: "The programme", title: "SYS Fall Games and awards" },
    { start: "14:20", end: "14:35", part: "The programme", title: "Aftermovie premiere" },
    { start: "14:35", end: "14:55", part: "The programme", title: "Band performance and mini concert" },
    { start: "14:55", end: "15:10", part: "Wrapping up", title: "Group photos and closing" },
    { start: "15:10", end: "16:10", part: "Wrapping up", title: "Eat together" },
  ] as AgendaItem[],

  venue: {
    name: "Tower 2 ITS",
    floor: "11th floor",
    lotType: "Hangout",
    neighborhood: "Kampus ITS Sukolilo, Surabaya",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Tower+2+ITS+Sukolilo+Surabaya",
    mapEmbedUrl: "https://www.google.com/maps?q=Tower+2+ITS+Sukolilo+Surabaya&z=17&output=embed",
  },

  memories: {
    // Photos from the committee's documentation folder. Each photo has a
    // smaller copy beside it (01.webp and 01-sm.webp) for the album grid. An
    // album with a cover photo shows it on its card; one without borrows its
    // flashback slide's art. An entry without src shows as an empty frame.
    albums: [
      {
        id: "oweek",
        title: "O-Week",
        tint: "#f2a21b",
        cover: "/images/gallery/oweek/cover.webp",
        coverPos: "40% 55%",
        photos: [1, 2, 3, 4, 5, 6].map((n) => ({ src: `/images/gallery/oweek/0${n}.webp` })),
      },
      {
        id: "globalnight",
        title: "Global Night",
        tint: "#e0457b",
        cover: "/images/gallery/globalnight/cover.webp",
        coverPos: "80% 50%",
        photos: [
          { src: "/images/gallery/globalnight/01.webp", caption: "Say Cheeeese!" },
          { src: "/images/gallery/globalnight/02.webp", caption: "Sate night!" },
          { src: "/images/gallery/globalnight/03.webp", caption: "Spooky Duo" },
          ...[4, 5, 6, 7].map((n) => ({ src: `/images/gallery/globalnight/0${n}.webp` })),
          { src: "/images/gallery/globalnight/08.webp", caption: "Yum :)" },
        ],
      },
      {
        id: "jcc",
        title: "JCC",
        tint: "#2f9e6a",
        cover: "/images/gallery/jcc/cover.webp",
        coverPos: "50% 50%",
        photos: [
          { src: "/images/gallery/jcc/01.webp" },
          { src: "/images/gallery/jcc/03.webp", caption: "The Perfect Summer" },
          { src: "/images/gallery/jcc/02.webp", caption: "Traditional Cakes" },
          { src: "/images/gallery/jcc/04.webp", caption: "Bonfire Night!" },
          { src: "/images/gallery/jcc/05.webp" },
          { src: "/images/gallery/jcc/06.webp" },
        ],
      },
      {
        id: "sports",
        title: "Sports Day",
        tint: "#2f7fd6",
        cover: "/images/gallery/sports/cover.webp",
        coverPos: "50% 60%",
        photos: [1, 2, 3, 4, 5, 6].map((n) => ({ src: `/images/gallery/sports/0${n}.webp` })),
      },
      {
        id: "bromo",
        title: "Bromo",
        tint: "#e86a2c",
        cover: "/images/gallery/bromo/cover.webp",
        coverPos: "35% 55%",
        photos: [1, 2, 3, 4, 5, 6, 7].map((n) => ({ src: `/images/gallery/bromo/0${n}.webp` })),
      },
    ] as { id: string; title: string; tint: string; cover?: string; coverPos?: string; photos: { src?: string; caption?: string }[] }[],
  },

  rsvp: {
    deadlineLabel: "Reply by Sunday, 13 December",
    deadlineShort: "Reply by 13 December", // the mood badge, before they answer
    fields: {
      name: "Full name",
      studyProgram: "Study program",
      buddy: "Who's your GE buddy?",
      buddyHint: 'The GE buddy who helped you day to day, not your department buddy. For example "Najwa".',
      dietary: "Anything you don't eat?",
      dietaryHint: "Allergies, vegetarian, no pork. Leave it empty if you eat everything.",
      memory: "Your favorite photo for the memory wall",
      memoryHint: 'Paste a Google Drive link and set access to "Anyone with the link can view".',
    },
  },

  // Generated scene art. Leave null until the file is in public/art, and the
  // screen falls back to drawn shapes.
  art: {
    cast: "/art/cast.webp" as string | null, // transparent PNG of the Sims standing on the stage
    lot: "/art/lot.webp" as string | null, // 3/4 cutaway of the venue lot, behind the schedule
  },

  music: {
    // An original song made for this invitation with Suno, served from /public/audio.
    // Drop sys-song.m4a (AAC, about 96 kbps) and sys-song.mp3 there.
    base: "/audio/sys-song",
    title: "See You Soon",
    credit: "an original song made for this invitation with Suno",
    volume: 0.45,
  },

  loadingLines: [
    "Polishing the plumbob",
    "Wrapping presents for the gift exchange",
    "Teaching the band the last chorus",
    "Frying pisang goreng",
    "Oiling the spin wheel for farewell words",
    "Printing certificates",
    "Finding your buddy in the crowd",
    "Taking the lift to the 11th floor",
    "Rendering one more group photo",
    "Turning goodbyes into see-you-soons",
  ],
} as const;
