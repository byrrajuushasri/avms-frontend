import { ADMIN_BACKEND_URL, authHeaders } from "@/components/admin/admin-session";

/* =========================================================
   MATRIMONY ADMIN DATA
   Types, status rules, date ranges and API loaders shared by the
   Matrimony dashboard, profiles and invitations pages.
========================================================= */

export interface MatrimonyProfile {
  id: number;
  name?: string | null;
  full_name?: string | null;
  surname?: string | null;
  gender?: string | null;
  date_of_birth?: string | null;
  education?: string | null;
  occupation?: string | null;
  annual_income?: string | null;
  location?: string | null;
  address?: string | null;
  gotram?: string | null;
  mobile?: string | null;
  email?: string | null;
  photo?: string | null;
  status?: string | null;
  marital_status?: string | null;
  profile_category?: string | null;
  father_name?: string | null;
  approved_at?: string | null;
  expiry_date?: string | null;
  created_at?: string | null;
  registered_at?: string | null;
  /** Test (sandbox) profile: hidden from real members. */
  is_test?: boolean | number | null;
  [key: string]: unknown;
}

export interface InvitationParty {
  id: number;
  name: string | null;
  gender: string | null;
  photo: string | null;
  status: string | null;
  date_of_birth: string | null;
  location: string | null;
  deleted: boolean;
}

export interface Invitation {
  id: number;
  status: string;
  created_at: string;
  updated_at: string;
  sender: InvitationParty;
  receiver: InvitationParty;
}

export interface ProfileViews {
  tracked: boolean;
  total: number;
  unique: number;
  by_profile: { profile_id: number; views: number; viewers: number }[];
  by_day: { date: string; views: number }[];
}

export interface RequestCounts {
  profile_id: number;
  requests_sent: number;
  requests_sent_accepted: number;
  requests_received: number;
  requests_received_accepted: number;
}

/* ---------------- text & people ---------------- */

/** True for a test (sandbox) profile. */
export const isTestProfile = (profile: Pick<MatrimonyProfile, "is_test">) => !!Number(profile.is_test ?? 0);

export const clean = (value: unknown) => String(value ?? "").trim();
export const lower = (value: unknown) => clean(value).toLowerCase();

export type Gender = "male" | "female" | "unknown";

export const genderOf = (value: unknown): Gender => {
  const gender = lower(value);
  if (gender === "male" || gender === "m") return "male";
  if (gender === "female" || gender === "f") return "female";
  return "unknown";
};

export const GENDER_LABEL: Record<Gender, string> = {
  male: "Male",
  female: "Female",
  unknown: "Not set",
};

export const profileName = (profile: Pick<MatrimonyProfile, "name" | "full_name" | "surname">) =>
  [clean(profile.name) || clean(profile.full_name), clean(profile.surname)]
    .filter(Boolean)
    .join(" ") || "Unnamed profile";

export const formatProfileId = (id: number | string) => `#${id}`;

export const ageOf = (dateOfBirth: unknown): number | null => {
  const value = clean(dateOfBirth).slice(0, 10);
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return null;
  const today = new Date();
  let age = today.getFullYear() - year;
  if (today.getMonth() + 1 < month || (today.getMonth() + 1 === month && today.getDate() < day)) {
    age -= 1;
  }
  return age >= 0 && age < 120 ? age : null;
};

/* ---------------- status ---------------- */

/** Stored status: pending | approved | rejected | inactive (empty = pending). */
export const statusKey = (status: unknown) => lower(status) || "pending";

/**
 * Display state. An approved profile whose expiry date has passed is
 * "expired"; an approved profile still within its period is "active".
 */
export type ProfileState = "active" | "expired" | "pending" | "rejected" | "inactive" | "other";

export const profileState = (profile: MatrimonyProfile, now = Date.now()): ProfileState => {
  const status = statusKey(profile.status);
  if (status === "expired") return "expired";
  if (status === "approved") {
    const expiry = toTime(profile.expiry_date);
    return expiry && expiry < now ? "expired" : "active";
  }
  if (status === "pending" || status === "rejected" || status === "inactive") return status;
  return "other";
};

export const STATE_LABEL: Record<ProfileState, string> = {
  active: "Active",
  expired: "Expired",
  pending: "Pending",
  rejected: "Rejected",
  inactive: "Inactive",
  other: "Other",
};

/* ---------------- dates ---------------- */

export const toTime = (value: unknown) => {
  if (!value) return 0;
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  const time = (value instanceof Date ? value : new Date(String(value))).getTime();
  return Number.isFinite(time) ? time : 0;
};

export const registeredTime = (profile: MatrimonyProfile) =>
  toTime(profile.registered_at) || toTime(profile.created_at);

export const formatDate = (value: unknown) => {
  const time = toTime(value);
  if (!time) return "—";
  return new Date(time).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export const formatNumber = (value: number) => new Intl.NumberFormat("en-IN").format(value);

export type RangePreset = "today" | "7d" | "30d" | "90d" | "year" | "all" | "custom";

export const RANGE_PRESETS: { value: RangePreset; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "year", label: "This year" },
  { value: "all", label: "All time" },
  { value: "custom", label: "Custom" },
];

/** [start, end) in milliseconds. */
export interface DateRange {
  start: number;
  end: number;
}

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
const addDays = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

export function resolveRange(
  preset: RangePreset,
  customFrom: string,
  customTo: string,
  earliest: number,
): DateRange {
  const today = startOfDay(new Date());
  const tomorrow = addDays(today, 1).getTime();
  switch (preset) {
    case "today":
      return { start: today.getTime(), end: tomorrow };
    case "7d":
      return { start: addDays(today, -6).getTime(), end: tomorrow };
    case "30d":
      return { start: addDays(today, -29).getTime(), end: tomorrow };
    case "90d":
      return { start: addDays(today, -89).getTime(), end: tomorrow };
    case "year":
      return { start: new Date(today.getFullYear(), 0, 1).getTime(), end: tomorrow };
    case "custom": {
      const from = customFrom ? startOfDay(new Date(`${customFrom}T00:00:00`)) : addDays(today, -29);
      const to = customTo ? addDays(new Date(`${customTo}T00:00:00`), 1) : addDays(today, 1);
      return from.getTime() < to.getTime()
        ? { start: from.getTime(), end: to.getTime() }
        : { start: to.getTime(), end: from.getTime() };
    }
    case "all":
    default: {
      const first = earliest ? startOfDay(new Date(earliest)) : addDays(today, -364);
      return { start: first.getTime(), end: tomorrow };
    }
  }
}

/** The period of equal length directly before the range. */
export const previousRange = (range: DateRange): DateRange => ({
  start: range.start - (range.end - range.start),
  end: range.start,
});

export const inRange = (time: number, range: DateRange) =>
  time >= range.start && time < range.end;

/** Percentage change, or null when there is nothing to compare with. */
export const percentChange = (current: number, previous: number) =>
  previous > 0 ? Math.round(((current - previous) / previous) * 100) : null;

export type Granularity = "day" | "week" | "month" | "year";

export const GRANULARITIES: { value: Granularity; label: string }[] = [
  { value: "day", label: "Daily" },
  { value: "week", label: "Weekly" },
  { value: "month", label: "Monthly" },
  { value: "year", label: "Yearly" },
];

export const defaultGranularity = (range: DateRange): Granularity => {
  const days = (range.end - range.start) / 86_400_000;
  if (days <= 31) return "day";
  if (days <= 120) return "week";
  if (days <= 1100) return "month";
  return "year";
};

export interface Bucket {
  start: number;
  end: number;
  label: string;
  fullLabel: string;
}

const MAX_BUCKETS = 400;

export function makeBuckets(range: DateRange, granularity: Granularity): Bucket[] {
  const buckets: Bucket[] = [];
  let cursor = new Date(range.start);

  if (granularity === "week") {
    // Weeks start on Monday.
    const offset = (cursor.getDay() + 6) % 7;
    cursor = addDays(cursor, -offset);
  } else if (granularity === "month") {
    cursor = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  } else if (granularity === "year") {
    cursor = new Date(cursor.getFullYear(), 0, 1);
  }

  while (cursor.getTime() < range.end && buckets.length < MAX_BUCKETS) {
    let next: Date;
    let label: string;
    let fullLabel: string;
    if (granularity === "day") {
      next = addDays(cursor, 1);
      label = cursor.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
      fullLabel = cursor.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
    } else if (granularity === "week") {
      next = addDays(cursor, 7);
      label = cursor.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
      fullLabel = `Week of ${cursor.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`;
    } else if (granularity === "month") {
      next = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
      label = cursor.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
      fullLabel = cursor.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
    } else {
      next = new Date(cursor.getFullYear() + 1, 0, 1);
      label = String(cursor.getFullYear());
      fullLabel = String(cursor.getFullYear());
    }
    buckets.push({ start: cursor.getTime(), end: next.getTime(), label, fullLabel });
    cursor = next;
  }
  return buckets;
}

export const countByBucket = (buckets: Bucket[], times: number[]) => {
  const counts = buckets.map(() => 0);
  for (const time of times) {
    if (!time) continue;
    // Buckets are sorted; binary search keeps large ranges fast.
    let low = 0;
    let high = buckets.length - 1;
    while (low <= high) {
      const mid = (low + high) >> 1;
      if (time < buckets[mid].start) high = mid - 1;
      else if (time >= buckets[mid].end) low = mid + 1;
      else {
        counts[mid] += 1;
        break;
      }
    }
  }
  return counts;
};

/** The last `count` calendar months, oldest first. */
export const lastMonths = (count: number): Bucket[] => {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - count + 1, 1).getTime();
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime();
  return makeBuckets({ start, end }, "month");
};

/* ---------------- API ---------------- */

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${ADMIN_BACKEND_URL}${path}`, {
    headers: { Accept: "application/json", ...authHeaders() },
    cache: "no-store",
  });
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      data && typeof data === "object" && "message" in data
        ? (data as { message: unknown }).message
        : null;
    throw new Error(
      Array.isArray(message)
        ? message.join(", ")
        : typeof message === "string"
          ? message
          : `Request failed (HTTP ${response.status})`,
    );
  }
  return data as T;
}

export const loadProfiles = async () => {
  const data = await getJson<unknown>("/matrimonial-users");
  if (!Array.isArray(data)) throw new Error("The matrimonial profiles response has an invalid format.");
  // Leave out the hidden "Admin Preview" profiles behind Male App / Female App.
  return (data as MatrimonyProfile[]).filter((profile) => !isAdminPreview(profile));
};

/** The hidden sandbox profiles the admin app opens for "Male App / Female App". */
export const isAdminPreview = (profile: Pick<MatrimonyProfile, "email">) =>
  String(profile.email || "").toLowerCase().endsWith("@preview.avms.invalid");

export const loadInvitations = async () => {
  const data = await getJson<unknown>("/matrimonial-users/admin/invitations");
  if (!Array.isArray(data)) throw new Error("The invitations response has an invalid format.");
  return data as Invitation[];
};

export const loadProfileViews = () =>
  getJson<ProfileViews>("/matrimonial-users/admin/profile-views");

export const loadRequestCounts = async () => {
  const data = await getJson<unknown>("/matrimonial-users/admin/request-counts");
  return Array.isArray(data) ? (data as RequestCounts[]) : [];
};

/* ---------------- invitations ---------------- */

export type InvitationStatus = "pending" | "accepted" | "rejected" | "cancelled";

export const invitationStatus = (status: unknown): InvitationStatus => {
  const value = lower(status);
  if (value === "accepted" || value === "rejected" || value === "cancelled") return value;
  if (value === "canceled") return "cancelled";
  return "pending";
};

export const INVITATION_STATUS_LABEL: Record<InvitationStatus, string> = {
  pending: "Pending",
  accepted: "Accepted",
  rejected: "Rejected",
  cancelled: "Cancelled",
};
