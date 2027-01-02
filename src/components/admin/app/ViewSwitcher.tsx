"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { ADMIN_BACKEND_URL, authHeaders } from "@/components/admin/admin-session";
import { ACCOUNT_EVENT } from "@/components/app/useMemberAccount";
import { VIEW_AS_KEY, type ViewAs } from "@/lib/view-as";
import { ADMIN_APP_HOME } from "./admin-app";

type View = "admin" | ViewAs;

const OPTIONS: { value: View; label: string }[] = [
  { value: "admin", label: "Admin" },
  { value: "male", label: "Male profile" },
  { value: "female", label: "Female profile" },
];

/** Ends the test-profile session only (the phone's notifications are left alone). */
function leaveTestProfile() {
  localStorage.removeItem(VIEW_AS_KEY);
  localStorage.removeItem("access_token");
  localStorage.removeItem("user");
  window.dispatchEvent(new Event(ACCOUNT_EVENT));
}

/**
 * Super admin in the app: switch between the admin screens and the member
 * app as the male or female TEST profile (what a groom or a bride sees).
 */
export default function ViewSwitcher({ current }: { current: View | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState<View | null>(null);
  const [error, setError] = useState("");

  const choose = async (view: View) => {
    if (view === current || busy) return;
    setError("");
    if (view === "admin") {
      leaveTestProfile();
      router.push(ADMIN_APP_HOME);
      return;
    }
    setBusy(view);
    try {
      const response = await fetch(`${ADMIN_BACKEND_URL}/auth/admin/view-as`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ gender: view }),
        cache: "no-store",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data?.access_token || !data?.user) {
        const message = Array.isArray(data?.message) ? data.message[0] : data?.message;
        throw new Error(
          response.status === 401 || response.status === 403
            ? "Please log in again as super admin."
            : message || "Could not switch. Please try again.",
        );
      }
      localStorage.setItem("access_token", data.access_token);
      localStorage.setItem("user", JSON.stringify(data.user));
      localStorage.setItem(VIEW_AS_KEY, view);
      window.dispatchEvent(new Event(ACCOUNT_EVENT));
      router.push("/search");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not switch. Please try again.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="px-3 pb-2 pt-1">
      <div className="flex rounded-full bg-[#f4f1f1] p-1" role="radiogroup" aria-label="Switch view">
        {OPTIONS.map((option) => {
          const active = option.value === current;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={!!busy}
              onClick={() => void choose(option.value)}
              className={`flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full text-[13px] transition ${
                active ? "bg-[#800018] font-semibold text-white shadow-sm" : "font-medium text-[#4a3a3d]"
              }`}
            >
              {busy === option.value && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {option.label}
            </button>
          );
        })}
      </div>
      {error && (
        <p role="alert" className="mt-1.5 px-2 text-[12px] leading-snug text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
