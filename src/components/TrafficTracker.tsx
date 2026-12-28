"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const BACKEND_URL = (
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "https://avms-backend-production.up.railway.app"
).replace(/\/+$/, "");

const SOURCE_KEY = "avms_visit_source";
const REGISTER_KEY = "avms_register_counted";

type VisitSource = {
  referrer: string;
  utm_source: string | null;
  utm_campaign: string | null;
};

function send(body: Record<string, unknown>) {
  try {
    fetch(`${BACKEND_URL}/traffic/visit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Analytics must never break the page.
  }
}

/**
 * Records where visitors come from (Instagram, WhatsApp, Google, ...):
 * once for the first page of a browser session, and once per session
 * when the registration page is opened, with the session's original
 * source. The backend works out the source name.
 */
export default function TrafficTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname) return;

    let source: VisitSource | null = null;
    try {
      const saved = sessionStorage.getItem(SOURCE_KEY);
      if (saved) source = JSON.parse(saved) as VisitSource;
    } catch {
      source = null;
    }

    if (!source) {
      const params = new URLSearchParams(window.location.search);
      source = {
        referrer: document.referrer,
        utm_source: params.get("utm_source") || params.get("src"),
        utm_campaign: params.get("utm_campaign"),
      };
      try {
        sessionStorage.setItem(SOURCE_KEY, JSON.stringify(source));
      } catch {
        // Private mode: still record this landing.
      }
      send({ kind: "landing", path: pathname, ...source });
    }

    if (pathname === "/register") {
      try {
        if (sessionStorage.getItem(REGISTER_KEY)) return;
        sessionStorage.setItem(REGISTER_KEY, "1");
      } catch {
        // Fall through and record it.
      }
      send({ kind: "register", path: pathname, ...source });
    }
  }, [pathname]);

  return null;
}
