"use client";

import { useCallback, useEffect, useState } from "react";

/** Chrome / Edge / Samsung Internet install event (not in the TS DOM types). */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type Mode = "native" | "ios" | "manual" | "installed";

/** Time until which "Maybe Later" keeps the popup hidden (a new key, so the
 *  old 30-day "Maybe Later" from the first version no longer applies). */
const SNOOZE_KEY = "avms_install_later_until";
const INSTALLED_KEY = "avms_app_installed";
/** After "Maybe Later" / Close the popup comes back after this long. */
const SNOOZE_MS = 30 * 1000;
const AUTO_SHOW_DELAY_MS = 4000;
const INSTALL_HASH = "#install-app";

const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

const isIos = () => {
  const ua = navigator.userAgent;
  const iPadOs = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  return /iPhone|iPad|iPod/i.test(ua) || iPadOs;
};

const snoozedUntil = () => {
  try {
    return Number(localStorage.getItem(SNOOZE_KEY) || 0);
  } catch {
    return 0;
  }
};

/**
 * PWA support for the public website:
 * - registers the service worker (public/sw.js);
 * - shows an "Install Aarya Vysya App" popup; after "Maybe Later" it comes
 *   back 30 seconds later (also on the next page), never once installed or
 *   opened as the app;
 * - Android / Samsung / desktop Chrome: the native install prompt;
 *   iPhone / iPad: "Share → Add to Home Screen" steps;
 * - any link to "#install-app" (header "More → Install App") opens it.
 */
export default function InstallApp() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("manual");
  /** Bumped on every "Maybe Later" so the auto-show timer starts again. */
  const [laterCount, setLaterCount] = useState(0);

  // Service worker: register, and look for a newer version on every visit.
  useEffect(() => {
    if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .then((registration) => registration.update())
      .catch(() => {
        // The website works the same without it.
      });
  }, []);

  const currentMode = useCallback((): Mode => {
    if (isStandalone()) return "installed";
    if (deferred) return "native";
    if (isIos()) return "ios";
    return "manual";
  }, [deferred]);

  const openPopup = useCallback(() => {
    setMode(currentMode());
    setOpen(true);
  }, [currentMode]);

  // Browser says the site can be installed.
  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault(); // We show our own popup instead of the mini bar.
      setDeferred(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setDeferred(null);
      setOpen(false);
      try {
        localStorage.setItem(INSTALLED_KEY, "1");
      } catch {
        // ignore
      }
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  // Show the popup automatically, and again after each "Maybe Later".
  useEffect(() => {
    if (isStandalone()) return;
    let installed = false;
    try {
      installed = localStorage.getItem(INSTALLED_KEY) === "1";
    } catch {
      installed = false;
    }
    if (installed) return;
    if (!deferred && !isIos()) return; // Nothing the visitor can do right now.

    const delay = Math.max(AUTO_SHOW_DELAY_MS, snoozedUntil() - Date.now());
    const timer = window.setTimeout(openPopup, delay);
    return () => window.clearTimeout(timer);
  }, [deferred, openPopup, laterCount]);

  // "Install App" menu links (href="#install-app").
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a");
      if (!link || !link.getAttribute("href")?.endsWith(INSTALL_HASH)) return;
      event.preventDefault();
      openPopup();
    };
    document.addEventListener("click", onClick, true);
    // A shared link like aaryavysyamahasabha.com/#install-app opens it too.
    const timer =
      window.location.hash === INSTALL_HASH ? window.setTimeout(openPopup, 0) : undefined;
    return () => {
      document.removeEventListener("click", onClick, true);
      window.clearTimeout(timer);
    };
  }, [openPopup]);

  const dismiss = () => {
    setOpen(false);
    try {
      localStorage.setItem(SNOOZE_KEY, String(Date.now() + SNOOZE_MS));
    } catch {
      // ignore
    }
    setLaterCount((count) => count + 1);
  };

  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    const { outcome } = await deferred.userChoice;
    setDeferred(null); // The event can only be used once.
    setOpen(false);
    if (outcome === "dismissed") dismiss();
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[10500] flex items-end justify-center bg-black/45 p-3 backdrop-blur-[2px] sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-app-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) dismiss();
      }}
    >
      <div className="w-full max-w-sm overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex flex-col items-center px-6 pb-5 pt-7 text-center" style={{ backgroundImage: "linear-gradient(160deg, #8a0a24, #5a0012)" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/icon-192.png" alt="Aarya Vysya Mahasabha" width={84} height={84} className="h-[84px] w-[84px] rounded-[22px] border-2 border-[#e7c875] shadow-lg" />
          <h2 id="install-app-title" className="mt-4 font-serif text-xl font-bold text-[#ffe7a8]">
            {mode === "installed" ? "App already installed" : "Install Aarya Vysya App"}
          </h2>
          <p className="mt-1.5 text-sm leading-5 text-white/85">
            {mode === "installed"
              ? "You are using the Aarya Vysya Mahasabha app."
              : "Get the Aarya Vysya Mahasabha App on your mobile for quick and easy access!"}
          </p>
        </div>

        <div className="px-6 pb-6 pt-5">
          {mode === "ios" && (
            <ol className="mb-5 space-y-3 text-sm text-gray-700">
              <li className="flex items-center gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#800018] text-xs font-bold text-white">1</span>
                <span>
                  Tap the <b>Share</b> button
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="mx-1 inline h-5 w-5 align-[-4px] text-[#007aff]" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 3v12M7 8l5-5 5 5" strokeLinecap="round" strokeLinejoin="round" /><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" strokeLinecap="round" /></svg>
                  in Safari
                </span>
              </li>
              <li className="flex items-center gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#800018] text-xs font-bold text-white">2</span>
                <span>Select <b>Add to Home Screen</b> ➕</span>
              </li>
              <li className="flex items-center gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#800018] text-xs font-bold text-white">3</span>
                <span>Tap <b>Add</b></span>
              </li>
            </ol>
          )}

          {mode === "manual" && (
            <p className="mb-5 rounded-2xl bg-[#fff7e8] p-3 text-sm leading-5 text-gray-700">
              Open your browser menu <b>⋮</b> and choose <b>Install app</b> or <b>Add to Home screen</b>.
              If you don&apos;t see it, open this website in <b>Chrome</b>.
            </p>
          )}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={dismiss}
              className="flex-1 rounded-full border border-gray-200 px-4 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
            >
              {mode === "native" ? "Maybe Later" : "Close"}
            </button>
            {mode === "native" && (
              <button
                type="button"
                onClick={install}
                className="flex-1 rounded-full px-4 py-3 text-sm font-bold text-white shadow-md transition hover:brightness-110"
                style={{ backgroundImage: "linear-gradient(180deg, #a3162f, #6b0016)" }}
              >
                Install App
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
