"use client";

import { useEffect, useState } from "react";
import { CalendarPlus, X } from "lucide-react";

import {
  REGISTRATION_POLICY,
  approveExtension,
  createExtensionRequest,
  fetchProfileExtensions,
  formatIstDate,
  rejectExtension,
  todayIst,
  type ExtensionRequest,
} from "@/lib/matrimony-registrations";
import { Pill, inputClass } from "./shared";

export interface ExtensionTarget {
  profileId: number;
  name: string | null;
  memberId: string | null;
  email: string | null;
  mobile: string | null;
  currentExpiry: string | null;
  /** Existing pending request, if any. Without one, a request is recorded first. */
  requestId: number | null;
  requestNote?: string | null;
}

const addDaysIso = (value: string | null, days: number) => {
  if (!value) return null;
  return new Date(new Date(value).getTime() + days * 86_400_000).toISOString();
};

/**
 * Approve (or reject) a 180-day extension: records the volunteer
 * contribution. The expiry date changes only when the admin approves.
 */
export default function ExtensionDialog({
  target,
  onClose,
  onDone,
}: {
  target: ExtensionTarget;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayIst());
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [history, setHistory] = useState<ExtensionRequest[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchProfileExtensions(target.profileId)
      .then((rows) => {
        if (!cancelled) setHistory(rows);
      })
      .catch(() => {
        if (!cancelled) setHistory([]);
      });
    return () => {
      cancelled = true;
    };
  }, [target.profileId]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  const ensureRequest = async () =>
    target.requestId ?? (await createExtensionRequest(target.profileId, "Recorded by admin")).data.id;

  const approve = async () => {
    setError("");
    const value = Number(amount);
    if (!amount.trim() || !Number.isFinite(value) || value <= 0) {
      setError("Enter the contribution amount received.");
      return;
    }
    if (!date) {
      setError("Enter the contribution date.");
      return;
    }
    setBusy(true);
    try {
      const requestId = await ensureRequest();
      const result = await approveExtension(requestId, {
        contribution_amount: amount.trim(),
        contribution_date: date,
        contribution_reference: reference.trim() || undefined,
        admin_notes: notes.trim() || undefined,
      });
      onDone(result.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not approve the extension.");
    } finally {
      setBusy(false);
    }
  };

  const reject = async () => {
    if (!target.requestId) return;
    setBusy(true);
    setError("");
    try {
      const result = await rejectExtension(target.requestId, notes.trim() || undefined);
      onDone(result.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reject the request.");
    } finally {
      setBusy(false);
    }
  };

  const nextExpiry = addDaysIso(target.currentExpiry, 180);
  const threeDigits = amount.trim() !== "" && !(Number(amount) >= 100 && Number(amount) <= 999);

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4" onClick={() => !busy && onClose()}>
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="extension-dialog-title"
        onClick={(event) => event.stopPropagation()}
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white shadow-2xl dark:bg-slate-900 sm:rounded-3xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5 dark:border-slate-800">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#8B1E3F]/10 text-[#8B1E3F] dark:text-rose-300">
              <CalendarPlus className="h-5 w-5" />
            </span>
            <div>
              <h2 id="extension-dialog-title" className="text-base font-semibold text-slate-900 dark:text-white">
                180-day extension · {target.name || `Profile #${target.profileId}`}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                #{target.profileId}
                {target.memberId ? ` · ${target.memberId}` : ""} · {target.email || "no email"} · {target.mobile || "no mobile"}
              </p>
            </div>
          </div>
          <button type="button" aria-label="Close" onClick={onClose} disabled={busy} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="space-y-5 px-6 py-5">
          <p className="rounded-2xl border border-[#a67816]/30 bg-[#fffaf0] px-4 py-3 text-sm text-slate-700 dark:border-amber-500/20 dark:bg-amber-500/5 dark:text-slate-200">
            {REGISTRATION_POLICY.extension}
          </p>

          <div className="grid gap-3 rounded-2xl bg-slate-50 p-4 text-sm dark:bg-slate-800/50 sm:grid-cols-2">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Current expiry</p>
              <p className="font-semibold text-slate-900 dark:text-white">{formatIstDate(target.currentExpiry)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">New expiry after approval</p>
              <p className="font-semibold text-emerald-700 dark:text-emerald-300">{formatIstDate(nextExpiry)}</p>
            </div>
            {target.requestNote && (
              <div className="sm:col-span-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">Member&apos;s message</p>
                <p className="text-slate-700 dark:text-slate-200">{target.requestNote}</p>
              </div>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Contribution amount (₹) <span className="text-red-500">*</span>
              <input type="number" inputMode="decimal" min={1} step="1" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g. 500" className={`${inputClass} mt-1.5`} />
              {threeDigits && <span className="mt-1 block text-xs text-amber-600">Policy contribution is three digits (₹100–₹999).</span>}
            </label>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Contribution date <span className="text-red-500">*</span>
              <input type="date" value={date} max={todayIst()} onChange={(e) => setDate(e.target.value)} className={`${inputClass} mt-1.5`} />
            </label>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 sm:col-span-2">
              Transaction / reference details
              <input type="text" maxLength={150} value={reference} onChange={(e) => setReference(e.target.value)} placeholder="UPI ref, receipt no., cash received by…" className={`${inputClass} mt-1.5`} />
            </label>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 sm:col-span-2">
              Admin notes
              <textarea rows={2} maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} className={`${inputClass} mt-1.5 h-auto py-2`} />
            </label>
          </div>

          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Previous extensions</h3>
            {history === null ? (
              <p className="text-sm text-slate-400">Loading…</p>
            ) : history.filter((h) => h.status !== "Pending").length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">No previous extensions.</p>
            ) : (
              <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-100 text-sm dark:divide-slate-800 dark:border-slate-800">
                {history
                  .filter((h) => h.status !== "Pending")
                  .map((h) => (
                    <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                      <span className="text-slate-600 dark:text-slate-300">
                        {formatIstDate(h.decided_at)} · {h.status === "Approved" ? `₹${h.contribution_amount} · ${formatIstDate(h.previous_expiry_date)} → ${formatIstDate(h.new_expiry_date)}` : h.admin_notes || "Rejected"}
                      </span>
                      <Pill tone={h.status === "Approved" ? "green" : "red"}>{h.status}</Pill>
                    </li>
                  ))}
              </ul>
            )}
          </div>

          {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">{error}</p>}
        </div>

        <footer className="flex flex-col-reverse gap-2 border-t border-slate-100 px-6 py-4 dark:border-slate-800 sm:flex-row sm:justify-between">
          <div>
            {target.requestId && (
              <button type="button" disabled={busy} onClick={() => void reject()} className="h-10 w-full rounded-xl border border-red-200 px-4 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50 dark:border-red-500/30 dark:hover:bg-red-500/10 sm:w-auto">
                Reject request
              </button>
            )}
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <button type="button" disabled={busy} onClick={onClose} className="h-10 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
              Cancel
            </button>
            <button type="button" disabled={busy} onClick={() => void approve()} className="h-10 rounded-xl bg-[#8B1E3F] px-5 text-sm font-semibold text-white shadow-sm hover:bg-[#741934] disabled:opacity-60">
              {busy ? "Saving…" : "Approve & extend 180 days"}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
