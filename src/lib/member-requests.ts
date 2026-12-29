/**
 * Interest requests of the logged-in matrimony member (app notifications,
 * bottom-tab badge). Same endpoints as the Profiles page.
 */
import { getStorageImageUrl } from "@/lib/storage-image-url";

export const MEMBER_API_BASE_URL = (
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "https://avms-backend-production.up.railway.app"
).replace(/\/+$/, "");

export type RequestStatus = "Pending" | "Accepted" | "Rejected";

export interface RequestProfile {
  id?: number | string;
  name?: string | null;
  full_name?: string | null;
  surname?: string | null;
  photo?: string | null;
}

export interface MemberRequest {
  id: number;
  status: RequestStatus;
  created_at?: string;
  profile: RequestProfile | null;
}

/** Fired after a request is accepted, so the tab badge updates at once. */
export const REQUESTS_CHANGED_EVENT = "avms-requests-change";

const normalizeStatus = (status: unknown): RequestStatus => {
  const value = String(status || "Pending").toLowerCase();
  if (value === "accepted") return "Accepted";
  if (value === "rejected") return "Rejected";
  return "Pending";
};

const toList = (data: unknown): MemberRequest[] => {
  const raw = Array.isArray(data)
    ? data
    : data && typeof data === "object"
      ? ((data as Record<string, unknown>).requests ?? (data as Record<string, unknown>).data)
      : [];
  return (Array.isArray(raw) ? raw : []).map((item) => ({
    ...(item as MemberRequest),
    status: normalizeStatus((item as MemberRequest).status),
  }));
};

const errorMessage = (data: unknown, fallback: string) => {
  const message = (data as { message?: unknown } | null)?.message;
  return Array.isArray(message) ? message.join(", ") : typeof message === "string" && message ? message : fallback;
};

export async function fetchMemberRequests(token: string) {
  const headers = { Authorization: `Bearer ${token}`, Accept: "application/json" };
  const [receivedResponse, sentResponse] = await Promise.all([
    fetch(`${MEMBER_API_BASE_URL}/matrimonial-users/requests/received`, { cache: "no-store", headers }),
    fetch(`${MEMBER_API_BASE_URL}/matrimonial-users/requests/sent`, { cache: "no-store", headers }),
  ]);
  const [received, sent] = await Promise.all([
    receivedResponse.json().catch(() => null),
    sentResponse.json().catch(() => null),
  ]);
  if (!receivedResponse.ok) throw new Error(errorMessage(received, "Could not load your notifications."));
  if (!sentResponse.ok) throw new Error(errorMessage(sent, "Could not load your notifications."));
  return { received: toList(received), sent: toList(sent) };
}

export async function acceptMemberRequest(token: string, requestId: number) {
  const response = await fetch(`${MEMBER_API_BASE_URL}/matrimonial-users/requests/${requestId}/accept`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(errorMessage(data, "Could not accept this request."));
  window.dispatchEvent(new Event(REQUESTS_CHANGED_EVENT));
  return data;
}

export const requestProfileName = (profile: RequestProfile | null) => {
  const name = profile?.name?.trim() || profile?.full_name?.trim() || "";
  const surname = profile?.surname?.trim() || "";
  if (!name) return surname || "A member";
  return surname && !name.toLowerCase().endsWith(surname.toLowerCase()) ? `${name} ${surname}` : name;
};

export const requestProfilePhoto = (profile: RequestProfile | null) =>
  getStorageImageUrl(profile?.photo, MEMBER_API_BASE_URL) || "/images/default-profile.jpg";
