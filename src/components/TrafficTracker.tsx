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
/** Set once this session has sent a visit as a logged-in member. */
const MEMBER_KEY = "avms_member_counted";

type VisitSource = {
  referrer: string;
  utm_source: string | null;
  utm_campaign: string | null;
};

/** The logged-in matrimony member's token (same keys as the login page), else null. */
function memberToken(): string | null {
  try {
    const token = localStorage.getItem("access_token");
    const user = JSON.parse(localStorage.getItem("user") || "{}") as Record<string, unknown>;
    return token && user?.account_type === "matrimonial" ? token : null;
  } catch {
    return null;
  }
}

function send(body: Record<string, unknown>) {
  try {
    const token = memberToken();
    if (token) {
      try {
        sessionStorage.setItem(MEMBER_KEY, "1");
      } catch {
        // Private mode.
      }
    }
    fetch(`${BACKEND_URL}/traffic/visit`, {
      method: "POST",
      // A member's token lets the admin "Latest visits" page show who visited.
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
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
 * source. The backend works out the source name. A logged-in member's
 * visits carry their token, and a member who logs in during the session
 * is recorded once as a "login" visit.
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

    // Logged in after this session's first visit: record who it is, once.
    let memberCounted = false;
    try {
      memberCounted = sessionStorage.getItem(MEMBER_KEY) === "1";
    } catch {
      memberCounted = true;
    }
    if (!memberCounted && memberToken()) {
      send({ kind: "login", path: pathname, ...source });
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
