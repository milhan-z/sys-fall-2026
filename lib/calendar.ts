import { site } from "@/data/site";

const stamp = (iso: string) =>
  new Date(iso)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");

// No commas in the title: a comma is a separator in calendar files, and strict
// calendar apps cut the title at an unescaped one.
const TITLE = "See You Soon Fall 2026 (ITS Global Engagement)";
const DETAILS = `Farewell party for the Fall 2026 international students. Invitation and RSVP: ${site.meta.url}`;

const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

export function googleCalendarUrl() {
  const e = site.event;
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: TITLE,
    dates: `${stamp(e.start)}/${stamp(e.end)}`,
    details: DETAILS,
    location: `${e.place}, ${site.venue.neighborhood}`,
    ctz: "Asia/Jakarta",
  });
  return `https://calendar.google.com/calendar/render?${p}`;
}

// Built at run time: the minifier folds a literal "\r\n" join into a template
// string, and template strings turn CRLF into LF. Calendar files need CRLF.
const CRLF = String.fromCharCode(13, 10);

/** The .ics text, served by app/calendar.ics as a real file (in-app browsers ignore generated downloads). */
export function icsText(now = new Date()) {
  const e = site.event;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ITS Global Engagement//See You Soon//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    "UID:sys-fall-2026@its-global-engagement",
    `DTSTAMP:${stamp(now.toISOString())}`,
    `DTSTART:${stamp(e.start)}`,
    `DTEND:${stamp(e.end)}`,
    `SUMMARY:${esc(TITLE)}`,
    `DESCRIPTION:${esc(DETAILS)}`,
    `LOCATION:${esc(`${e.place}, ${site.venue.neighborhood}`)}`,
    `URL:${site.meta.url}`,
    "BEGIN:VALARM",
    "TRIGGER:-P1D",
    "ACTION:DISPLAY",
    "DESCRIPTION:See You Soon is tomorrow",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join(CRLF);
}

export const ICS_PATH = "/calendar.ics";

/** Instagram, Facebook, LINE and similar in-app browsers, where calendar files don't open. */
export function inAppBrowser() {
  if (typeof navigator === "undefined") return false;
  return /Instagram|FBAN|FBAV|FB_IAB|Line\/|MicroMessenger|TikTok|Twitter/i.test(navigator.userAgent);
}

/** Minutes since midnight in Jakarta time, plus the Jakarta date. */
export function jakartaNow(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

export const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};
