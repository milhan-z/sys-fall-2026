import { site } from "@/data/site";

const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

const TITLE = "See You Soon Fall 2026, ITS Global Engagement";
const DETAILS = "Farewell party for the Fall 2026 international students.";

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

export function downloadIcs() {
  const e = site.event;
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ITS Global Engagement//See You Soon//EN",
    "BEGIN:VEVENT",
    `UID:sys-fall-2026@its-global-engagement`,
    `DTSTAMP:${stamp(new Date().toISOString())}`,
    `DTSTART:${stamp(e.start)}`,
    `DTEND:${stamp(e.end)}`,
    `SUMMARY:${TITLE}`,
    `DESCRIPTION:${DETAILS}`,
    `LOCATION:${e.place.replace(/,/g, "\\,")}\\, ${site.venue.neighborhood.replace(/,/g, "\\,")}`,
    "BEGIN:VALARM",
    "TRIGGER:-P1D",
    "ACTION:DISPLAY",
    "DESCRIPTION:See You Soon is tomorrow",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "see-you-soon-fall-2026.ics";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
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
