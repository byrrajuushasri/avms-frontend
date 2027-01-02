"use client";

import { useMemo, useSyncExternalStore } from "react";

import { stopPushOnLogout } from "@/lib/push";
import { readViewAs, VIEW_AS_KEY } from "@/lib/view-as";
import { getStorageImageUrl } from "@/lib/storage-image-url";

const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "https://avms-backend-production.up.railway.app";

export interface MemberAccount {
  loggedIn: boolean;
  firstName: string;
  profileHref: string | null;
  /** The member's own photo (bottom-tab avatar), if any. */
  photoUrl: string | null;
}

export const ACCOUNT_EVENT = "avms-account-change";

const subscribe = (onChange: () => void) => {
  window.addEventListener("storage", onChange);
  window.addEventListener(ACCOUNT_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(ACCOUNT_EVENT, onChange);
  };
};

/** Same keys as the login page and the website header. */
const snapshot = () => {
  try {
    return localStorage.getItem("access_token") ? localStorage.getItem("user") || "{}" : "";
  } catch {
    return "";
  }
};

/** The logged-in matrimony member (from localStorage), or loggedIn: false. */
export function useMemberAccount(): MemberAccount {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "");
  return useMemo(() => {
    if (!raw) return { loggedIn: false, firstName: "", profileHref: null, photoUrl: null };
    try {
      const user = JSON.parse(raw) as Record<string, unknown>;
      const isMember = user?.account_type === "matrimonial";
      const id = user?.matrimonial_id ?? user?.id;
      const name = String(user?.first_name || user?.full_name || user?.name || "").trim();
      return {
        loggedIn: isMember,
        firstName: name.split(/\s+/)[0] || "",
        profileHref: isMember && id != null ? `/profile/${encodeURIComponent(String(id))}` : null,
        photoUrl: isMember
          ? getStorageImageUrl(typeof user?.photo === "string" ? user.photo : null, BACKEND_URL)
          : null,
      };
    } catch {
      return { loggedIn: false, firstName: "", profileHref: null, photoUrl: null };
    }
  }, [raw]);
}

export function logoutMember() {
  // A super admin viewing as a test profile shares this phone with their
  // admin alerts: leave the notifications on.
  if (readViewAs()) localStorage.removeItem(VIEW_AS_KEY);
  else stopPushOnLogout();
  localStorage.removeItem("access_token");
  localStorage.removeItem("user");
  window.dispatchEvent(new Event(ACCOUNT_EVENT));
}
