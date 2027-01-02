/**
 * Admin app "Switch to male / female profile": while a super admin views
 * the app as a test profile, this key says which one. The admin session
 * (adminToken / admin) stays, so switching back needs no new login.
 */
export const VIEW_AS_KEY = "avms_view_as";

export type ViewAs = "male" | "female";

export function readViewAs(): ViewAs | null {
  if (typeof window === "undefined") return null;
  try {
    const value = localStorage.getItem(VIEW_AS_KEY);
    return value === "male" || value === "female" ? value : null;
  } catch {
    return null;
  }
}
