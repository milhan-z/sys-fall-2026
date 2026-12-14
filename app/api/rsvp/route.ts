import { NextResponse } from "next/server";
import { cleanRsvp, validateRsvp } from "@/lib/rsvp";
import { site } from "@/data/site";

export const runtime = "nodejs";

/**
 * Receives an RSVP and appends it to the Google Sheet through the Apps Script
 * web app in apps-script/Code.gs. The URL stays on the server (SHEETS_WEBAPP_URL).
 */
export async function POST(req: Request) {
  if (site.rsvp.closed) {
    return NextResponse.json({ ok: false, error: "RSVP is closed." }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Bad request." }, { status: 400 });
  }

  // Bots fill every field, people never see this one.
  if (typeof body.website === "string" && body.website.trim() !== "") {
    return NextResponse.json({ ok: true });
  }

  const rsvp = cleanRsvp(body);
  const errors = validateRsvp(rsvp);
  if (Object.keys(errors).length) {
    return NextResponse.json({ ok: false, errors }, { status: 422 });
  }

  const url = process.env.SHEETS_WEBAPP_URL;
  if (!url) {
    console.error("[rsvp] SHEETS_WEBAPP_URL is not set. Lost RSVP:", JSON.stringify(rsvp));
    return NextResponse.json({ ok: false, error: "RSVP isn't open yet. Please try again later." }, { status: 503 });
  }

  const payload = { ...rsvp, submissionId: crypto.randomUUID(), submittedAt: new Date().toISOString() };

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
      redirect: "follow",
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    const text = await res.text();
    let data: { ok?: boolean; error?: string } = {};
    try {
      data = JSON.parse(text);
    } catch {
      /* not JSON, handled below */
    }
    if (!res.ok || data.ok !== true) {
      throw new Error(`Sheet said ${res.status}: ${data.error ?? text.slice(0, 200)}`);
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    // Keep the answer in the logs so nobody's RSVP is lost if the sheet hiccups.
    console.error("[rsvp] Could not write to sheet:", err, "RSVP:", JSON.stringify(payload));
    return NextResponse.json({ ok: false, error: "We couldn't save that just now. Press Send again in a moment." }, { status: 502 });
  }
}
