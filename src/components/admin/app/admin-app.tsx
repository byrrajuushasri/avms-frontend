"use client";

import { useState, useSyncExternalStore } from "react";
import { UserRound } from "lucide-react";

import { ADMIN_BACKEND_URL, readAdminUser } from "@/components/admin/admin-session";
import { profileName, type MatrimonyProfile, type ProfileState } from "@/components/admin/matrimony/data";
import { isAppMode } from "@/lib/app-mode";
import { getStorageImageUrl } from "@/lib/storage-image-url";

/*
 * Admin app: the simple phone screens (Profiles, Notify) that a super admin
 * sees in the installed app. On a computer, and for other admin roles, the
 * full admin panel stays as it is.
 */

export const ADMIN_APP_HOME = "/admin/app";

/** Installed app (or ?app-preview=1) and the signed-in admin is a super admin. */
export function isAdminApp(): boolean {
  return isAppMode() && readAdminUser()?.role === "super_admin";
}

const subscribe = (onChange: () => void) => {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
};

/** isAdminApp() as a hook (false on the server and during hydration). */
export function useAdminApp() {
  return useSyncExternalStore(subscribe, isAdminApp, () => false);
}

/** Tinted status chip used on the list and the profile screen. */
export const STATE_CHIP: Partial<Record<ProfileState, string>> = {
  pending: "bg-[#fdf0cf] text-[#7a5200]",
  expired: "bg-[#f1eeee] text-[#5f5557]",
  rejected: "bg-[#fde4e4] text-[#9b1c1c]",
  inactive: "bg-[#f1eeee] text-[#5f5557]",
};

/** Rounded-square profile photo; falls back to an outline icon. */
export function ProfilePhoto({
  profile,
  className,
}: {
  profile: Pick<MatrimonyProfile, "photo" | "name" | "full_name" | "surname">;
  className: string;
}) {
  const [failed, setFailed] = useState(false);
  const url = getStorageImageUrl(profile.photo, ADMIN_BACKEND_URL);
  if (url && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={url}
        alt={profileName(profile)}
        onError={() => setFailed(true)}
        className={`${className} object-cover object-top`}
      />
    );
  }
  return (
    <span className={`${className} flex items-center justify-center bg-[#f3eded] text-[#b5a4a6]`}>
      <UserRound className="h-1/2 w-1/2" strokeWidth={1.6} />
    </span>
  );
}
