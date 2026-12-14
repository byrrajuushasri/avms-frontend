"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarClock, RotateCw } from "lucide-react";

import { EmptyState, Panel, SkeletonRows } from "@/components/admin/ui";
import {
  REMINDER_LABEL,
  fetchReminders,
  formatIstDate,
  formatIstDateTime,
  resendReminder,
  type EmailReminder,
  type RemindersResponse,
} from "@/lib/matrimony-registrations";
import { ErrorBanner, Pager, Pill, SearchBox, inputClass, tableShell, tdClass, thClass } from "./shared";

const statusTone = { sent: "green", failed: "red", sending: "amber" } as const;

const STUCK_MS = 60 * 60 * 1000;
const canResend = (r: EmailReminder) =>
  r.status === "failed" || (r.status === "sending" && Date.now() - new Date(r.updated_at).getTime() > STUCK_MS);

export default function RemindersTab({ reloadKey, onNotice }: { reloadKey: number; onNotice: (message: string, ok: boolean) => void }) {
  const [status, setStatus] = useState("all");
  const [type, setType] = useState("all");
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [data, setData] = useState<RemindersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [resending, setResending] = useState<number | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await fetchReminders({ status, type, search: debounced, page, limit }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load reminder history.");
    } finally {
      setLoading(false);
    }
  }, [status, type, debounced, page, limit]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch on filter change
    void load();
  }, [load, reloadKey]);

  const resend = async (id: number) => {
    setResending(id);
    try {
      const result = await resendReminder(id);
      onNotice(result.message, result.success);
      await load();
    } catch (err) {
      onNotice(err instanceof Error ? err.message : "Could not resend the reminder.", false);
    } finally {
      setResending(null);
    }
  };

  const rows = data?.items ?? [];
  const counts = data?.counts ?? {};

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <SearchBox value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Search member ID, name or email" />
          <select aria-label="Delivery status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={`${inputClass} sm:w-44`}>
            <option value="all">All statuses</option>
            <option value="sent">Sent ({counts.sent ?? 0})</option>
            <option value="failed">Failed ({counts.failed ?? 0})</option>
            <option value="sending">Sending ({counts.sending ?? 0})</option>
          </select>
          <select aria-label="Reminder type" value={type} onChange={(e) => { setType(e.target.value); setPage(1); }} className={`${inputClass} sm:w-44`}>
            <option value="all">All reminders</option>
            {Object.entries(REMINDER_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>

        <ErrorBanner message={error} />

        <div className={tableShell}>
          {loading && !data ? (
            <div className="p-5"><SkeletonRows rows={5} /></div>
          ) : rows.length === 0 ? (
            <div className="p-5"><EmptyState message="No reminder emails recorded yet." /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-100 text-sm dark:divide-slate-800">
                <thead className="bg-slate-50/80 dark:bg-slate-800/40">
                  <tr>
                    {["Member", "Reminder", "For expiry", "Status", "Sent / attempted", "Attempts", "Action"].map((h) => (
                      <th key={h} className={thClass}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className={`divide-y divide-slate-100 dark:divide-slate-800 ${loading ? "opacity-60" : ""}`}>
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td className={tdClass}>
                        <p className="font-medium text-slate-900 dark:text-white">{r.profile?.full_name || "—"}</p>
                        <p className="max-w-[240px] truncate text-xs text-slate-500 dark:text-slate-400">#{r.profile_id}{r.member_id ? ` · ${r.member_id}` : ""} · {r.email || "—"}</p>
                      </td>
                      <td className={`${tdClass} whitespace-nowrap`}>
                        {REMINDER_LABEL[r.reminder_type]}
                        {r.triggered_by === "manual" && <span className="ml-1 text-xs text-slate-400">(manual)</span>}
                      </td>
                      <td className={`${tdClass} whitespace-nowrap`}>{formatIstDate(r.expiry_date)}</td>
                      <td className={tdClass}>
                        <Pill tone={statusTone[r.status]}>{r.status}</Pill>
                        {r.failure_reason && <p className="mt-1 max-w-[260px] text-xs text-red-600 dark:text-red-300">{r.failure_reason}</p>}
                      </td>
                      <td className={`${tdClass} whitespace-nowrap text-xs`}>{formatIstDateTime(r.sent_at ?? r.updated_at)}</td>
                      <td className={`${tdClass} text-center tabular-nums`}>{r.attempts}</td>
                      <td className={tdClass}>
                        {canResend(r) ? (
                          <button
                            type="button"
                            disabled={resending === r.id}
                            onClick={() => void resend(r.id)}
                            className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            <RotateCw className={`h-3.5 w-3.5 ${resending === r.id ? "animate-spin" : ""}`} /> Resend
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {data && data.total > 0 && (
            <Pager page={data.page} totalPages={data.totalPages} total={data.total} pageSize={limit} onPage={setPage} onPageSize={(size) => { setLimit(size); setPage(1); }} />
          )}
        </div>
      </div>

      <Panel title="Next scheduled reminders" subtitle="Sent automatically by the daily job (9 AM & 6 PM IST)" icon={CalendarClock}>
        {loading && !data ? (
          <SkeletonRows rows={4} />
        ) : !data?.upcoming.length ? (
          <EmptyState message="No reminders due in the coming days." />
        ) : (
          <ul className="divide-y divide-slate-100 text-sm dark:divide-slate-800">
            {data.upcoming.map((u) => (
              <li key={`${u.profile_id}-${u.reminder_type}`} className="py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate font-medium text-slate-900 dark:text-white">{u.full_name || `#${u.profile_id}`}</p>
                  <span className="whitespace-nowrap text-xs font-semibold text-[#8B1E3F] dark:text-rose-300">{formatIstDate(u.scheduled_for)}</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {REMINDER_LABEL[u.reminder_type]} · expires {formatIstDate(u.current_expiry_date)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
