import { icsText } from "@/lib/calendar";

// Built per request: the static prerender rewrites line endings, and calendar
// files need CRLF. The CDN still caches it for an hour.
export const dynamic = "force-dynamic";

export function GET() {
  return new Response(new TextEncoder().encode(icsText()), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="see-you-soon-fall-2026.ics"',
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
