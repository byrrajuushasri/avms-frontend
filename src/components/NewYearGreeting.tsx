"use client";

import { useEffect, useState } from "react";

/** The greeting stops by itself after 1 January 2027 (end of day, India time). */
const SHOW_UNTIL = new Date("2027-01-01T23:59:59+05:30").getTime();
/** Shown once per visit (browser tab / app open), not on every page. */
const SESSION_KEY = "avms_new_year_2027_shown";

type Phase = "hidden" | "shown" | "leaving";

/**
 * Small "Happy New Year" pill that drops in at the top, blinks softly a
 * few times and fades away. Website and installed app.
 */
export default function NewYearGreeting() {
  const [phase, setPhase] = useState<Phase>("hidden");

  useEffect(() => {
    if (Date.now() > SHOW_UNTIL) return;
    try {
      if (sessionStorage.getItem(SESSION_KEY)) return;
    } catch {
      // Storage blocked: still show it once on this page.
    }
    const timers = [
      setTimeout(() => {
        // Marked when it really appears (a cancelled run does not count).
        try {
          sessionStorage.setItem(SESSION_KEY, "1");
        } catch {
          // Ignore: storage blocked.
        }
        setPhase("shown");
      }, 800),
      setTimeout(() => setPhase("leaving"), 7800),
      setTimeout(() => setPhase("hidden"), 8400),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

  if (phase === "hidden") return null;

  return (
    <button
      type="button"
      onClick={() => setPhase("hidden")}
      aria-label="Happy New Year 2027. Tap to close."
      className={`fixed left-1/2 top-3 z-9600 -translate-x-1/2 transition-opacity duration-500 app:top-[calc(80px+env(safe-area-inset-top,0px))] ${
        phase === "leaving" ? "opacity-0" : "opacity-100"
      }`}
    >
      <span className="ny-pill inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-[#e9c46a] bg-linear-to-r from-[#800018] via-[#a3122f] to-[#800018] px-4 py-2 text-sm font-bold text-white shadow-lg">
        <span aria-hidden>🎉</span>
        Happy New Year 2027
        <span aria-hidden>✨</span>
      </span>
    </button>
  );
}
