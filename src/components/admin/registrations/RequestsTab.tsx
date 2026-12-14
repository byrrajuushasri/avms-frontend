"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarPlus, RefreshCw } from "lucide-react";

import { EmptyState, Segmented, SkeletonRows } from "@/components/admin/ui";
import {
  daysLabel,
  fetchExtensionRequests,
  formatIstDate,
  formatIstDateTime,
  type ExtensionRequest,
} from "@/lib/matrimony-registrations";
import type { ExtensionTarget } from "./ExtensionDialog";
import { ErrorBanner, Pill, daysTone, tableShell, tdClass, thClass } from "./shared";

type RequestStatus = "Pending" | "Approved" | "Rejected" | "all";

const STATUS_OPTIONS: { value: RequestStatus; label: string }[] = [
  { value: "Pending", label: "Pending" },
  { value: "Approved", label: "Approved" },
  { value: "Rejected", label: "Rejected" },
  { value: "all", label: "All" },
];

const statusTone = { Pending: "violet", Approved: "green", Rejected: "red" } as const;

export default function RequestsTab({ reloadKey, onReview }: { reloadKey: number; onReview: (target: ExtensionTarget) => void }) {
  const [status, setStatus] = useState<RequestStatus>("Pending");
  const [rows, setRows] = useState<ExtensionRequest[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setRows(await fetchExtensionRequests(status));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load extension requests.");
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch on filter change
    void load();
  }, [load, reloadKey]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented size="xs" value={status} options={STATUS_OPTIONS} onChange={setStatus} />
        <button type="button" onClick={() => void load()} className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>

      <ErrorBanner message={error} />

      <div className={tableShell}>
        {loading && !rows ? (
          <div className="p-5"><SkeletonRows rows={4} /></div>
        ) : !rows?.length ? (
          <div className="p-5"><EmptyState message={status === "Pending" ? "No extension requests are waiting for review." : "No extension requests found."} /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 text-sm dark:divide-slate-800">
              <thead className="bg-slate-50/80 dark:bg-slate-800/40">
                <tr>
                  {["Member", "Requested", "Source", "Member's message", "Current expiry", "Previous extensions", "Status", "Action"].map((h) => (
                    <th key={h} className={thClass}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className={`divide-y divide-slate-100 dark:divide-slate-800 ${loading ? "opacity-60" : ""}`}>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className={tdClass}>
                      <p className="font-medium text-slate-900 dark:text-white">{r.profile?.full_name || "—"}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        #{r.profile_id}{r.profile?.member_id ? ` · ${r.profile.member_id}` : ""} · {r.profile?.email || "no email"}
                      </p>
                    </td>
                    <td className={`${tdClass} whitespace-nowrap text-xs`}>{formatIstDateTime(r.requested_at)}</td>
                    <td className={tdClass}><Pill tone={r.request_source === "user" ? "blue" : "slate"}>{r.request_source === "user" ? "Member" : "Admin"}</Pill></td>
                    <td className={`${tdClass} max-w-[260px] text-xs`}>{r.request_note || <span className="text-slate-400">—</span>}</td>
                    <td className={`${tdClass} whitespace-nowrap`}>
                      <p>{formatIstDate(r.profile?.expiry_date)}</p>
                      {r.status === "Pending" && r.profile && (
                        <Pill tone={daysTone(r.profile.days_remaining, (r.profile.days_remaining ?? 0) <= 0)}>{daysLabel(r.profile.days_remaining)}</Pill>
                      )}
                    </td>
                    <td className={`${tdClass} text-center tabular-nums`}>{r.previous_extensions ?? 0}</td>
                    <td className={tdClass}>
                      <Pill tone={statusTone[r.status]}>{r.status}</Pill>
                      {r.status !== "Pending" && (
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{formatIstDate(r.decided_at)}{r.decided_by_name ? ` · ${r.decided_by_name}` : ""}</p>
                      )}
                    </td>
                    <td className={tdClass}>
                      {r.status === "Pending" ? (
                        <button
                          type="button"
                          onClick={() =>
                            onReview({
                              profileId: r.profile_id,
                              name: r.profile?.full_name ?? null,
                              memberId: r.profile?.member_id ?? null,
                              email: r.profile?.email ?? null,
                              mobile: r.profile?.mobile ?? null,
                              currentExpiry: r.profile?.expiry_date ?? null,
                              requestId: r.id,
                              requestNote: r.request_note,
                            })
                          }
                          className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-[#8B1E3F] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#741934]"
                        >
                          <CalendarPlus className="h-3.5 w-3.5" /> Review
                        </button>
                      ) : r.status === "Approved" ? (
                        <span className="whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">₹{r.contribution_amount} · to {formatIstDate(r.new_expiry_date)}</span>
                      ) : (
                        <span className="text-xs text-slate-500 dark:text-slate-400">{r.admin_notes || "—"}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
