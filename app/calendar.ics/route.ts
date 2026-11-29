import { icsText } from "@/lib/calendar";

export const dynamic = "force-static";

export function GET() {
  return new Response(icsText(), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="see-you-soon-fall-2026.ics"',
      "Cache-Control": "public, max-age=3600",
    },
  });
}
