"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff, Check } from "lucide-react";

import { disablePush, enablePush, getPushState, type PushState } from "@/lib/push";
import { readViewAs } from "@/lib/view-as";

const getToken = () => {
  try {
    return localStorage.getItem("access_token");
  } catch {
    return null;
  }
};

/** "Turn on phone alerts" card for logged-in members (Notifications page). */
export default function PushCard() {
  const [state, setState] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getPushState()
      // Hidden while a super admin views as a test profile (the phone keeps the admin alerts).
      .then((value) => active && setState(readViewAs() ? "off" : value))
      .catch(() => active && setState("unsupported"));
    return () => {
      active = false;
    };
  }, []);

  if (!state || state === "unsupported" || state === "off") return null;

  const turnOn = async () => {
    const token = getToken();
    if (!token) return;
    setBusy(true);
    setError("");
    try {
      setState(await enablePush(token));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not turn on alerts.");
    } finally {
      setBusy(false);
    }
  };

  const turnOff = async () => {
    setBusy(true);
    setError("");
    try {
      setState(await disablePush(getToken()));
    } finally {
      setBusy(false);
    }
  };

  if (state === "on") {
    return (
      <div className="mb-3 flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-2.5 text-sm text-green-800">
        <Check className="h-4 w-4 shrink-0" />
        <span className="flex-1 font-semibold">Alerts are on for this phone</span>
        <button type="button" onClick={() => void turnOff()} disabled={busy} className="text-xs font-semibold text-green-900 underline">
          Turn off
        </button>
      </div>
    );
  }

  if (state === "denied") {
    return (
      <div className="mb-3 flex gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        <BellOff className="mt-0.5 h-5 w-5 shrink-0" />
        <p>
          <b>Alerts are blocked.</b> Set <b>Notifications → Allow</b> for this site in your browser settings to get an
          alert when a new request arrives.
        </p>
      </div>
    );
  }

  return (
    <div className="mb-3 rounded-2xl border border-[#f0d48a] bg-[#fff8e8] p-4">
      <div className="flex gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#800018] text-white">
          <Bell className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-bold text-[#800018]">Turn on phone alerts</p>
          <p className="mt-0.5 text-sm text-[#6b5558]">
            Know instantly when you get a new interest request or your request is accepted. Completely free.
          </p>
        </div>
      </div>
      {state === "ios-install" ? (
        <p className="mt-3 rounded-lg bg-white px-3 py-2 text-sm text-[#6b5558]">
          On iPhone: first install the app with <b>Share → Add to Home Screen</b>, then open this page from the app.
        </p>
      ) : (
        <button
          type="button"
          onClick={() => void turnOn()}
          disabled={busy}
          className="mt-3 w-full rounded-lg bg-[#800018] py-2.5 text-sm font-bold text-white disabled:opacity-60"
        >
          {busy ? "Turning on…" : "🔔 Turn on alerts"}
        </button>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
