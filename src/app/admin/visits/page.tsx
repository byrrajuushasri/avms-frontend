"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock3,
  Globe2,
  Monitor,
  MousePointerClick,
  RefreshCw,
  Smartphone,
  Tablet,
  UserCheck,
  Users,
} from "lucide-react";
import Link from "next/link";

import { ADMIN_BACKEND_URL, authHeaders } from "@/components/admin/admin-session";
import { colorFor } from "@/components/admin/traffic/traffic-colors";
import { EmptyState, Panel, Segmented, SkeletonRows, StatCard } from "@/components/admin/ui";

type Visit = {
  id: number;
  kind: "landing" | "register" | "login";
  source: string;
  path: string;
  referrer_host: string | null;
  utm_campaign: string | null;
  device: string;
  ip_masked: string | null;
  created_at: string;
  /** The logged-in matrimony member, or null for a guest. */
  member?: { id: number; name: string | null; mobile: string | null; email: string | null } | null;
};

type RecentResponse = {
  tracked: boolean;
  page: number;
  limit: number;
  total: number;
  items: Visit[];
  today: { visits: number; register_visits: number; visitors: number };
  last_hour: number;
  sources: string[];
};

type KindFilter = "all" | "landing" | "register" | "login";

const KIND_OPTIONS: { value: KindFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "landing", label: "Website" },
  { value: "register", label: "Registration page" },
  { value: "login", label: "Logins" },
];

const PAGE_SIZE = 50;
const AUTO_REFRESH_MS = 30_000;

const formatTime = (value: string) =>
  new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });

const formatClock = (value: Date) =>
  value.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Asia/Kolkata" });

const formatAgo = (value: string, now: number) => {
  const minutes = Math.max(0, Math.round((now - new Date(value).getTime()) / 60000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  return `${Math.round(hours / 24)} days ago`;
};

function DeviceIcon({ device }: { device: string }) {
  const Icon = device === "mobile" ? Smartphone : device === "tablet" ? Tablet : Monitor;
  return <Icon className="h-3.5 w-3.5 shrink-0 text-slate-400" />;
}

function SourceBadge({ visit }: { visit: Visit }) {
  return (
    <span className="min-w-0">
      <span className="inline-flex items-center gap-2 font-medium text-slate-800 dark:text-slate-100">
        <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: colorFor(visit.source) }} />
        {visit.source}
      </span>
      {(visit.referrer_host || visit.utm_campaign) && (
        <span className="block truncate text-xs text-slate-400">
          {[visit.referrer_host, visit.utm_campaign && `campaign: ${visit.utm_campaign}`].filter(Boolean).join(" · ")}
        </span>
      )}
    </span>
  );
}

function VisitorCell({ visit }: { visit: Visit }) {
  const member = visit.member;
  if (!member) return <span className="text-xs text-slate-400">Guest</span>;
  return (
    <span className="block min-w-0">
      <Link
        href={`/admin/matrimony/view/${member.id}`}
        className="block truncate font-semibold text-slate-800 hover:text-[#8B1E3F] hover:underline dark:text-slate-100"
      >
        {member.name || `Member #${member.id}`}
      </Link>
      {member.mobile && <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{member.mobile}</span>}
      {member.email && <span className="block truncate text-xs text-slate-400">{member.email}</span>}
    </span>
  );
}

function PageBadge({ visit }: { visit: Visit }) {
  if (visit.kind === "login") {
    return (
      <span className="whitespace-nowrap rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
        Logged in · <span className="font-normal">{visit.path}</span>
      </span>
    );
  }
  return visit.kind === "register" ? (
    <span className="whitespace-nowrap rounded-full bg-rose-50 px-2 py-0.5 text-xs font-semibold text-[#8B1E3F] dark:bg-rose-500/10 dark:text-rose-300">
      Registration page
    </span>
  ) : (
    <span className="break-all text-slate-700 dark:text-slate-200">{visit.path}</span>
  );
}

/**
 * Page numbers to show: always the first and last page, the current page
 * with one neighbour on each side, and "…" for the gaps.
 */
function pageNumbers(current: number, total: number): (number | "gap")[] {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  const wanted = new Set([1, total, current - 1, current, current + 1]);
  if (current <= 3) [2, 3, 4].forEach((value) => wanted.add(value));
  if (current >= total - 2) [total - 3, total - 2, total - 1].forEach((value) => wanted.add(value));
  const sorted = [...wanted].filter((value) => value >= 1 && value <= total).sort((a, b) => a - b);
  const result: (number | "gap")[] = [];
  sorted.forEach((value, index) => {
    if (index > 0 && value - sorted[index - 1] > 1) result.push("gap");
    result.push(value);
  });
  return result;
}

const pagerButton =
  "inline-flex h-8 min-w-7 items-center justify-center gap-1 rounded-lg border border-slate-200 px-1.5 text-sm sm:h-9 sm:min-w-9 sm:rounded-xl sm:px-2.5 font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800";

/** Admin: every website visit, newest first, refreshed automatically. */
export default function LatestVisitsPage() {
  const [kind, setKind] = useState<KindFilter>("all");
  const [source, setSource] = useState("");
  const [membersOnly, setMembersOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<RecentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [now, setNow] = useState(() => Date.now());
  /** Visits that arrived since the previous load are highlighted. */
  const [freshIds, setFreshIds] = useState<Set<number>>(new Set());
  const lastTopId = useRef<number | null>(null);

  const load = useCallback(
    async (quiet = false) => {
      if (quiet) setRefreshing(true);
      const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
      if (kind !== "all") params.set("kind", kind);
      if (source) params.set("source", source);
      if (membersOnly) params.set("members", "1");
      try {
        const response = await fetch(`${ADMIN_BACKEND_URL}/traffic/recent?${params}`, {
          headers: { Accept: "application/json", ...authHeaders() },
          cache: "no-store",
        });
        if (!response.ok) throw new Error(`Could not load latest visits (${response.status}).`);
        const result = (await response.json()) as RecentResponse;
        const previousTop = lastTopId.current;
        setFreshIds(
          previousTop === null
            ? new Set()
            : new Set(result.items.filter((visit) => visit.id > previousTop).map((visit) => visit.id)),
        );
        lastTopId.current = result.items.reduce((max, visit) => Math.max(max, visit.id), previousTop ?? 0);
        setData(result);
        setError("");
        setUpdatedAt(new Date());
        setNow(Date.now());
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load latest visits.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, kind, source, membersOnly],
  );

  // Load on open and whenever the filters or page change.
  useEffect(() => {
    lastTopId.current = null;
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  // Live refresh while the tab is visible.
  useEffect(() => {
    if (!autoRefresh) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void load(true);
    }, AUTO_REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [autoRefresh, load]);

  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const from = total ? (page - 1) * PAGE_SIZE + 1 : 0;
  const to = Math.min(page * PAGE_SIZE, total);
  const items = data?.items ?? [];

  const changeKind = (value: KindFilter) => {
    setKind(value);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">Latest visits</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Every website visit, newest first. Logged-in members show their name, mobile and email; IP addresses are shown with the last part hidden.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoRefresh((value) => !value)}
            className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              autoRefresh
                ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
                : "border-slate-200 bg-white text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400"
            }`}
            title="Refresh automatically every 30 seconds"
          >
            <span className={`h-2 w-2 rounded-full ${autoRefresh ? "animate-pulse bg-emerald-500" : "bg-slate-300"}`} />
            {autoRefresh ? "Live" : "Paused"}
          </button>
          <button
            type="button"
            onClick={() => void load(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>
          {updatedAt && (
            <span className="text-xs text-slate-400">Updated {formatClock(updatedAt)}</span>
          )}
        </div>
      </div>

      {error && (
        <p className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0" /> {error}
        </p>
      )}
      {!error && !loading && data && !data.tracked && (
        <p className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0" /> Visit tracking is not available yet.
        </p>
      )}

      {/* Today */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard loading={loading} icon={Globe2} tone="blue" label="Website visits today" value={data?.today.visits ?? 0} note="Since midnight (India time)" />
        <StatCard loading={loading} icon={ClipboardList} tone="rose" label="Registration page today" value={data?.today.register_visits ?? 0} note="Opened Free Matrimony Registration" />
        <StatCard loading={loading} icon={Users} tone="green" label="Unique visitors today" value={data?.today.visitors ?? 0} note="Different devices / networks" />
        <StatCard loading={loading} icon={Clock3} tone="amber" label="Last 1 hour" value={data?.last_hour ?? 0} note="All visits in the last 60 minutes" />
      </div>

      <Panel
        title="All visits"
        subtitle={total ? `Showing ${from}–${to} of ${total.toLocaleString("en-IN")}` : "Newest first"}
        icon={MousePointerClick}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Segmented size="xs" value={kind} options={KIND_OPTIONS} onChange={changeKind} />
            <button
              type="button"
              onClick={() => {
                setMembersOnly((value) => !value);
                setPage(1);
              }}
              aria-pressed={membersOnly}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                membersOnly
                  ? "border-[#8B1E3F] bg-rose-50 text-[#8B1E3F] dark:bg-rose-500/10 dark:text-rose-300"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              }`}
              title="Show only visits by logged-in members"
            >
              <UserCheck className="h-3.5 w-3.5" /> Members only
            </button>
            <select
              value={source}
              onChange={(event) => {
                setSource(event.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-[#8B1E3F] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              aria-label="Filter by source"
            >
              <option value="">All sources</option>
              {(data?.sources ?? []).map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        }
      >
        {loading ? (
          <SkeletonRows rows={8} />
        ) : !items.length ? (
          <EmptyState message="No visits found." />
        ) : (
          <>
            {/* Mobile: cards */}
            <ul className="space-y-2 md:hidden">
              {items.map((visit) => (
                <li
                  key={visit.id}
                  className={`rounded-2xl border p-3 text-sm ${
                    freshIds.has(visit.id)
                      ? "border-emerald-200 bg-emerald-50/70 dark:border-emerald-500/30 dark:bg-emerald-500/10"
                      : "border-slate-100 dark:border-slate-800"
                  }`}
                >
                  {visit.member && (
                    <div className="mb-2 border-b border-slate-100 pb-2 dark:border-slate-800">
                      <VisitorCell visit={visit} />
                    </div>
                  )}
                  <div className="flex items-start justify-between gap-3">
                    <SourceBadge visit={visit} />
                    <span className="shrink-0 text-right text-xs text-slate-500 dark:text-slate-400">
                      {formatAgo(visit.created_at, now)}
                      <span className="block text-[11px] text-slate-400">{formatTime(visit.created_at)}</span>
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                    <PageBadge visit={visit} />
                    <span className="inline-flex items-center gap-1 capitalize text-slate-500 dark:text-slate-400">
                      <DeviceIcon device={visit.device} /> {visit.device}
                    </span>
                    <span className="font-mono text-slate-400">{visit.ip_masked || "—"}</span>
                  </div>
                </li>
              ))}
            </ul>

            {/* Tablet / desktop: table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[880px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="py-2 pr-3 font-semibold">Time</th>
                    <th className="py-2 pr-3 font-semibold">Visitor</th>
                    <th className="py-2 pr-3 font-semibold">Source</th>
                    <th className="py-2 pr-3 font-semibold">Page</th>
                    <th className="py-2 pr-3 font-semibold">Device</th>
                    <th className="py-2 font-semibold">IP</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((visit) => (
                    <tr
                      key={visit.id}
                      className={`border-b border-slate-100 last:border-0 dark:border-slate-800/70 ${
                        freshIds.has(visit.id) ? "bg-emerald-50/70 dark:bg-emerald-500/10" : ""
                      }`}
                    >
                      <td className="whitespace-nowrap py-2.5 pr-3">
                        <span className="block text-slate-700 dark:text-slate-200">{formatTime(visit.created_at)}</span>
                        <span className="block text-xs text-slate-400">{formatAgo(visit.created_at, now)}</span>
                      </td>
                      <td className="max-w-[240px] py-2.5 pr-3">
                        <VisitorCell visit={visit} />
                      </td>
                      <td className="max-w-[240px] py-2.5 pr-3">
                        <SourceBadge visit={visit} />
                      </td>
                      <td className="py-2.5 pr-3">
                        <PageBadge visit={visit} />
                      </td>
                      <td className="py-2.5 pr-3">
                        <span className="inline-flex items-center gap-1.5 capitalize text-slate-600 dark:text-slate-300">
                          <DeviceIcon device={visit.device} /> {visit.device}
                        </span>
                      </td>
                      <td className="py-2.5 font-mono text-xs text-slate-500 dark:text-slate-400">{visit.ip_masked || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pages > 1 && (
              <nav
                aria-label="Pages"
                className="mt-4 flex flex-wrap items-center justify-center gap-1 border-t sm:gap-1.5 border-slate-100 pt-4 dark:border-slate-800"
              >
                <button
                  type="button"
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                  disabled={page <= 1}
                  className={pagerButton}
                  aria-label="Previous page (newer visits)"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span className="hidden sm:inline">Newer</span>
                </button>
                {pageNumbers(page, pages).map((value, index) =>
                  value === "gap" ? (
                    <span key={`gap-${index}`} className="px-0.5 text-sm text-slate-400 sm:px-1">
                      …
                    </span>
                  ) : (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setPage(value)}
                      aria-current={value === page ? "page" : undefined}
                      className={
                        value === page
                          ? "inline-flex h-8 min-w-7 items-center justify-center rounded-lg border border-[#8B1E3F] bg-[#8B1E3F] px-1.5 text-sm sm:h-9 sm:min-w-9 sm:rounded-xl sm:px-2.5 font-semibold text-white"
                          : pagerButton
                      }
                    >
                      {value}
                    </button>
                  ),
                )}
                <button
                  type="button"
                  onClick={() => setPage((value) => Math.min(pages, value + 1))}
                  disabled={page >= pages}
                  className={pagerButton}
                  aria-label="Next page (older visits)"
                >
                  <span className="hidden sm:inline">Older</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </nav>
            )}
          </>
        )}
      </Panel>
    </div>
  );
}
