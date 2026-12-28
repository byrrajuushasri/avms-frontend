"use client";

import { useId } from "react";

import { formatVedika, latestVedika, vedikaInlineScript, type VedikaPart } from "@/lib/vedika";

/**
 * Latest Parichaya Vedika number or date (first Sunday of every month).
 *
 * The pages are pre-built, so the server's value can be old. Following the
 * Next.js "preventing flash before hydration" guide: an inline script right
 * after the text sets today's value before the first paint (hard loads), and
 * the client render computes it directly (in-app navigation).
 * suppressHydrationWarning lets React keep the corrected text.
 */
export default function VedikaText({ part }: { part: VedikaPart }) {
  const id = `vedika-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}-${part}`;
  return (
    <>
      <span id={id} suppressHydrationWarning>
        {formatVedika(latestVedika(), part)}
      </span>
      <script
        type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: vedikaInlineScript(id, part) }}
      />
    </>
  );
}
