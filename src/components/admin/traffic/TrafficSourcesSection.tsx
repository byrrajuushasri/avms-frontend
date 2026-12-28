"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ClipboardList,
  Globe2,
  Lightbulb,
  MousePointerClick,
  Share2,
  TrendingUp,
  Users,
} from "lucide-react";

import { ADMIN_BACKEND_URL, authHeaders } from "@/components/admin/admin-session";
import {
  EmptyState,
  LineChart,
  Panel,
  SectionHeading,
  Segmented,
  SkeletonRows,
  SplitBar,
  StatCard,
} from "@/components/admin/ui";

type SourceRow = {
  source: string;
  visits: number;
  register_visits: number;
  visitors: number;
};

type RecentVisit = {
  id: number;
  kind: "landing" | "register";
  source: string;
  path: string;
  referrer_host: string | null;
  device: string;
  ip_masked: string | null;
  created_at: string;
};

type TrafficSummary = {
  tracked: boolean;
  days: number;
  totals: { visits: number; register_visits: number; visitors: number };
  sources: SourceRow[];
  by_day: { date: string; visits: number; register_visits: number }[];
  recent: RecentVisit[];
};

type Period = "7" | "30" | "90";

const PERIODS: { value: Period; label: string }[] = [
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
];

const SOURCE_COLORS: Record<string, string> = {
  Instagram: "#d62976",
  WhatsApp: "#25d366",
  "Direct / WhatsApp": "#64748b",
  Google: "#4285f4",
  Facebook: "#1877f2",
  "QR Poster": "#a67816",
  YouTube: "#ff0000",
  Email: "#8b5cf6",
  "X (Twitter)": "#111827",
  "Other search": "#0ea5e9",
  "Other website": "#94a3b8",
};

const colorFor = (source: string) => SOURCE_COLORS[source] || "#94a3b8";

const formatTime = (value: string) =>
  new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });

const formatDay = (value: string) =>
  new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
  });

/** Dashboard section: where website visitors come from. */
export default function TrafficSourcesSection({ reloadKey = 0 }: { reloadKey?: number }) {
  const [period, setPeriod] = useState<Period>("30");
  const [data, setData] = useState<TrafficSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch(`${ADMIN_BACKEND_URL}/traffic/summary?days=${period}`, {
      headers: { Accept: "application/json", ...authHeaders() },
      cache: "no-store",
    })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Could not load traffic sources (${response.status}).`);
        return (await response.json()) as TrafficSummary;
      })
      .then((summary) => {
        if (cancelled) return;
        setData(summary);
        setError("");
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load traffic sources.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [period, reloadKey]);

  const sources = data?.sources ?? [];
  const tracked = data?.tracked ?? true;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <SectionHeading
          title="Website traffic sources"
          subtitle="Where visitors come from: Instagram, WhatsApp, Google and more"
        />
        <Segmented size="xs" value={period} options={PERIODS} onChange={setPeriod} />
      </div>

      {error && (
        <p className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0" /> {error}
        </p>
      )}
      {!error && !loading && !tracked && (
        <p className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0" /> Tracking starts after the database update.
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard loading={loading} icon={Globe2} tone="blue" label="Website visits" value={data?.totals.visits ?? 0} note={`Visitors who opened the site, last ${period} days`} />
        <StatCard loading={loading} icon={ClipboardList} tone="rose" label="Registration page visits" value={data?.totals.register_visits ?? 0} note="Opened the Free Matrimony Registration page" />
        <StatCard loading={loading} icon={Users} tone="green" label="Unique visitors" value={data?.totals.visitors ?? 0} note="Different devices / networks" />
      </div>

      <div className="grid gap-6 xl:grid-cols-5">
        <Panel className="xl:col-span-3" title="Visits by source" subtitle={`Last ${period} days`} icon={Share2}>
          {loading ? (
            <SkeletonRows rows={5} />
          ) : !sources.length ? (
            <EmptyState message="No visits recorded yet." />
          ) : (
            <div className="space-y-5">
              <SplitBar
                parts={sources.map((row) => ({
                  label: row.source,
                  value: row.visits + row.register_visits,
                  color: colorFor(row.source),
                }))}
              />
              <div className="overflow-x-auto">
                <table className="w-full min-w-[420px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <th className="py-2 pr-3 font-semibold">Source</th>
                      <th className="py-2 pr-3 text-right font-semibold">Website visits</th>
                      <th className="py-2 pr-3 text-right font-semibold">Registration page</th>
                      <th className="py-2 text-right font-semibold">Unique visitors</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sources.map((row) => (
                      <tr key={row.source} className="border-b border-slate-100 last:border-0 dark:border-slate-800/70">
                        <td className="py-2.5 pr-3">
                          <span className="inline-flex items-center gap-2 font-medium text-slate-800 dark:text-slate-100">
                            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: colorFor(row.source) }} />
                            {row.source}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3 text-right tabular-nums text-slate-700 dark:text-slate-200">{row.visits}</td>
                        <td className="py-2.5 pr-3 text-right font-semibold tabular-nums text-[#8B1E3F] dark:text-rose-300">{row.register_visits}</td>
                        <td className="py-2.5 text-right tabular-nums text-slate-700 dark:text-slate-200">{row.visitors}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </Panel>

        <Panel className="xl:col-span-2" title="Daily visits" subtitle="Website visits and registration page visits" icon={TrendingUp}>
          {loading ? (
            <div className="h-56 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />
          ) : !data?.by_day.length ? (
            <EmptyState message="No visits recorded yet." />
          ) : (
            <LineChart
              height={230}
              firstColumn="Day"
              labels={data.by_day.map((day) => formatDay(day.date))}
              series={[
                { key: "visits", label: "Website visits", color: "#3b82f6", values: data.by_day.map((day) => day.visits) },
                { key: "register", label: "Registration page", color: "#8B1E3F", values: data.by_day.map((day) => day.register_visits) },
              ]}
            />
          )}
        </Panel>
      </div>

      <Panel title="Latest visits" subtitle="Most recent 50 · IP addresses are shown with the last part hidden" icon={MousePointerClick}>
        {loading ? (
          <SkeletonRows rows={6} />
        ) : !data?.recent.length ? (
          <EmptyState message="No visits recorded yet." />
        ) : (
          <div className="max-h-[420px] overflow-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="sticky top-0 bg-white dark:bg-slate-900">
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2 pr-3 font-semibold">Time</th>
                  <th className="py-2 pr-3 font-semibold">Source</th>
                  <th className="py-2 pr-3 font-semibold">Page</th>
                  <th className="py-2 pr-3 font-semibold">Device</th>
                  <th className="py-2 font-semibold">IP</th>
                </tr>
              </thead>
              <tbody>
                {data.recent.map((visit) => (
                  <tr key={visit.id} className="border-b border-slate-100 last:border-0 dark:border-slate-800/70">
                    <td className="whitespace-nowrap py-2 pr-3 text-slate-600 dark:text-slate-300">{formatTime(visit.created_at)}</td>
                    <td className="py-2 pr-3">
                      <span className="inline-flex items-center gap-2 font-medium text-slate-800 dark:text-slate-100">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: colorFor(visit.source) }} />
                        {visit.source}
                      </span>
                      {visit.referrer_host && (
                        <span className="block text-xs text-slate-400">{visit.referrer_host}</span>
                      )}
                    </td>
                    <td className="py-2 pr-3">
                      {visit.kind === "register" ? (
                        <span className="rounded-full bg-rose-50 px-2 py-0.5 text-xs font-semibold text-[#8B1E3F] dark:bg-rose-500/10 dark:text-rose-300">
                          Registration page
                        </span>
                      ) : (
                        <span className="text-slate-700 dark:text-slate-200">{visit.path}</span>
                      )}
                    </td>
                    <td className="py-2 pr-3 capitalize text-slate-600 dark:text-slate-300">{visit.device}</td>
                    <td className="py-2 font-mono text-xs text-slate-500 dark:text-slate-400">{visit.ip_masked || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <p className="flex items-start gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
        <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
        <span>
          WhatsApp does not tell websites that a visitor came from WhatsApp, so those visits appear as &quot;Direct / WhatsApp&quot;.
          To count them exactly, share links with a tag, for example{" "}
          <code className="rounded bg-white px-1 dark:bg-slate-800">aaryavysyamahasabha.com/register?utm_source=whatsapp</code>,{" "}
          <code className="rounded bg-white px-1 dark:bg-slate-800">?utm_source=instagram</code> or{" "}
          <code className="rounded bg-white px-1 dark:bg-slate-800">?utm_source=qr</code>.
        </span>
      </p>
    </section>
  );
}
