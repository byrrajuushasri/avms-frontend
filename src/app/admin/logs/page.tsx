"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  CircleDot,
  Download,
  FilterX,
  Heart,
  KeyRound,
  LogIn,
  LogOut,
  Mail,
  MailCheck,
  Pencil,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserPlus,
  type LucideIcon,
} from "lucide-react";

import { getInitials } from "@/components/admin/admin-session";
import { formatNumber } from "@/components/admin/matrimony/data";
import { Segmented, STATUS_COLORS } from "@/components/admin/ui";
import {
  fetchAdminLogFacets,
  fetchAdminLogs,
  type AdminLogEntry,
  type AdminLogFacets,
  type AdminLogFilters,
} from "@/lib/admin-logs";

/* =========================================================
   LABELS
========================================================= */

type Scope = NonNullable<AdminLogFilters["scope"]>;

const ACTION_META: Record<string, { label: string; icon: LucideIcon; color: string }> = {
  login: { label: "Logged in", icon: LogIn, color: STATUS_COLORS.good },
  logout: { label: "Logged out", icon: LogOut, color: STATUS_COLORS.neutral },
  login_failed: { label: "Failed login", icon: ShieldAlert, color: STATUS_COLORS.critical },
  login_blocked: { label: "Login blocked", icon: ShieldAlert, color: STATUS_COLORS.warning },
  registration: { label: "Registration", icon: UserPlus, color: STATUS_COLORS.good },
  approval: { label: "Approved", icon: CheckCircle2, color: STATUS_COLORS.good },
  update: { label: "Updated", icon: Pencil, color: STATUS_COLORS.warning },
  delete: { label: "Deleted", icon: Trash2, color: STATUS_COLORS.critical },
  profile_updated: { label: "Profile updated", icon: Pencil, color: STATUS_COLORS.warning },
  interest_sent: { label: "Interest sent", icon: Mail, color: STATUS_COLORS.neutral },
  interest_accepted: { label: "Interest accepted", icon: MailCheck, color: STATUS_COLORS.good },
  password_reset_requested: { label: "Password reset requested", icon: KeyRound, color: STATUS_COLORS.warning },
  password_reset: { label: "Password changed", icon: KeyRound, color: STATUS_COLORS.good },
};

const MODULE_LABEL: Record<string, string> = {
  auth: "Admin sign-in",
  matrimony: "Matrimony (admin)",
  "matrimony-user": "Matrimony user",
  membership: "Membership",
};

const actionMeta = (action: string) =>
  ACTION_META[action] ?? {
    label: action.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase()),
    icon: CircleDot,
    color: STATUS_COLORS.neutral,
  };

const moduleLabel = (module: string) => MODULE_LABEL[module] ?? module.replace(/[-_]/g, " ");

/** Matrimony user actions, including older self-registrations. */
const isMatrimonyUser = (log: AdminLogEntry) =>
  log.module === "matrimony-user" || (log.module === "matrimony" && log.action === "registration" && !log.user_id);

const formatTime = (value: string) => {
  const date = new Date(value);
  return {
    date: date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
    time: date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
  };
};

const relative = (value: string, now: number) => {
  const minutes = Math.round((now - new Date(value).getTime()) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return days < 30 ? `${days} d ago` : "";
};

const inputClass =
  "h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none transition focus:border-[#8B1E3F] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200";

const SCOPES: { value: Scope; label: string; icon: LucideIcon }[] = [
  { value: "all", label: "All activity", icon: Activity },
  { value: "admin", label: "Admin actions", icon: ShieldCheck },
  { value: "matrimony-user", label: "Matrimony users", icon: Heart },
];

/** Applies ?scope=, ?action=, ?module= and ?search= from links. */
function UrlFilters({ onApply }: { onApply: (filters: AdminLogFilters) => void }) {
  const params = useSearchParams();
  const scope = params.get("scope");
  const action = params.get("action");
  const moduleParam = params.get("module");
  const search = params.get("search");
  useEffect(() => {
    onApply({
      scope: scope === "admin" || scope === "matrimony-user" ? scope : "all",
      action: action ?? "",
      module: moduleParam ?? "",
      search: search ?? "",
    });
  }, [scope, action, moduleParam, search, onApply]);
  return null;
}

/* =========================================================
   PAGE
========================================================= */

export default function AdminLogsPage() {
  const [logs, setLogs] = useState<AdminLogEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [facets, setFacets] = useState<AdminLogFacets | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const [loadedAt, setLoadedAt] = useState(0);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [scope, setScope] = useState<Scope>("all");
  const [moduleFilter, setModule] = useState("");
  const [action, setAction] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // Debounce typing in the search box.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const filters = useMemo<AdminLogFilters>(
    () => ({ scope, module: moduleFilter, action, search, from, to }),
    [scope, moduleFilter, action, search, from, to],
  );

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const result = await fetchAdminLogs(page, pageSize, filters);
        if (cancelled) return;
        setLogs(result.items);
        setTotal(result.total);
        setTotalPages(result.totalPages);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Unable to load activity logs.");
      } finally {
        if (!cancelled) {
          setLoadedAt(Date.now());
          setLoading(false);
        }
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [page, pageSize, filters, reloadKey]);

  useEffect(() => {
    fetchAdminLogFacets()
      .then(setFacets)
      .catch(() => setFacets(null));
  }, [reloadKey]);

  const applyUrlFilters = useCallback((next: AdminLogFilters) => {
    setScope(next.scope ?? "all");
    setAction(next.action ?? "");
    setModule(next.module ?? "");
    setSearchInput(next.search ?? "");
    setSearch(next.search ?? "");
    setPage(1);
  }, []);

  const withReset = <T,>(setter: (value: T) => void) => (value: T) => {
    setter(value);
    setPage(1);
  };

  const hasFilters = scope !== "all" || !!moduleFilter || !!action || !!search || !!from || !!to;
  const clearFilters = () => {
    setScope("all");
    setModule("");
    setAction("");
    setSearchInput("");
    setSearch("");
    setFrom("");
    setTo("");
    setPage(1);
  };

  const exportCsv = async () => {
    setExporting(true);
    try {
      const rows: AdminLogEntry[] = [];
      for (let current = 1; current <= 10; current += 1) {
        const result = await fetchAdminLogs(current, 200, filters);
        rows.push(...result.items);
        if (current >= result.totalPages) break;
      }
      const escape = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;
      const csv = [
        ["Time", "User", "User type", "Action", "Module", "Description", "IP address"].map(escape).join(","),
        ...rows.map((log) =>
          [
            new Date(log.created_at).toISOString(),
            log.user_name,
            isMatrimonyUser(log) ? "Matrimony user" : log.user_id ? "Admin" : "System",
            actionMeta(log.action).label,
            moduleLabel(log.module),
            log.description,
            log.ip_address,
          ]
            .map(escape)
            .join(","),
        ),
      ].join("\n");
      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `activity-logs-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to export logs.");
    } finally {
      setExporting(false);
    }
  };

  const summary = facets?.summary;
  const firstRow = total ? (page - 1) * pageSize + 1 : 0;
  const lastRow = Math.min(page * pageSize, total);
  const toolButton =
    "inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800";

  return (
    <div className="mx-auto max-w-[1500px] space-y-5">
      <Suspense fallback={null}>
        <UrlFilters onApply={applyUrlFilters} />
      </Suspense>

      {/* ================= HEADER ================= */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">Activity logs</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Audit trail of admin actions and Matrimony user activity.
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setReloadKey((key) => key + 1)} disabled={loading} className={toolButton}>
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh
          </button>
          <button type="button" onClick={() => void exportCsv()} disabled={exporting || !total} className={toolButton}>
            <Download className="h-4 w-4" /> {exporting ? "Exporting…" : "Export CSV"}
          </button>
        </div>
      </div>

      {/* ================= SUMMARY ================= */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <SummaryCard icon={Activity} label="Total events" value={summary?.total} hint={summary ? `${formatNumber(summary.last7Days)} in the last 7 days` : ""} onClick={clearFilters} />
        <SummaryCard icon={CalendarDays} label="Today" value={summary?.today} hint="Events recorded today" />
        <SummaryCard icon={Heart} label="Matrimony user actions" value={summary?.matrimonyUsers7d} hint="Last 7 days" onClick={() => { clearFilters(); setScope("matrimony-user"); }} />
        <SummaryCard
          icon={ShieldAlert}
          label="Failed logins"
          value={summary?.failedLogins7d}
          hint="Last 7 days"
          alert={!!summary?.failedLogins7d}
          onClick={() => { clearFilters(); setAction("login_failed"); }}
        />
      </div>

      {/* ================= FILTERS ================= */}
      <div className="space-y-3 rounded-3xl border border-slate-200/70 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Segmented value={scope} onChange={withReset(setScope)} options={SCOPES} />
          {hasFilters && (
            <button type="button" onClick={clearFilters} className="inline-flex items-center gap-1 text-sm font-medium text-[#8B1E3F] hover:underline dark:text-rose-300">
              <FilterX className="h-4 w-4" /> Clear filters
            </button>
          )}
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr_1fr_1fr]">
          <label className="relative">
            <span className="sr-only">Search logs</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search user, description, profile # or IP"
              className={`${inputClass} w-full pl-9`}
            />
          </label>
          <select aria-label="Module" value={moduleFilter} onChange={(e) => withReset(setModule)(e.target.value)} className={inputClass}>
            <option value="">All modules</option>
            {(facets?.modules ?? []).map((value) => (
              <option key={value} value={value}>{moduleLabel(value)}</option>
            ))}
          </select>
          <select aria-label="Action" value={action} onChange={(e) => withReset(setAction)(e.target.value)} className={inputClass}>
            <option value="">All actions</option>
            {[...new Set([...(facets?.actions ?? []), ...(action ? [action] : [])])].map((value) => (
              <option key={value} value={value}>{actionMeta(value).label}</option>
            ))}
          </select>
          <input type="date" aria-label="From date" value={from} max={to || undefined} onChange={(e) => withReset(setFrom)(e.target.value)} className={inputClass} />
          <input type="date" aria-label="To date" value={to} min={from || undefined} onChange={(e) => withReset(setTo)(e.target.value)} className={inputClass} />
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      {/* ================= TABLE ================= */}
      <div className="overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-sm">
            <thead className="bg-slate-50 text-left text-[11px] uppercase tracking-wide text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
              <tr>
                <th className="w-44 px-4 py-3 font-semibold">Time</th>
                <th className="px-4 py-3 font-semibold">User</th>
                <th className="w-52 px-4 py-3 font-semibold">Action</th>
                <th className="w-40 px-4 py-3 font-semibold">Module</th>
                <th className="px-4 py-3 font-semibold">Details</th>
                <th className="w-36 px-4 py-3 font-semibold">IP address</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading && !logs.length ? (
                Array.from({ length: 8 }).map((_, index) => (
                  <tr key={index}>
                    <td colSpan={6} className="px-4 py-3">
                      <div className="h-9 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
                    </td>
                  </tr>
                ))
              ) : !logs.length ? (
                <tr>
                  <td colSpan={6} className="px-4 py-16 text-center text-sm text-slate-400">
                    {hasFilters ? "No activity matches these filters." : "No activity recorded yet."}
                  </td>
                </tr>
              ) : (
                logs.map((log) => {
                  const meta = actionMeta(log.action);
                  const time = formatTime(log.created_at);
                  const matrimonyUser = isMatrimonyUser(log);
                  return (
                    <tr key={log.id} className={`align-top transition hover:bg-slate-50/70 dark:hover:bg-slate-800/40 ${loading ? "opacity-60" : ""}`}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900 dark:text-white">{time.date}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {time.time}
                          {relative(log.created_at, loadedAt) && <span className="text-slate-400"> · {relative(log.created_at, loadedAt)}</span>}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                              matrimonyUser
                                ? "bg-rose-100 text-[#8B1E3F] dark:bg-rose-500/15 dark:text-rose-300"
                                : "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200"
                            }`}
                          >
                            {getInitials(log.user_name || "System")}
                          </span>
                          <div className="min-w-0">
                            <p className="max-w-56 truncate font-medium text-slate-900 dark:text-white">{log.user_name || "Unknown user"}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {matrimonyUser ? "Matrimony user" : log.user_id ? "Admin" : "System"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => withReset(setAction)(log.action)}
                          title="Show only this action"
                          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <meta.icon className="h-3.5 w-3.5" style={{ color: meta.color }} />
                          {meta.label}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => withReset(setModule)(log.module)}
                          title="Show only this module"
                          className="text-left text-slate-600 hover:text-[#8B1E3F] hover:underline dark:text-slate-300 dark:hover:text-rose-300"
                        >
                          {moduleLabel(log.module)}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                        <p className="line-clamp-2 max-w-xl" title={log.description ?? undefined}>{log.description || "—"}</p>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-500 dark:text-slate-400">{log.ip_address || "—"}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* ================= PAGINATION ================= */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-sm dark:border-slate-800 sm:flex-row">
          <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
            {total ? `Showing ${formatNumber(firstRow)}–${formatNumber(lastRow)} of ${formatNumber(total)}` : "No results"}
            <select
              aria-label="Rows per page"
              value={pageSize}
              onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
              className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            >
              {[10, 25, 50, 100].map((size) => <option key={size} value={size}>{size} / page</option>)}
            </select>
          </div>
          <div className="flex items-center gap-1">
            <PageButton label="First page" disabled={page <= 1} onClick={() => setPage(1)} icon={ChevronsLeft} />
            <PageButton label="Previous page" disabled={page <= 1} onClick={() => setPage(page - 1)} icon={ChevronLeft} />
            <span className="px-2 tabular-nums text-slate-600 dark:text-slate-300">Page {totalPages ? page : 0} of {totalPages}</span>
            <PageButton label="Next page" disabled={page >= totalPages} onClick={() => setPage(page + 1)} icon={ChevronRight} />
            <PageButton label="Last page" disabled={page >= totalPages} onClick={() => setPage(totalPages)} icon={ChevronsRight} />
          </div>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   PIECES
========================================================= */

function SummaryCard({
  icon: Icon,
  label,
  value,
  hint,
  alert,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  value: number | undefined;
  hint: string;
  alert?: boolean;
  onClick?: () => void;
}) {
  const body = (
    <>
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${alert ? "bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-300" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"}`}>
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0 text-left">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
        <p className="text-xl font-bold tabular-nums text-slate-900 dark:text-white">{value === undefined ? "—" : formatNumber(value)}</p>
        <p className="truncate text-[11px] text-slate-400">{hint}</p>
      </div>
    </>
  );
  const className =
    "flex items-center gap-3 rounded-3xl border border-slate-200/70 bg-white p-4 shadow-sm transition dark:border-slate-800 dark:bg-slate-900";
  return onClick ? (
    <button type="button" onClick={onClick} className={`${className} hover:-translate-y-0.5 hover:shadow-md`}>
      {body}
    </button>
  ) : (
    <div className={className}>{body}</div>
  );
}

function PageButton({ label, disabled, onClick, icon: Icon }: { label: string; disabled: boolean; onClick: () => void; icon: LucideIcon }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800"
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}
