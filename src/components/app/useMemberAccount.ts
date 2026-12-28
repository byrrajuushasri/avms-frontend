"use client";

import { useMemo, useSyncExternalStore } from "react";

export interface MemberAccount {
  loggedIn: boolean;
  firstName: string;
  profileHref: string | null;
}

const ACCOUNT_EVENT = "avms-account-change";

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
    if (!raw) return { loggedIn: false, firstName: "", profileHref: null };
    try {
      const user = JSON.parse(raw) as Record<string, unknown>;
      const isMember = user?.account_type === "matrimonial";
      const id = user?.matrimonial_id ?? user?.id;
      const name = String(user?.first_name || user?.full_name || user?.name || "").trim();
      return {
        loggedIn: isMember,
        firstName: name.split(/\s+/)[0] || "",
        profileHref: isMember && id != null ? `/profile/${encodeURIComponent(String(id))}` : null,
      };
    } catch {
      return { loggedIn: false, firstName: "", profileHref: null };
    }
  }, [raw]);
}

export function logoutMember() {
  localStorage.removeItem("access_token");
  localStorage.removeItem("user");
  window.dispatchEvent(new Event(ACCOUNT_EVENT));
}
