/*
 * Registration validity API: 99-day free registration, 180-day
 * extensions (admin-approved volunteer contribution) and expiry reminders.
 */
import { ADMIN_BACKEND_URL, authHeaders } from "@/components/admin/admin-session";

export const REGISTRATION_POLICY = {
  freeTitle: "FREE REGISTRATION",
  free: "Registration is free and valid for up to 99 days.",
  extensionTitle: "FREE REGISTRATION EXTENSION",
  extension:
    "Registration may be extended by 180 days with volunteer contribution in three digits.",
} as const;

export type ReminderType = "30_days" | "15_days" | "7_days" | "3_days" | "1_day" | "expired";

export const REMINDER_LABEL: Record<ReminderType, string> = {
  "30_days": "30 days before",
  "15_days": "15 days before",
  "7_days": "7 days before",
  "3_days": "3 days before",
  "1_day": "1 day before",
  expired: "On expiry",
};

/** Short labels for the per-stage reminder list. */
export const REMINDER_SHORT: Record<ReminderType, string> = {
  "30_days": "30 days",
  "15_days": "15 days",
  "7_days": "7 days",
  "3_days": "3 days",
  "1_day": "1 day",
  expired: "Expiry day",
};

export interface RegistrationSummary {
  activeFree: number;
  activeTotal: number;
  expiringWithin30: number;
  expiringWithin15: number;
  expiringWithin7: number;
  expired: number;
  pendingRequests: number;
  approvedExtensions: number;
  extendedUsers: number;
}

export interface RegistrationRow {
  id: number;
  member_id: string | null;
  full_name: string | null;
  mobile: string | null;
  email: string | null;
  status: "Active" | "Expired";
  registration_date: string | null;
  original_expiry_date: string | null;
  current_expiry_date: string | null;
  days_remaining: number | null;
  state: "active" | "expired";
  registration_type: "Free" | "Extended";
  extension_count: number;
  extension_status: "None" | "Pending" | "Approved" | "Rejected";
  pending_request_id: number | null;
  last_reminder_at: string | null;
  last_reminder_type: ReminderType | null;
  next_reminder: { type: ReminderType; date: string } | null;
  reminder_schedule?: ReminderStageEntry[];
}

export type ReminderStageStatus = "sent" | "failed" | "sending" | "upcoming" | "skipped" | "missed";

export interface ReminderStageEntry {
  type: ReminderType;
  /** IST date (YYYY-MM-DD) the reminder is due. */
  date: string;
  status: ReminderStageStatus;
  sent_at: string | null;
}

export interface Paged<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ProfileRef {
  id: number;
  member_id: string | null;
  full_name: string | null;
  email: string | null;
  mobile: string | null;
  status: string | null;
  expiry_date: string | null;
  days_remaining: number | null;
}

export interface ExtensionRequest {
  id: number;
  profile_id: number;
  status: "Pending" | "Approved" | "Rejected";
  request_source: "user" | "admin";
  request_note: string | null;
  requested_at: string;
  extension_days: number;
  contribution_amount: string | null;
  contribution_date: string | null;
  contribution_reference: string | null;
  admin_notes: string | null;
  previous_expiry_date: string | null;
  new_expiry_date: string | null;
  decided_at: string | null;
  decided_by_name: string | null;
  confirmation_email_status: "sent" | "failed" | null;
  profile: ProfileRef | null;
  previous_extensions?: number;
}

export interface EmailReminder {
  id: number;
  profile_id: number;
  member_id: string | null;
  email: string | null;
  reminder_type: ReminderType;
  expiry_date: string;
  status: "sending" | "sent" | "failed";
  failure_reason: string | null;
  attempts: number;
  triggered_by: "auto" | "manual";
  sent_at: string | null;
  created_at: string;
  updated_at: string;
  profile: ProfileRef | null;
}

export interface UpcomingReminder {
  profile_id: number;
  member_id: string | null;
  full_name: string | null;
  email: string | null;
  current_expiry_date: string | null;
  reminder_type: ReminderType;
  scheduled_for: string;
}

export interface RemindersResponse extends Paged<EmailReminder> {
  counts: Partial<Record<"sent" | "failed" | "sending", number>>;
  upcoming: UpcomingReminder[];
}

export interface DailyRunResult {
  checked: number;
  expiredMarked: number;
  sent: number;
  failed: number;
  skippedDuplicates: number;
}

export interface OwnRegistration {
  status: string | null;
  registration: {
    registration_date: string | null;
    original_expiry_date: string | null;
    current_expiry_date: string | null;
    days_remaining: number | null;
    state: "active" | "expired";
    registration_type: "Free" | "Extended";
  } | null;
  pending_request: ExtensionRequest | null;
  extensions: {
    id: number;
    approved_at: string | null;
    previous_expiry_date: string | null;
    new_expiry_date: string | null;
    extension_days: number;
  }[];
}

const errorMessage = (data: unknown, status: number) => {
  const message =
    data && typeof data === "object" && "message" in data
      ? (data as { message: unknown }).message
      : null;
  if (Array.isArray(message)) return message.join(", ");
  if (typeof message === "string") return message;
  return `Request failed (HTTP ${status})`;
};

async function request<T>(
  base: string,
  path: string,
  init: RequestInit & { headers?: Record<string, string> } = {},
): Promise<T> {
  const response = await fetch(`${base}${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
    },
    cache: "no-store",
  });
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new Error(errorMessage(data, response.status));
  return data as T;
}

const admin = <T,>(path: string, init: RequestInit = {}) =>
  request<T>(ADMIN_BACKEND_URL, `/matrimony-registrations/admin${path}`, {
    ...init,
    headers: authHeaders(),
  });

const query = (params: Record<string, string | number | boolean | undefined>) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "" && value !== "all") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
};

/* ---------------- admin ---------------- */

export const fetchRegistrationSummary = () => admin<RegistrationSummary>("/summary");

export type RegistrationFilter = "all" | "active" | "expiring" | "expired" | "pending" | "extended";
export type RegistrationSort = "expiry_asc" | "expiry_desc" | "registered_desc" | "name";

export const fetchRegistrations = (params: {
  search?: string;
  filter?: RegistrationFilter;
  sort?: RegistrationSort;
  page?: number;
  limit?: number;
  all?: boolean;
}) => admin<Paged<RegistrationRow>>(`/registrations${query(params)}`);

export const fetchExtensionRequests = (status: "Pending" | "Approved" | "Rejected" | "all" = "Pending") =>
  admin<ExtensionRequest[]>(`/extension-requests${query({ status: status === "all" ? "any" : status })}`);

export const fetchExtensionHistory = (params: {
  search?: string;
  status?: string;
  page?: number;
  limit?: number;
  all?: boolean;
}) => admin<Paged<ExtensionRequest>>(`/extension-history${query(params)}`);

export const fetchProfileExtensions = (profileId: number) =>
  admin<ExtensionRequest[]>(`/profiles/${profileId}/extensions`);

export const createExtensionRequest = (profileId: number, note?: string) =>
  admin<{ data: ExtensionRequest }>(`/profiles/${profileId}/extension-requests`, {
    method: "POST",
    body: JSON.stringify({ note }),
  });

export const approveExtension = (
  requestId: number,
  body: {
    contribution_amount: string;
    contribution_date: string;
    contribution_reference?: string;
    admin_notes?: string;
  },
) =>
  admin<{ message: string; data: ExtensionRequest }>(`/extension-requests/${requestId}/approve`, {
    method: "PUT",
    body: JSON.stringify(body),
  });

export const rejectExtension = (requestId: number, adminNotes?: string) =>
  admin<{ message: string }>(`/extension-requests/${requestId}/reject`, {
    method: "PUT",
    body: JSON.stringify({ admin_notes: adminNotes }),
  });

export const fetchReminders = (params: {
  status?: string;
  type?: string;
  search?: string;
  page?: number;
  limit?: number;
}) => admin<RemindersResponse>(`/reminders${query(params)}`);

export const resendReminder = (id: number) =>
  admin<{ success: boolean; message: string }>(`/reminders/${id}/resend`, { method: "POST" });

export const runDailyCheck = () =>
  admin<DailyRunResult>("/run-daily-check", { method: "POST" });

/* ---------------- Matrimony user ---------------- */

const userBase = () =>
  (
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "https://avms-backend-production.up.railway.app"
  ).replace(/\/+$/, "");

const userHeaders = (): Record<string, string> => {
  const token = typeof window === "undefined" ? null : localStorage.getItem("access_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const fetchOwnRegistration = () =>
  request<OwnRegistration>(userBase(), "/matrimony-registrations/me", { headers: userHeaders() });

export const requestOwnExtension = (note?: string) =>
  request<{ message: string }>(userBase(), "/matrimony-registrations/me/extension-request", {
    method: "POST",
    headers: userHeaders(),
    body: JSON.stringify({ note }),
  });

/** For expired registrations, which cannot sign in. */
export const requestExtensionWithCredentials = (body: { email: string; password: string; note?: string }) =>
  request<{ message: string }>(userBase(), "/matrimony-registrations/extension-request", {
    method: "POST",
    body: JSON.stringify(body),
  });

/* ---------------- formatting ---------------- */

export const formatIstDate = (value: string | null | undefined) => {
  if (!value) return "—";
  const date = new Date(value.length === 10 ? `${value}T00:00:00+05:30` : value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
};

export const formatIstDateTime = (value: string | null | undefined) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
};

export const daysLabel = (days: number | null) => {
  if (days === null) return "—";
  if (days < 0) return `Expired ${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"} ago`;
  if (days === 0) return "Expires today";
  return `${days} day${days === 1 ? "" : "s"} left`;
};

export const todayIst = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
