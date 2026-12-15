"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CalendarPlus, Download, Eye, RefreshCw } from "lucide-react";

import { EmptyState, Segmented, SkeletonRows } from "@/components/admin/ui";
import {
  REMINDER_LABEL,
  REMINDER_SHORT,
  daysLabel,
  fetchRegistrations,
  formatIstDate,
  formatIstDateTime,
  type Paged,
  type RegistrationFilter,
  type RegistrationRow,
  type RegistrationSort,
  type ReminderStageStatus,
} from "@/lib/matrimony-registrations";
import type { ExtensionTarget } from "./ExtensionDialog";
import { ErrorBanner, Pager, downloadCsv, Pill, SearchBox, daysTone, inputClass, tableShell, tdClass, thClass } from "./shared";

export const FILTERS: { value: RegistrationFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "expiring", label: "Expiring soon" },
  { value: "expired", label: "Expired" },
  { value: "pending", label: "Extension pending" },
  { value: "extended", label: "Extended" },
];

const SORTS: { value: RegistrationSort; label: string }[] = [
  { value: "expiry_asc", label: "Nearest expiry first" },
  { value: "expiry_desc", label: "Latest expiry first" },
  { value: "registered_desc", label: "Newest registration" },
  { value: "name", label: "Name A–Z" },
];

const extensionTone = { None: "slate", Pending: "violet", Approved: "green", Rejected: "red" } as const;

export const toTarget = (row: RegistrationRow): ExtensionTarget => ({
  profileId: row.id,
  name: row.full_name,
  memberId: row.member_id,
  email: row.email,
  mobile: row.mobile,
  currentExpiry: row.current_expiry_date,
  requestId: row.pending_request_id,
});

export default function RegistrationsTab({
  filter,
  onFilter,
  reloadKey,
  onExtend,
}: {
  filter: RegistrationFilter;
  onFilter: (filter: RegistrationFilter) => void;
  reloadKey: number;
  onExtend: (target: ExtensionTarget) => void;
}) {
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [sort, setSort] = useState<RegistrationSort>("expiry_asc");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [data, setData] = useState<Paged<RegistrationRow> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await fetchRegistrations({ search: debounced, filter, sort, page, limit }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load registrations.");
    } finally {
      setLoading(false);
    }
  }, [debounced, filter, sort, page, limit]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch on filter change
    void load();
  }, [load, reloadKey]);

  const exportCsv = async () => {
    setExporting(true);
    try {
      const all = await fetchRegistrations({ search: debounced, filter, sort, all: true });
      downloadCsv(
        `avms-registrations-${filter}-${new Date().toISOString().slice(0, 10)}.csv`,
        ["Profile ID", "Member ID", "Name", "Mobile", "Email", "Registration Date", "Original Free Expiry", "Current Expiry", "Days Remaining", "Type", "Extensions", "Extension Status", "Last Reminder", "Last Reminder Type", "Next Reminder", "Reminder Schedule", "Account Status"],
        all.items.map((r) => [
          r.id, r.member_id, r.full_name, r.mobile, r.email,
          formatIstDate(r.registration_date), formatIstDate(r.original_expiry_date), formatIstDate(r.current_expiry_date),
          r.days_remaining, r.registration_type, r.extension_count, r.extension_status,
          formatIstDateTime(r.last_reminder_at), r.last_reminder_type ? REMINDER_LABEL[r.last_reminder_type] : "",
          r.next_reminder ? `${REMINDER_LABEL[r.next_reminder.type]} (${formatIstDate(r.next_reminder.date)})` : "",
          (r.reminder_schedule ?? []).map((st) => `${REMINDER_SHORT[st.type]}: ${STAGE_STYLE[st.status].label} ${formatIstDate(st.sent_at ?? st.date)}`).join("; "),
          r.status,
        ]),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export failed.");
    } finally {
      setExporting(false);
    }
  };

  const rows = data?.items ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Segmented size="xs" value={filter} options={FILTERS} onChange={(value) => { onFilter(value); setPage(1); }} />
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <SearchBox value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Search member ID, name, email or mobile" />
          <select aria-label="Sort" value={sort} onChange={(e) => { setSort(e.target.value as RegistrationSort); setPage(1); }} className={`${inputClass} sm:w-52`}>
            {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          <button type="button" onClick={() => void load()} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </button>
          <button type="button" disabled={exporting || !data?.total} onClick={() => void exportCsv()} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
            <Download className="h-4 w-4" /> {exporting ? "Exporting…" : "CSV"}
          </button>
        </div>
      </div>

      <ErrorBanner message={error} />

      <div className={tableShell}>
        {loading && !data ? (
          <div className="p-5"><SkeletonRows rows={6} /></div>
        ) : rows.length === 0 ? (
          <div className="p-5"><EmptyState message="No registrations match these filters." /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 text-sm dark:divide-slate-800">
              <thead className="bg-slate-50/80 dark:bg-slate-800/40">
                <tr>
                  {["Member", "Contact", "Registered", "Current expiry", "Days remaining", "Type", "Extension", "Reminders", "Status", "Action"].map((h) => (
                    <th key={h} className={thClass}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className={`divide-y divide-slate-100 dark:divide-slate-800 ${loading ? "opacity-60" : ""}`}>
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                    <td className={tdClass}>
                      <p className="font-medium text-slate-900 dark:text-white">{r.full_name || "—"}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">#{r.id}{r.member_id ? ` · ${r.member_id}` : ""}</p>
                    </td>
                    <td className={tdClass}>
                      <p className="whitespace-nowrap">{r.mobile || "—"}</p>
                      <p className="max-w-[220px] truncate text-xs text-slate-500 dark:text-slate-400" title={r.email ?? ""}>{r.email || "—"}</p>
                    </td>
                    <td className={`${tdClass} whitespace-nowrap`}>{formatIstDate(r.registration_date)}</td>
                    <td className={`${tdClass} whitespace-nowrap font-medium`}>{formatIstDate(r.current_expiry_date)}</td>
                    <td className={tdClass}><Pill tone={daysTone(r.days_remaining, r.state === "expired")}>{daysLabel(r.days_remaining)}</Pill></td>
                    <td className={tdClass}>
                      <Pill tone={r.registration_type === "Extended" ? "blue" : "slate"}>{r.registration_type}{r.extension_count > 1 ? ` ×${r.extension_count}` : ""}</Pill>
                    </td>
                    <td className={tdClass}><Pill tone={extensionTone[r.extension_status]}>{r.extension_status}</Pill></td>
                    <td className={tdClass}>
                      <ReminderList row={r} />
                    </td>
                    <td className={tdClass}><Pill tone={r.status === "Active" ? "green" : "red"}>{r.status}</Pill></td>
                    <td className={tdClass}>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onExtend(toTarget(r))}
                          className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-[#8B1E3F] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#741934]"
                          title={r.pending_request_id ? "Review the pending extension request" : "Record a contribution and extend by 180 days"}
                        >
                          <CalendarPlus className="h-3.5 w-3.5" /> {r.pending_request_id ? "Review" : "Extend"}
                        </button>
                        <Link href={`/admin/matrimony/view/${r.id}`} aria-label="View profile" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
                          <Eye className="h-4 w-4" />
                        </Link>
                      </div>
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
  );
}

const STAGE_STYLE: Record<ReminderStageStatus, { label: string; dot: string; text: string }> = {
  sent: { label: "Sent", dot: "bg-emerald-500", text: "text-emerald-700 dark:text-emerald-300" },
  failed: { label: "Failed", dot: "bg-red-500", text: "text-red-600 dark:text-red-300" },
  sending: { label: "Sending", dot: "bg-amber-400", text: "text-amber-700 dark:text-amber-300" },
  upcoming: { label: "Upcoming", dot: "bg-slate-300 dark:bg-slate-600", text: "text-slate-500 dark:text-slate-400" },
  skipped: { label: "Skipped", dot: "bg-slate-200 dark:bg-slate-700", text: "text-slate-400 dark:text-slate-500" },
  missed: { label: "Not sent", dot: "bg-amber-500", text: "text-amber-700 dark:text-amber-300" },
};

/** Every reminder stage of the current expiry, one per line. */
function ReminderList({ row }: { row: RegistrationRow }) {
  const stages = row.reminder_schedule;
  if (!stages?.length) {
    return (
      <span className="whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
        {row.last_reminder_at ? formatIstDate(row.last_reminder_at) : "Not sent yet"}
      </span>
    );
  }
  const nextIndex = stages.findIndex((s) => s.status === "upcoming");
  return (
    <ul className="min-w-[210px] space-y-1 text-xs">
      {stages.map((stage, index) => {
        const style = STAGE_STYLE[stage.status];
        const isNext = index === nextIndex;
        return (
          <li
            key={stage.type}
            className={`flex items-center gap-2 whitespace-nowrap ${isNext ? "font-semibold text-slate-800 dark:text-slate-100" : "text-slate-600 dark:text-slate-300"}`}
            title={stage.sent_at ? `Sent ${formatIstDateTime(stage.sent_at)}` : undefined}
          >
            <span className={`h-2 w-2 shrink-0 rounded-full ${style.dot}`} />
            <span className="w-[68px]">{REMINDER_SHORT[stage.type]}</span>
            <span className="w-[82px] tabular-nums">{formatIstDate(stage.sent_at ?? stage.date)}</span>
            <span className={style.text}>{isNext ? "Next" : style.label}</span>
          </li>
        );
      })}
    </ul>
  );
}
