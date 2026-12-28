"use client";

import { useCallback, useEffect, useState } from "react";

/** Chrome / Edge / Samsung Internet install event (not in the TS DOM types). */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type Help = "ios" | "manual" | "installed";

const NEVER_KEY = "avms_install_never";
const SNOOZE_KEY = "avms_install_snoozed_until";
const INSTALLED_KEY = "avms_app_installed";
/** First appearance after the page opens. */
const FIRST_DELAY_MS = 3000;
/** After × the bar comes back this much later (also after a page change). */
const SNOOZE_MS = 2 * 60 * 1000;
const INSTALL_HASH = "#install-app";

const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

const isIos = () => {
  const ua = navigator.userAgent;
  const iPadOs = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  return /iPhone|iPad|iPod/i.test(ua) || iPadOs;
};

const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const write = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private mode: the bar simply shows again next time.
  }
};

/**
 * PWA support for the public website:
 * - registers the service worker (public/sw.js);
 * - a small "Install app" bar at the bottom (not a blocking popup). × hides
 *   it for 2 minutes; ticking "Don't show again" hides it for good. Never
 *   shown in the installed app;
 * - Android / Samsung / desktop Chrome: the native install prompt;
 *   iPhone / iPad: "Share → Add to Home Screen" steps;
 * - links to "#install-app" (header "More → Install App") always work.
 */
export default function InstallApp() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [barVisible, setBarVisible] = useState(false);
  const [help, setHelp] = useState<Help | null>(null);
  const [neverAgain, setNeverAgain] = useState(false);
  const [snoozeCount, setSnoozeCount] = useState(0);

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

  // Browser says the site can be installed / was installed.
  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault(); // We show our own bar instead of Chrome's.
      setDeferred(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setDeferred(null);
      setBarVisible(false);
      setHelp(null);
      write(INSTALLED_KEY, "1");
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  // Show the bar (first time after 3 s; after × once the 2 minutes are over).
  useEffect(() => {
    if (isStandalone() || read(INSTALLED_KEY) === "1" || read(NEVER_KEY) === "1") return;
    if (!deferred && !isIos()) return; // Nothing the visitor can do on this browser.

    const snoozedUntil = Number(read(SNOOZE_KEY) || 0);
    const delay = Math.max(FIRST_DELAY_MS, snoozedUntil - Date.now());
    const timer = window.setTimeout(() => setBarVisible(true), delay);
    return () => window.clearTimeout(timer);
  }, [deferred, snoozeCount]);

  const installNow = useCallback(async () => {
    if (isStandalone()) {
      setHelp("installed");
      return;
    }
    if (deferred) {
      setHelp(null);
      await deferred.prompt();
      const { outcome } = await deferred.userChoice;
      setDeferred(null); // The event can be used only once.
      setBarVisible(false);
      if (outcome === "dismissed") {
        write(SNOOZE_KEY, String(Date.now() + SNOOZE_MS));
        setSnoozeCount((count) => count + 1);
      }
      return;
    }
    setHelp(isIos() ? "ios" : "manual");
  }, [deferred]);

  // "Install App" menu links (href="#install-app").
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a");
      if (!link || !link.getAttribute("href")?.endsWith(INSTALL_HASH)) return;
      event.preventDefault();
      void installNow();
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [installNow]);

  const close = () => {
    setBarVisible(false);
    setHelp(null);
    if (neverAgain) {
      write(NEVER_KEY, "1");
      return;
    }
    write(SNOOZE_KEY, String(Date.now() + SNOOZE_MS));
    setSnoozeCount((count) => count + 1);
  };

  if (!barVisible && !help) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[88px] z-[10500] flex flex-col items-center gap-2 px-3 sm:bottom-5">
      {help && (
        <div
          role="dialog"
          aria-labelledby="install-help-title"
          className="pointer-events-auto w-full max-w-sm rounded-2xl border border-[#ecd9c0] bg-white p-4 shadow-[0_10px_30px_rgba(0,0,0,0.25)]"
        >
          <div className="mb-2 flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/icon-192.png" alt="" width={40} height={40} className="h-10 w-10 rounded-xl" />
            <p id="install-help-title" className="flex-1 font-serif text-base font-bold text-[#800018]">
              {help === "installed" ? "App already installed" : "Install Aarya Vysya App"}
            </p>
            <button type="button" onClick={() => setHelp(null)} aria-label="Close" className="rounded-full p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600">
              ✕
            </button>
          </div>
          {help === "ios" && (
            <ol className="space-y-2 text-sm text-gray-700">
              <li className="flex items-center gap-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#800018] text-xs font-bold text-white">1</span>
                <span>
                  Tap the <b>Share</b> button
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="mx-1 inline h-5 w-5 align-[-4px] text-[#007aff]" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 3v12M7 8l5-5 5 5" strokeLinecap="round" strokeLinejoin="round" /><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" strokeLinecap="round" /></svg>
                  in Safari
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#800018] text-xs font-bold text-white">2</span>
                <span>Select <b>Add to Home Screen</b> ➕</span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#800018] text-xs font-bold text-white">3</span>
                <span>Tap <b>Add</b></span>
              </li>
            </ol>
          )}
          {help === "manual" && (
            <p className="text-sm leading-5 text-gray-700">
              Open your browser menu <b>⋮</b> and choose <b>Install app</b> or <b>Add to Home screen</b>.
              If you don&apos;t see it, open this website in <b>Chrome</b>.
            </p>
          )}
          {help === "installed" && (
            <p className="text-sm leading-5 text-gray-700">You are using the Aarya Vysya Mahasabha app.</p>
          )}
        </div>
      )}

      {barVisible && (
        <div
          role="region"
          aria-label="Install Aarya Vysya app"
          className="pointer-events-auto flex items-center gap-1 rounded-full py-1.5 pl-1.5 pr-2 text-white shadow-[0_8px_24px_rgba(0,0,0,0.3)]"
          style={{ backgroundImage: "linear-gradient(180deg, #2b0a10, #14050a)" }}
        >
          <button
            type="button"
            onClick={() => void installNow()}
            className="flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-bold transition hover:bg-white/10"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/icon-192.png" alt="" width={24} height={24} className="h-6 w-6 rounded-md" />
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 text-[#ffd76a]" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M12 4v11M7 10l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" /><path d="M5 20h14" strokeLinecap="round" /></svg>
            Install app
          </button>
          <label className="flex cursor-pointer select-none items-center gap-1.5 rounded-full px-2 py-1.5 text-xs text-white/80 hover:bg-white/10">
            <input
              type="checkbox"
              checked={neverAgain}
              onChange={(event) => setNeverAgain(event.target.checked)}
              className="h-3.5 w-3.5 accent-[#e7c875]"
            />
            Don&apos;t show again
          </label>
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="flex h-7 w-7 items-center justify-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
