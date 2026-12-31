import { recordAdminLogout } from "@/lib/admin-logs";

/* =========================================================
   ADMIN SESSION HELPERS

   The admin session uses its own keys ("adminToken", "token",
   "admin"). The website's member login uses "access_token" and
   "user", so both can be signed in at the same time without
   replacing each other.
========================================================= */

export interface AdminUser {
  id?: number | string;
  member_id?: string;
  full_name?: string;
  name?: string;
  email?: string;
  mobile?: string;
  role?: string;
  sangham?: string | null;
  sangam?: string | null;
  district?: string | null;
  mandal?: string | null;
  photo?: string | null;
}

export const ADMIN_BACKEND_URL = (
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "https://avms-backend-production.up.railway.app"
).replace(/\/+$/, "");

export function getAdminToken(): string | null {
  if (typeof window === "undefined") return null;
  return (
    localStorage.getItem("adminToken") ||
    localStorage.getItem("token")
  );
}

/**
 * Older admin logins also wrote their token into the member keys. Removes
 * those copies (once), so the website no longer treats the admin as a
 * logged-in member. A real member login is left alone.
 */
export function separateLegacySessions(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const adminToken = localStorage.getItem("adminToken") || localStorage.getItem("token");
    const memberToken = localStorage.getItem("access_token");
    if (!adminToken || !memberToken || memberToken !== adminToken) return false;
    localStorage.removeItem("access_token");
    if (localStorage.getItem("user") === localStorage.getItem("admin")) localStorage.removeItem("user");
    return true;
  } catch {
    return false;
  }
}

export function readAdminUser(): AdminUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("admin");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return (parsed?.user ?? parsed) as AdminUser;
  } catch {
    return null;
  }
}

export function clearAdminSession() {
  ["adminToken", "token", "admin"].forEach((key) =>
    localStorage.removeItem(key),
  );
}

export async function logoutAdmin() {
  try {
    await recordAdminLogout();
  } catch (error) {
    console.error("Failed to record admin logout:", error);
  }
  clearAdminSession();
}

export function getRoleLabel(role?: string | null) {
  switch (role) {
    case "super_admin":
      return "Super Admin";
    case "state_admin":
      return "State Admin";
    case "district_admin":
      return "District Admin";
    case "mandal_admin":
      return "Mandal Admin";
    case "sangam_admin":
      return "Sangham Admin";
    default:
      return "Admin";
  }
}

export function getInitials(name?: string | null) {
  const parts = String(name || "Admin")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return (parts[0]?.[0] || "A").toUpperCase() + (parts[1]?.[0] || "").toUpperCase();
}

export function authHeaders(): Record<string, string> {
  const token = getAdminToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/** Accepts [], {data: []}, {members: []}, {results: []}, {profiles: []}. */
export function toArray<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (payload && typeof payload === "object") {
    const record = payload as Record<string, unknown>;
    for (const key of ["data", "members", "results", "profiles", "items"]) {
      if (Array.isArray(record[key])) return record[key] as T[];
    }
  }
  return [];
}
