"use client";

import { useCallback, useEffect, useState } from "react";
import { Download } from "lucide-react";

import { EmptyState, Segmented, SkeletonRows } from "@/components/admin/ui";
import {
  fetchExtensionHistory,
  formatIstDate,
  formatIstDateTime,
  type ExtensionRequest,
  type Paged,
} from "@/lib/matrimony-registrations";
import { ErrorBanner, Pager, Pill, SearchBox, downloadCsv, tableShell, tdClass, thClass } from "./shared";

type HistoryStatus = "all" | "Approved" | "Rejected";

const OPTIONS: { value: HistoryStatus; label: string }[] = [
  { value: "all", label: "All decisions" },
  { value: "Approved", label: "Approved" },
  { value: "Rejected", label: "Rejected" },
];

const amount = (value: string | null) => (value ? `₹${Number(value).toLocaleString("en-IN")}` : "—");

export default function HistoryTab({ reloadKey }: { reloadKey: number }) {
  const [status, setStatus] = useState<HistoryStatus>("all");
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [data, setData] = useState<Paged<ExtensionRequest> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await fetchExtensionHistory({ search: debounced, status, page, limit }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load extension history.");
    } finally {
      setLoading(false);
    }
  }, [debounced, status, page, limit]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch on filter change
    void load();
  }, [load, reloadKey]);

  const exportCsv = async () => {
    try {
      const all = await fetchExtensionHistory({ search: debounced, status, all: true });
      downloadCsv(
        `avms-extension-history-${new Date().toISOString().slice(0, 10)}.csv`,
        ["Profile ID", "Member ID", "Name", "Email", "Status", "Previous Expiry", "Extension Days", "Contribution Amount", "Contribution Date", "Reference", "Requested", "Decision Date", "Decided By", "New Expiry", "Confirmation Email", "Admin Notes"],
        all.items.map((r) => [
          r.profile_id, r.profile?.member_id, r.profile?.full_name, r.profile?.email, r.status,
          formatIstDate(r.previous_expiry_date), r.extension_days, r.contribution_amount, r.contribution_date, r.contribution_reference,
          formatIstDateTime(r.requested_at), formatIstDateTime(r.decided_at), r.decided_by_name, formatIstDate(r.new_expiry_date),
          r.confirmation_email_status, r.admin_notes,
        ]),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export failed.");
    }
  };

  const rows = data?.items ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Segmented size="xs" value={status} options={OPTIONS} onChange={(value) => { setStatus(value); setPage(1); }} />
        <div className="flex gap-2">
          <SearchBox value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Search member ID, name or email" />
          <button type="button" disabled={!data?.total} onClick={() => void exportCsv()} className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
            <Download className="h-4 w-4" /> CSV
          </button>
        </div>
      </div>

      <ErrorBanner message={error} />

      <div className={tableShell}>
        {loading && !data ? (
          <div className="p-5"><SkeletonRows rows={5} /></div>
        ) : rows.length === 0 ? (
          <div className="p-5"><EmptyState message="No extensions have been decided yet." /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 text-sm dark:divide-slate-800">
              <thead className="bg-slate-50/80 dark:bg-slate-800/40">
                <tr>
                  {["Member", "Previous expiry", "Duration", "Contribution", "Contribution date", "Decision date", "Decided by", "New expiry", "Status"].map((h) => (
                    <th key={h} className={thClass}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className={`divide-y divide-slate-100 dark:divide-slate-800 ${loading ? "opacity-60" : ""}`}>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className={tdClass}>
                      <p className="font-medium text-slate-900 dark:text-white">{r.profile?.full_name || "—"}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">#{r.profile_id}{r.profile?.member_id ? ` · ${r.profile.member_id}` : ""}</p>
                    </td>
                    <td className={`${tdClass} whitespace-nowrap`}>{formatIstDate(r.previous_expiry_date)}</td>
                    <td className={`${tdClass} whitespace-nowrap`}>{r.status === "Approved" ? `${r.extension_days} days` : "—"}</td>
                    <td className={tdClass}>
                      <p className="whitespace-nowrap font-medium">{amount(r.contribution_amount)}</p>
                      {r.contribution_reference && <p className="max-w-[180px] truncate text-xs text-slate-500 dark:text-slate-400" title={r.contribution_reference}>{r.contribution_reference}</p>}
                    </td>
                    <td className={`${tdClass} whitespace-nowrap`}>{formatIstDate(r.contribution_date)}</td>
                    <td className={`${tdClass} whitespace-nowrap`}>{formatIstDate(r.decided_at)}</td>
                    <td className={tdClass}>{r.decided_by_name || "—"}</td>
                    <td className={`${tdClass} whitespace-nowrap font-medium`}>{formatIstDate(r.new_expiry_date)}</td>
                    <td className={tdClass}>
                      <Pill tone={r.status === "Approved" ? "green" : "red"}>{r.status}</Pill>
                      {r.status === "Approved" && r.confirmation_email_status === "failed" && (
                        <p className="mt-1 text-xs text-red-600 dark:text-red-300">Confirmation email failed</p>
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
  );
}
