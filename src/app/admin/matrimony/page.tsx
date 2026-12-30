"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  Ban,
  BriefcaseBusiness,
  CalendarDays,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Eye,
  FilterX,
  GraduationCap,
  LayoutGrid,
  List,
  Mail,
  MapPin,
  MoreHorizontal,
  Pencil,
  Phone,
  Plus,
  Power,
  FlaskConical,
  RefreshCw,
  Search,
  Send,
  SlidersHorizontal,
  Trash2,
  XCircle,
  type LucideIcon,
} from "lucide-react";

import AdminDialog, { type AdminDialogOptions } from "@/components/admin/AdminDialog";
import { ADMIN_BACKEND_URL, authHeaders, getInitials } from "@/components/admin/admin-session";
import {
  ageOf,
  clean,
  formatDate,
  formatNumber,
  formatProfileId,
  genderOf,
  GENDER_LABEL,
  loadProfiles,
  loadProfileViews,
  loadRequestCounts,
  lower,
  profileName,
  profileState,
  registeredTime,
  STATE_LABEL,
  type MatrimonyProfile,
  isTestProfile,
  type ProfileState,
  type RequestCounts,
} from "@/components/admin/matrimony/data";
import { EmptyState, Segmented, SkeletonRows, STATUS_COLORS } from "@/components/admin/ui";
import { getStorageImageUrl } from "@/lib/storage-image-url";

/* =========================================================
   TYPES & CONSTANTS
========================================================= */

type Profile = MatrimonyProfile & {
  state: ProfileState;
  age: number | null;
  registered: number;
  counts?: RequestCounts;
  views?: number;
};

type StatusFilter = "all" | "active" | "pending" | "approved" | "rejected" | "inactive" | "expired";
type GenderFilter = "all" | "male" | "female";
type SortKey = "newest" | "oldest" | "name" | "age-asc" | "age-desc" | "invitations" | "views";
type ViewMode = "cards" | "table";

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "inactive", label: "Inactive" },
  { value: "expired", label: "Expired" },
];

const SORTS: { value: SortKey; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "name", label: "Name A–Z" },
  { value: "age-asc", label: "Age: youngest" },
  { value: "age-desc", label: "Age: oldest" },
  { value: "invitations", label: "Most invitations" },
  { value: "views", label: "Most viewed" },
];

const STATE_META: Record<ProfileState, { color: string; icon: LucideIcon }> = {
  active: { color: STATUS_COLORS.good, icon: CheckCircle2 },
  pending: { color: STATUS_COLORS.warning, icon: Clock },
  expired: { color: STATUS_COLORS.serious, icon: CalendarClock },
  inactive: { color: STATUS_COLORS.neutral, icon: Ban },
  rejected: { color: STATUS_COLORS.critical, icon: XCircle },
  other: { color: STATUS_COLORS.neutral, icon: Clock },
};

const VIEW_KEY = "admin_matrimony_view";

const inputClass =
  "h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none transition focus:border-[#8B1E3F] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200";

const matchesStatus = (profile: Profile, filter: StatusFilter) => {
  if (filter === "all") return true;
  if (filter === "approved") return profile.state === "active" || profile.state === "expired";
  return profile.state === filter;
};

/* =========================================================
   URL FILTERS (?status= ?gender= ?search= ?sort=)
========================================================= */

type UrlFilterValues = { status: StatusFilter; gender: GenderFilter; search: string | null; sort: SortKey | null };

function UrlFilters({ onApply }: { onApply: (filters: UrlFilterValues) => void }) {
  const params = useSearchParams();
  const status = params.get("status");
  const gender = params.get("gender");
  const search = params.get("search");
  const sort = params.get("sort");

  useEffect(() => {
    const statusValue = lower(status) as StatusFilter;
    const genderValue = lower(gender) as GenderFilter;
    onApply({
      status: STATUS_FILTERS.some((item) => item.value === statusValue) ? statusValue : "all",
      gender: genderValue === "male" || genderValue === "female" ? genderValue : "all",
      search,
      sort: SORTS.some((item) => item.value === sort) ? (sort as SortKey) : null,
    });
  }, [status, gender, search, sort, onApply]);

  return null;
}

/* =========================================================
   PAGE
========================================================= */

export default function MatrimonyProfilesPage() {
  const [profiles, setProfiles] = useState<MatrimonyProfile[]>([]);
  const [counts, setCounts] = useState<Map<number, RequestCounts>>(new Map());
  const [views, setViews] = useState<Map<number, number> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [loadedAt, setLoadedAt] = useState(0);

  const [view, setView] = useState<ViewMode>("cards");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [gender, setGender] = useState<GenderFilter>("all");
  const [sort, setSort] = useState<SortKey>("newest");
  const [showFilters, setShowFilters] = useState(false);
  const [ageMin, setAgeMin] = useState("");
  const [ageMax, setAgeMax] = useState("");
  const [education, setEducation] = useState("");
  const [occupation, setOccupation] = useState("");
  const [location, setLocation] = useState("");
  const [profileId, setProfileId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);

  const [busyId, setBusyId] = useState<number | null>(null);
  const [dialog, setDialog] = useState<AdminDialogOptions | null>(null);

  /* ---------------- load ---------------- */

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const [profileResult, countResult, viewResult] = await Promise.allSettled([
      loadProfiles(),
      loadRequestCounts(),
      loadProfileViews(),
    ]);
    if (profileResult.status === "fulfilled") setProfiles(profileResult.value);
    else setError(profileResult.reason instanceof Error ? profileResult.reason.message : "Unable to load profiles.");
    setCounts(new Map(countResult.status === "fulfilled" ? countResult.value.map((row) => [row.profile_id, row]) : []));
    setViews(
      viewResult.status === "fulfilled" && viewResult.value.tracked
        ? new Map(viewResult.value.by_profile.map((row) => [row.profile_id, row.views]))
        : null,
    );
    setLoadedAt(Date.now());
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    const saved = localStorage.getItem(VIEW_KEY);
    if (saved === "cards" || saved === "table") setView(saved);
  }, [load]);

  const changeView = (mode: ViewMode) => {
    setView(mode);
    localStorage.setItem(VIEW_KEY, mode);
  };

  const applyUrlFilters = useCallback((filters: UrlFilterValues) => {
    setStatus(filters.status);
    setGender(filters.gender);
    if (filters.search !== null) setSearch(filters.search);
    if (filters.sort) setSort(filters.sort);
    setPage(1);
  }, []);

  /* ---------------- derived ---------------- */

  const enriched = useMemo<Profile[]>(
    () =>
      profiles.map((profile) => ({
        ...profile,
        state: profileState(profile, loadedAt),
        age: ageOf(profile.date_of_birth),
        registered: registeredTime(profile),
        counts: counts.get(profile.id),
        views: views ? (views.get(profile.id) ?? 0) : undefined,
      })),
    [profiles, counts, views, loadedAt],
  );

  const options = useMemo(() => {
    const distinct = (key: "education" | "occupation") =>
      [...new Set(profiles.map((profile) => clean(profile[key])).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    return { education: distinct("education"), occupation: distinct("occupation") };
  }, [profiles]);

  const baseFiltered = useMemo(() => {
    const term = lower(search).replace(/^#/, "");
    const min = ageMin ? Number(ageMin) : null;
    const max = ageMax ? Number(ageMax) : null;
    const fromTime = from ? new Date(`${from}T00:00:00`).getTime() : 0;
    const toLimit = to ? new Date(`${to}T00:00:00`).getTime() + 86_400_000 : 0;
    const id = clean(profileId).replace(/^#/, "");
    const place = lower(location);

    return enriched.filter((profile) => {
      if (gender !== "all" && genderOf(profile.gender) !== gender) return false;
      if (min !== null && (profile.age === null || profile.age < min)) return false;
      if (max !== null && (profile.age === null || profile.age > max)) return false;
      if (education && clean(profile.education) !== education) return false;
      if (occupation && clean(profile.occupation) !== occupation) return false;
      if (place && ![profile.location, profile.address].some((value) => lower(value).includes(place))) return false;
      if (id && String(profile.id) !== id) return false;
      if (fromTime && profile.registered < fromTime) return false;
      if (toLimit && profile.registered >= toLimit) return false;
      if (!term) return true;
      return [
        String(profile.id),
        profileName(profile),
        profile.email,
        profile.mobile,
        profile.gotram,
        profile.location,
        profile.occupation,
        profile.education,
        profile.father_name,
        profile.profile_category,
      ].some((value) => lower(value).includes(term));
    });
  }, [enriched, search, gender, ageMin, ageMax, education, occupation, location, profileId, from, to]);

  const statusCounts = useMemo(() => {
    const result = Object.fromEntries(STATUS_FILTERS.map((item) => [item.value, 0])) as Record<StatusFilter, number>;
    baseFiltered.forEach((profile) => {
      STATUS_FILTERS.forEach((item) => {
        if (matchesStatus(profile, item.value)) result[item.value] += 1;
      });
    });
    return result;
  }, [baseFiltered]);

  const filtered = useMemo(() => {
    const list = baseFiltered.filter((profile) => matchesStatus(profile, status));
    const invitations = (profile: Profile) =>
      (profile.counts?.requests_sent ?? 0) + (profile.counts?.requests_received ?? 0);
    const sorters: Record<SortKey, (a: Profile, b: Profile) => number> = {
      newest: (a, b) => b.registered - a.registered,
      oldest: (a, b) => a.registered - b.registered,
      name: (a, b) => profileName(a).localeCompare(profileName(b)),
      "age-asc": (a, b) => (a.age ?? 999) - (b.age ?? 999),
      "age-desc": (a, b) => (b.age ?? -1) - (a.age ?? -1),
      invitations: (a, b) => invitations(b) - invitations(a),
      views: (a, b) => (b.views ?? 0) - (a.views ?? 0),
    };
    return [...list].sort(sorters[sort]);
  }, [baseFiltered, status, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const rows = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const advancedCount = [ageMin, ageMax, education, occupation, location, profileId, from, to].filter(Boolean).length;
  const hasFilters = !!search || status !== "all" || gender !== "all" || advancedCount > 0;

  const resetFilters = () => {
    setSearch("");
    setStatus("all");
    setGender("all");
    setAgeMin("");
    setAgeMax("");
    setEducation("");
    setOccupation("");
    setLocation("");
    setProfileId("");
    setFrom("");
    setTo("");
    setPage(1);
  };

  const withReset = <T,>(setter: (value: T) => void) => (value: T) => {
    setter(value);
    setPage(1);
  };

  /* ---------------- actions (same endpoints as before) ---------------- */

  const request = async (path: string, method: string, body?: unknown) => {
    const response = await fetch(`${ADMIN_BACKEND_URL}/matrimonial-users/${path}`, {
      method,
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(
        Array.isArray(data?.message) ? data.message.join(", ") : data?.message || `Request failed (${response.status})`,
      );
    }
    return data;
  };

  const updateLocal = (id: number, patch: Partial<MatrimonyProfile>) =>
    setProfiles((list) => list.map((item) => (item.id === id ? { ...item, ...patch } : item)));

  const setProfileStatus = async (profile: Profile, next: "Approved" | "Rejected" | "Inactive") => {
    setBusyId(profile.id);
    try {
      const data =
        next === "Approved" && profile.state === "pending"
          ? await request(`${profile.id}/approve`, "PUT")
          : await request(`${profile.id}/status`, "PUT", { status: next });
      updateLocal(profile.id, {
        status: data?.data?.status || next,
        approved_at: data?.data?.approved_at ?? profile.approved_at,
        expiry_date: data?.data?.expiry_date ?? (next === "Approved" ? profile.expiry_date : null),
      });
      setDialog({
        title: "Status updated",
        message:
          data?.message ||
          (next === "Approved" ? `${profileName(profile)} is now approved.` : `${profileName(profile)} is now ${next.toLowerCase()}.`),
        tone: "success",
      });
    } catch (err) {
      setDialog({ title: "Unable to update status", message: err instanceof Error ? err.message : "Please try again.", tone: "error" });
    } finally {
      setBusyId(null);
    }
  };

  const toggleTest = async (profile: Profile) => {
    setBusyId(profile.id);
    try {
      const next = !isTestProfile(profile);
      const data = await request(`${profile.id}/test`, "PUT", { is_test: next });
      updateLocal(profile.id, { is_test: data?.data?.is_test ?? next });
      setDialog({ title: next ? "Test profile" : "Real profile", message: data?.message || "Saved.", tone: "success" });
    } catch (err) {
      setDialog({ title: "Unable to update", message: err instanceof Error ? err.message : "Please try again.", tone: "error" });
    } finally {
      setBusyId(null);
    }
  };

  const sendReminder = async (profile: Profile) => {
    setBusyId(profile.id);
    try {
      const data = await request(`${profile.id}/send-reminder`, "POST");
      if (!data?.email_sent) throw new Error(data?.message || "The reminder email could not be sent.");
      setDialog({ title: "Reminder sent", message: `A reminder was emailed to ${profile.email || profileName(profile)}.`, tone: "success" });
    } catch (err) {
      setDialog({ title: "Unable to send reminder", message: err instanceof Error ? err.message : "Please try again.", tone: "error" });
    } finally {
      setBusyId(null);
    }
  };

  const deleteProfile = async (profile: Profile) => {
    setDialog(null);
    setBusyId(profile.id);
    try {
      await request(String(profile.id), "DELETE");
      setProfiles((list) => list.filter((item) => item.id !== profile.id));
      setDialog({ title: "Profile deleted", message: `${profileName(profile)}'s profile was deleted.`, tone: "success" });
    } catch (err) {
      setDialog({ title: "Unable to delete profile", message: err instanceof Error ? err.message : "Please try again.", tone: "error" });
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = (profile: Profile) =>
    setDialog({
      title: "Delete matrimonial profile?",
      message: `Delete ${profileName(profile)}'s profile? This action cannot be undone.`,
      tone: "danger",
      confirmLabel: "Delete",
      onConfirm: () => void deleteProfile(profile),
    });

  const actionsFor = (profile: Profile): MenuAction[] => {
    const actions: MenuAction[] = [
      { label: "View full profile", icon: Eye, href: `/admin/matrimony/view/${profile.id}` },
      { label: "Edit profile", icon: Pencil, href: `/admin/matrimony/edit/${profile.id}` },
      { label: "Invitation activity", icon: Mail, href: `/admin/matrimony/invitations?profile=${profile.id}` },
    ];
    if (profile.state === "pending") {
      actions.push({ label: "Approve", icon: CheckCircle2, tone: "good", primary: true, onClick: () => void setProfileStatus(profile, "Approved") });
      actions.push({ label: "Reject", icon: XCircle, tone: "danger", onClick: () => void setProfileStatus(profile, "Rejected") });
    } else if (profile.state === "active") {
      actions.push({ label: "Deactivate", icon: Power, onClick: () => void setProfileStatus(profile, "Inactive") });
    } else {
      actions.push({
        label: profile.state === "rejected" ? "Approve" : "Activate",
        icon: CheckCircle2,
        tone: "good",
        primary: true,
        onClick: () => void setProfileStatus(profile, "Approved"),
      });
    }
    actions.push({
      label: isTestProfile(profile) ? "Mark as real profile" : "Mark as test profile",
      icon: FlaskConical,
      onClick: () => void toggleTest(profile),
    });
    if (profile.email) actions.push({ label: "Send reminder email", icon: Send, onClick: () => void sendReminder(profile) });
    actions.push({ label: "Delete", icon: Trash2, tone: "danger", onClick: () => confirmDelete(profile) });
    return actions;
  };

  const exportCsv = () => {
    const columns: [string, (p: Profile) => unknown][] = [
      ["Profile ID", (p) => p.id],
      ["Name", (p) => profileName(p)],
      ["Gender", (p) => GENDER_LABEL[genderOf(p.gender)]],
      ["Date of birth", (p) => p.date_of_birth],
      ["Age", (p) => p.age],
      ["Education", (p) => p.education],
      ["Occupation", (p) => p.occupation],
      ["Location", (p) => p.location],
      ["Mobile", (p) => p.mobile],
      ["Email", (p) => p.email],
      ["Registered", (p) => (p.registered ? new Date(p.registered).toISOString() : "")],
      ["Status", (p) => STATE_LABEL[p.state]],
      ["Invitations sent", (p) => p.counts?.requests_sent ?? 0],
      ["Invitations received", (p) => p.counts?.requests_received ?? 0],
    ];
    const escape = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const csv = [
      columns.map(([name]) => escape(name)).join(","),
      ...filtered.map((profile) => columns.map(([, get]) => escape(get(profile))).join(",")),
    ].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `matrimony-profiles-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  /* ---------------- render ---------------- */

  const toolButton =
    "inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800";

  return (
    <div className="mx-auto max-w-[1500px] space-y-5">
      <Suspense fallback={null}>
        <UrlFilters onApply={applyUrlFilters} />
      </Suspense>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">Matrimonial profiles</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {loading ? "Loading profiles…" : `${formatNumber(filtered.length)} of ${formatNumber(profiles.length)} profiles`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Segmented
            value={view}
            onChange={changeView}
            options={[
              { value: "cards", label: "Cards", icon: LayoutGrid },
              { value: "table", label: "Table", icon: List },
            ]}
          />
          <button type="button" onClick={() => void load()} disabled={loading} aria-label="Refresh" className={toolButton}>
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </button>
          <button type="button" onClick={exportCsv} disabled={!filtered.length} className={toolButton}>
            <Download className="h-4 w-4" /> Export
          </button>
          <Link href="/admin/matrimony/add" className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#8B1E3F] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#741832]">
            <Plus className="h-4 w-4" /> Add profile
          </Link>
        </div>
      </div>

      {/* ================= FILTERS ================= */}
      <div className="space-y-3 rounded-3xl border border-slate-200/70 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <label className="relative flex-1">
            <span className="sr-only">Search profiles</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => withReset(setSearch)(e.target.value)}
              placeholder="Search by name, profile ID, email, mobile, gotram, education…"
              className={`${inputClass} w-full pl-9`}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <Segmented
              value={gender}
              onChange={withReset(setGender)}
              options={[
                { value: "all", label: "All" },
                { value: "male", label: "Male" },
                { value: "female", label: "Female" },
              ]}
            />
            <select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className={inputClass}>
              {SORTS.filter((item) => item.value !== "views" || views).map((item) => (
                <option key={item.value} value={item.value}>{item.label}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setShowFilters((value) => !value)}
              aria-expanded={showFilters}
              className={`inline-flex h-10 items-center gap-2 rounded-xl border px-3 text-sm font-medium transition ${
                showFilters || advancedCount
                  ? "border-[#8B1E3F]/40 bg-[#8B1E3F]/5 text-[#8B1E3F] dark:border-rose-400/40 dark:text-rose-300"
                  : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" /> Filters
              {advancedCount > 0 && <span className="rounded-full bg-[#8B1E3F] px-1.5 text-[11px] text-white">{advancedCount}</span>}
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="grid gap-3 border-t border-slate-100 pt-3 dark:border-slate-800 sm:grid-cols-2 lg:grid-cols-4">
            <div className="grid grid-cols-2 gap-2">
              <FilterField label="Min age">
                <input type="number" min={18} max={99} value={ageMin} onChange={(e) => withReset(setAgeMin)(e.target.value)} className={`${inputClass} w-full`} />
              </FilterField>
              <FilterField label="Max age">
                <input type="number" min={18} max={99} value={ageMax} onChange={(e) => withReset(setAgeMax)(e.target.value)} className={`${inputClass} w-full`} />
              </FilterField>
            </div>
            <FilterField label="Education">
              <select value={education} onChange={(e) => withReset(setEducation)(e.target.value)} className={`${inputClass} w-full`}>
                <option value="">Any education</option>
                {options.education.map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </FilterField>
            <FilterField label="Occupation">
              <select value={occupation} onChange={(e) => withReset(setOccupation)(e.target.value)} className={`${inputClass} w-full`}>
                <option value="">Any occupation</option>
                {options.occupation.map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </FilterField>
            <FilterField label="Location">
              <input value={location} onChange={(e) => withReset(setLocation)(e.target.value)} placeholder="City or area" className={`${inputClass} w-full`} />
            </FilterField>
            <FilterField label="Profile ID">
              <input value={profileId} onChange={(e) => withReset(setProfileId)(e.target.value)} placeholder="e.g. 42" className={`${inputClass} w-full`} />
            </FilterField>
            <FilterField label="Registered from">
              <input type="date" value={from} max={to || undefined} onChange={(e) => withReset(setFrom)(e.target.value)} className={`${inputClass} w-full`} />
            </FilterField>
            <FilterField label="Registered to">
              <input type="date" value={to} min={from || undefined} onChange={(e) => withReset(setTo)(e.target.value)} className={`${inputClass} w-full`} />
            </FilterField>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {STATUS_FILTERS.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => withReset(setStatus)(item.value)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                status === item.value
                  ? "border-[#8B1E3F] bg-[#8B1E3F] text-white"
                  : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
            >
              {item.label}
              <span className={`tabular-nums ${status === item.value ? "text-white/80" : "text-slate-400"}`}>{statusCounts[item.value]}</span>
            </button>
          ))}
          {hasFilters && (
            <button type="button" onClick={resetFilters} className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-[#8B1E3F] hover:underline dark:text-rose-300">
              <FilterX className="h-3.5 w-3.5" /> Clear all filters
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      {/* ================= RESULTS ================= */}
      {loading ? (
        view === "cards" ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <div key={index} className="h-80 animate-pulse rounded-3xl bg-slate-100 dark:bg-slate-800" />
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-slate-200/70 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"><SkeletonRows rows={8} /></div>
        )
      ) : !rows.length ? (
        <EmptyState message={hasFilters ? "No profiles match these filters." : "No matrimonial profiles yet."} />
      ) : view === "cards" ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {rows.map((profile) => (
            <ProfileCard key={profile.id} profile={profile} busy={busyId === profile.id} actions={actionsFor(profile)} />
          ))}
        </div>
      ) : (
        <ProfileTable rows={rows} busyId={busyId} actionsFor={actionsFor} showViews={!!views} />
      )}

      {!loading && filtered.length > 0 && (
        <div className="flex flex-col items-center justify-between gap-3 text-sm sm:flex-row">
          <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
            Showing {(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, filtered.length)} of {formatNumber(filtered.length)}
            <select
              aria-label="Profiles per page"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            >
              {[12, 24, 48, 96].map((size) => <option key={size} value={size}>{size} / page</option>)}
            </select>
          </div>
          <div className="flex items-center gap-1">
            <button type="button" aria-label="Previous page" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)} className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2 tabular-nums text-slate-600 dark:text-slate-300">Page {currentPage} of {totalPages}</span>
            <button type="button" aria-label="Next page" disabled={currentPage === totalPages} onClick={() => setPage(currentPage + 1)} className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {dialog && <AdminDialog {...dialog} busy={dialog.busy || busyId !== null} onClose={() => setDialog(null)} />}
    </div>
  );
}

/* =========================================================
   PIECES
========================================================= */

function FilterField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-slate-400">{label}</span>
      {children}
    </label>
  );
}

function TestPill() {
  return (
    <span
      title="Test profile: hidden from real members"
      className="inline-flex items-center gap-1 rounded-full bg-violet-600 px-2 py-0.5 font-sans text-[11px] font-bold tracking-wide text-white ring-1 ring-white/30"
    >
      <FlaskConical className="h-3 w-3" /> TEST
    </span>
  );
}

function StatePill({ state }: { state: ProfileState }) {
  const meta = STATE_META[state];
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
      <meta.icon className="h-3 w-3" style={{ color: meta.color }} />
      {STATE_LABEL[state]}
    </span>
  );
}

function Photo({ profile, className }: { profile: Profile; className: string }) {
  const [failed, setFailed] = useState(false);
  const url = getStorageImageUrl(profile.photo, ADMIN_BACKEND_URL);
  if (url && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={url} alt={profileName(profile)} onError={() => setFailed(true)} className={`${className} object-cover`} />
    );
  }
  return (
    <div className={`${className} flex items-center justify-center bg-slate-200 font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-300`}>
      {getInitials(profileName(profile))}
    </div>
  );
}

function ProfileCard({ profile, busy, actions }: { profile: Profile; busy: boolean; actions: MenuAction[] }) {
  const primary = actions.find((action) => action.primary);
  const gender = genderOf(profile.gender);
  const counts = profile.counts;
  const stats: { label: string; value: number; icon: LucideIcon }[] = [
    { label: "Sent", value: counts?.requests_sent ?? 0, icon: Send },
    { label: "Received", value: counts?.requests_received ?? 0, icon: Mail },
    profile.views !== undefined
      ? { label: "Views", value: profile.views, icon: Eye }
      : {
          label: "Accepted",
          value: (counts?.requests_sent_accepted ?? 0) + (counts?.requests_received_accepted ?? 0),
          icon: CheckCircle2,
        },
  ];

  return (
    <article
      className={`group relative flex flex-col overflow-hidden rounded-3xl bg-white shadow-sm ring-1 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/10 dark:bg-slate-900 dark:hover:shadow-black/40 ${
        profile.state === "pending" ? "ring-2 ring-amber-300/80 dark:ring-amber-500/50" : "ring-slate-200/80 dark:ring-slate-800"
      } ${busy ? "pointer-events-none opacity-60" : ""}`}
    >
      {/* Photo with name overlay */}
      <Link href={`/admin/matrimony/view/${profile.id}`} className="relative block aspect-[5/4] overflow-hidden" aria-label={`View ${profileName(profile)}`}>
        <Photo profile={profile} className="h-full w-full object-[center_22%] text-4xl transition duration-500 group-hover:scale-105" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent" />
        <div className="absolute inset-x-3 top-3 flex items-start justify-between">
          <span className="flex items-center gap-1.5">
            <StatePill state={profile.state} />
            {isTestProfile(profile) && <TestPill />}
          </span>
          <span className="rounded-full bg-black/45 px-2.5 py-0.5 font-mono text-[11px] font-medium text-white ring-1 ring-white/20 backdrop-blur-md">
            {formatProfileId(profile.id)}
          </span>
        </div>
        <div className="absolute inset-x-4 bottom-3.5">
          <h3 className="truncate text-lg font-semibold leading-tight text-white drop-shadow">{profileName(profile)}</h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs font-medium">
            {gender !== "unknown" && (
              <span
                className={`rounded-full px-2 py-0.5 ring-1 backdrop-blur-md ${
                  gender === "male" ? "bg-sky-500/25 text-sky-50 ring-sky-300/40" : "bg-orange-500/25 text-orange-50 ring-orange-300/40"
                }`}
              >
                {GENDER_LABEL[gender]}
              </span>
            )}
            {profile.age !== null && (
              <span className="rounded-full bg-white/15 px-2 py-0.5 text-white ring-1 ring-white/25 backdrop-blur-md">{profile.age} yrs</span>
            )}
            {clean(profile.height) && (
              <span className="rounded-full bg-white/15 px-2 py-0.5 text-white ring-1 ring-white/25 backdrop-blur-md">{clean(profile.height)}</span>
            )}
          </div>
        </div>
      </Link>

      <div className="flex flex-1 flex-col gap-4 p-4">
        {/* Key facts */}
        <dl className="space-y-2.5">
          <Detail icon={GraduationCap} label="Education" value={profile.education} />
          <Detail icon={BriefcaseBusiness} label="Profession" value={profile.occupation} />
          <Detail icon={MapPin} label="Location" value={profile.location} />
        </dl>

        {/* Activity */}
        <div className="grid grid-cols-3 divide-x divide-slate-200/70 rounded-2xl bg-slate-50 py-2.5 dark:divide-slate-700/60 dark:bg-slate-800/60">
          {stats.map((stat) => (
            <div key={stat.label} className="flex flex-col items-center gap-0.5">
              <span className="text-base font-semibold tabular-nums text-slate-900 dark:text-white">{stat.value}</span>
              <span className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                <stat.icon className="h-3 w-3" /> {stat.label}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-auto space-y-3">
          <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <CalendarDays className="h-3.5 w-3.5" />
            Registered {formatDate(profile.registered)}
          </p>
          <div className="flex items-center gap-2">
            {primary ? (
              <button
                type="button"
                disabled={busy}
                onClick={primary.onClick}
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 text-sm font-semibold text-white shadow-sm shadow-emerald-600/25 transition hover:bg-emerald-700 disabled:opacity-60"
              >
                <CheckCircle2 className="h-4 w-4" /> {primary.label}
              </button>
            ) : (
              <Link
                href={`/admin/matrimony/view/${profile.id}`}
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 text-sm font-semibold text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
              >
                <Eye className="h-4 w-4" /> View profile
              </Link>
            )}
            <Link
              href={`/admin/matrimony/edit/${profile.id}`}
              aria-label="Edit profile"
              title="Edit profile"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Pencil className="h-4 w-4" />
            </Link>
            <ActionMenu actions={actions} disabled={busy} />
          </div>
        </div>
      </div>
    </article>
  );
}

function Detail({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: unknown }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#8B1E3F]/[0.07] text-[#8B1E3F] dark:bg-rose-400/10 dark:text-rose-300">
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{label}</dt>
        <dd className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">{clean(value) || "Not provided"}</dd>
      </div>
    </div>
  );
}

function ProfileTable({
  rows,
  busyId,
  actionsFor,
  showViews,
}: {
  rows: Profile[];
  busyId: number | null;
  actionsFor: (profile: Profile) => MenuAction[];
  showViews: boolean;
}) {
  const cell = "px-4 py-3 text-slate-600 dark:text-slate-300";
  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-sm">
          <thead className="bg-slate-50 text-left text-[11px] uppercase tracking-wide text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3 font-semibold">Profile</th>
              <th className="px-4 py-3 font-semibold">Gender</th>
              <th className="px-4 py-3 font-semibold">Mobile</th>
              <th className="px-4 py-3 font-semibold">Registered</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 text-right font-semibold" title="Invitations sent / received">Invites</th>
              {showViews && <th className="px-4 py-3 text-right font-semibold">Views</th>}
              <th className="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {rows.map((profile) => (
              <tr key={profile.id} className={`transition hover:bg-slate-50/70 dark:hover:bg-slate-800/40 ${busyId === profile.id ? "opacity-60" : ""}`}>
                <td className="px-4 py-3">
                  <Link href={`/admin/matrimony/view/${profile.id}`} className="flex items-center gap-3">
                    <Photo profile={profile} className="h-10 w-10 shrink-0 rounded-full text-xs" />
                    <span className="min-w-0">
                      <span className="block max-w-48 truncate font-medium text-slate-900 hover:underline dark:text-white">{profileName(profile)}</span>
                      <span className="flex items-center gap-1.5 font-mono text-xs text-slate-400">
                        {formatProfileId(profile.id)}
                        {isTestProfile(profile) && <TestPill />}
                      </span>
                    </span>
                  </Link>
                </td>
                <td className={cell}>{GENDER_LABEL[genderOf(profile.gender)]}</td>
                <td className={`${cell} whitespace-nowrap`}>
                  {profile.mobile ? (
                    <a href={`tel:${profile.mobile}`} className="inline-flex items-center gap-1 hover:text-[#8B1E3F]">
                      <Phone className="h-3.5 w-3.5" /> {profile.mobile}
                    </a>
                  ) : (
                    "—"
                  )}
                </td>
                <td className={`${cell} whitespace-nowrap`}>{formatDate(profile.registered)}</td>
                <td className="px-4 py-3"><StatePill state={profile.state} /></td>
                <td className={`${cell} text-right tabular-nums`}>
                  {profile.counts ? `${profile.counts.requests_sent} / ${profile.counts.requests_received}` : "0 / 0"}
                </td>
                {showViews && <td className={`${cell} text-right tabular-nums`}>{profile.views ?? 0}</td>}
                <td className="px-4 py-3">
                  <div className="flex justify-end"><ActionMenu actions={actionsFor(profile)} disabled={busyId === profile.id} /></div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* =========================================================
   ACTION MENU (fixed position so table scrolling never clips it)
========================================================= */

interface MenuAction {
  label: string;
  icon: LucideIcon;
  href?: string;
  onClick?: () => void;
  tone?: "good" | "danger";
  primary?: boolean;
}

function ActionMenu({ actions, disabled }: { actions: MenuAction[]; disabled?: boolean }) {
  const [position, setPosition] = useState<{ top: number; right: number; up: boolean } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!position) return;
    const close = () => setPosition(null);
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!menuRef.current?.contains(target) && !buttonRef.current?.contains(target)) close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [position]);

  const toggle = () => {
    if (position) {
      setPosition(null);
      return;
    }
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    const up = window.innerHeight - rect.bottom < 340;
    setPosition({ top: up ? rect.top - 6 : rect.bottom + 6, right: window.innerWidth - rect.right, up });
  };

  const itemClass = (tone?: MenuAction["tone"]) =>
    `flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition ${
      tone === "danger"
        ? "text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
        : tone === "good"
          ? "text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-500/10"
          : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
    }`;

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label="More actions"
        aria-haspopup="menu"
        aria-expanded={!!position}
        disabled={disabled}
        onClick={toggle}
        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-800 disabled:opacity-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {/* Portal: a hovered card is transformed, which would otherwise pin
          this fixed menu to the card and clip it. */}
      {position &&
        createPortal(
        <div
          ref={menuRef}
          role="menu"
          className="fixed z-50 w-56 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900"
          style={{ top: position.top, right: position.right, transform: position.up ? "translateY(-100%)" : undefined }}
        >
          {actions.map((action) =>
            action.href ? (
              <Link key={action.label} role="menuitem" href={action.href} className={itemClass(action.tone)} onClick={() => setPosition(null)}>
                <action.icon className="h-4 w-4" /> {action.label}
              </Link>
            ) : (
              <button
                key={action.label}
                type="button"
                role="menuitem"
                className={itemClass(action.tone)}
                onClick={() => {
                  setPosition(null);
                  action.onClick?.();
                }}
              >
                <action.icon className="h-4 w-4" /> {action.label}
              </button>
            ),
          )}
        </div>,
        document.body,
        )}
    </>
  );
}
