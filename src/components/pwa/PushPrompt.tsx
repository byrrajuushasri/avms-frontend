"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Bell, Check } from "lucide-react";

import { enablePush, getPushState } from "@/lib/push";
import { readViewAs } from "@/lib/view-as";

/** "Later" hides the popup until this time. */
const LATER_KEY = "avms_push_prompt_later_until";
const LATER_MS = 2 * 24 * 60 * 60 * 1000;
const SHOW_DELAY_MS = 2500;
/** The Notifications page has its own card. */
const SKIP_PATHS = ["/notifications", "/login", "/register"];

const memberToken = () => {
  try {
    // Not while a super admin views as a test profile (the phone keeps the admin alerts).
    if (readViewAs()) return null;
    const token = localStorage.getItem("access_token");
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    return token && user?.account_type === "matrimonial" ? token : null;
  } catch {
    return null;
  }
};

const laterUntil = () => {
  try {
    return Number(localStorage.getItem(LATER_KEY) || 0);
  } catch {
    return 0;
  }
};

/** The install popup is on screen: wait for it. */
const installPopupOpen = () => Boolean(document.getElementById("install-app-title"));

/**
 * After a matrimony member logs in (website or installed app), asks once:
 * "Get alerts on your phone?" → Allow opens the phone's own permission
 * question. Browsers only allow that question after a tap, so this popup
 * gives the member that one tap. "Later" hides it for 2 days; it never shows
 * again once alerts are on or blocked.
 */
export default function PushPrompt() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open || SKIP_PATHS.some((path) => pathname?.startsWith(path))) return;
    if (!memberToken() || laterUntil() > Date.now()) return;

    let cancelled = false;
    let timer: number | undefined;
    const tryShow = async () => {
      if (cancelled || !memberToken()) return;
      if (installPopupOpen()) {
        timer = window.setTimeout(tryShow, 3000);
        return;
      }
      const state = await getPushState().catch(() => "unsupported" as const);
      if (!cancelled && state === "ask") setOpen(true);
    };
    timer = window.setTimeout(tryShow, SHOW_DELAY_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [pathname, open]);

  const later = () => {
    try {
      localStorage.setItem(LATER_KEY, String(Date.now() + LATER_MS));
    } catch {
      // ignore
    }
    setOpen(false);
  };

  const allow = async () => {
    const token = memberToken();
    if (!token) return setOpen(false);
    setBusy(true);
    setError("");
    try {
      const state = await enablePush(token);
      if (state === "on") {
        setDone(true);
        window.setTimeout(() => setOpen(false), 1800);
      } else if (state === "ask") {
        later(); // The member closed the phone's question without choosing.
      } else {
        setOpen(false); // Blocked or not available: don't ask again.
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not turn on alerts.");
    } finally {
      setBusy(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[10400] flex items-end justify-center bg-black/45 p-3 backdrop-blur-[2px] sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="push-prompt-title"
      onClick={(event) => {
        if (event.target === event.currentTarget && !busy && !done) later();
      }}
    >
      <div className="w-full max-w-sm overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div
          className="flex flex-col items-center px-6 pb-5 pt-7 text-center"
          style={{ backgroundImage: "linear-gradient(160deg, #8a0a24, #5a0012)" }}
        >
          <span className="flex h-[72px] w-[72px] items-center justify-center rounded-full border-2 border-[#e7c875] bg-white/10 shadow-lg">
            {done ? <Check className="h-9 w-9 text-[#ffe7a8]" /> : <Bell className="h-9 w-9 text-[#ffe7a8]" />}
          </span>
          <h2 id="push-prompt-title" className="mt-4 font-serif text-xl font-bold text-[#ffe7a8]">
            {done ? "Alerts are on" : "Get alerts on your phone"}
          </h2>
          <p className="mt-1.5 text-sm leading-5 text-white/85">
            {done
              ? "We will let you know when someone sends you an interest request."
              : "Know instantly when someone sends you an interest request or accepts yours. It's free."}
          </p>
        </div>

        {!done && (
          <div className="px-6 pb-6 pt-5">
            <p className="mb-4 text-center text-xs text-gray-500">
              Tap <b>Allow</b>, then choose <b>Allow</b> again when your phone asks.
            </p>
            {error && (
              <p role="alert" className="mb-3 text-center text-sm text-red-700">
                {error}
              </p>
            )}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={later}
                disabled={busy}
                className="flex-1 rounded-full border border-gray-200 px-4 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-60"
              >
                Later
              </button>
              <button
                type="button"
                onClick={() => void allow()}
                disabled={busy}
                className="flex-1 rounded-full px-4 py-3 text-sm font-bold text-white shadow-md transition hover:brightness-110 disabled:opacity-60"
                style={{ backgroundImage: "linear-gradient(180deg, #a3162f, #6b0016)" }}
              >
                {busy ? "Turning on…" : "🔔 Allow"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
