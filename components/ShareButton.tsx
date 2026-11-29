"use client";

import { useState } from "react";
import { site } from "@/data/site";
import { pop } from "@/lib/sound";

/** Opens the phone's share sheet; where there is none, copies the link instead. */
export default function ShareButton({ className = "chip press" }: { className?: string }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    pop();
    const data = { title: site.meta.shareTitle, text: site.meta.shareDescription, url: site.meta.url };
    if (navigator.share) {
      try {
        await navigator.share(data);
        return;
      } catch (e) {
        if ((e as DOMException)?.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(site.meta.url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      window.prompt("Copy this link", site.meta.url);
    }
  };
  return (
    <button type="button" className={className} onClick={share} aria-live="polite">
      {copied ? "Link copied" : "Share the invitation"}
    </button>
  );
}
