"use client";

import { useCallback, useEffect, useState } from "react";

import RegistrationPolicy from "@/components/matrimony/RegistrationPolicy";
import {
  daysLabel,
  fetchOwnRegistration,
  formatIstDate,
  requestOwnExtension,
  type OwnRegistration,
} from "@/lib/matrimony-registrations";

/** The signed-in Matrimony user's registration validity and extension. */
export default function MyRegistrationCard() {
  const [data, setData] = useState<OwnRegistration | null>(null);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const [showForm, setShowForm] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await fetchOwnRegistration());
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your registration details.");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchOwnRegistration()
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load your registration details.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const submit = async () => {
    setSending(true);
    setMessage("");
    try {
      await requestOwnExtension(note.trim() || undefined);
      setMessage("Your extension request has been sent. The AVMS administration will contact you about the volunteer contribution.");
      setShowForm(false);
      setNote("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the request.");
    } finally {
      setSending(false);
    }
  };

  if (error && !data) {
    return <p className="mb-6 rounded-xl bg-rose-50 p-4 text-sm text-[#800018]">{error}</p>;
  }
  if (!data?.registration) return null;

  const reg = data.registration;
  const days = reg.days_remaining ?? 0;
  const expired = reg.state === "expired";
  const tone = expired
    ? "border-[#800018]/30 bg-rose-50"
    : days <= 7
      ? "border-amber-300 bg-amber-50"
      : "border-[#a67816]/40 bg-white";

  return (
    <section aria-labelledby="my-registration-title" className={`mx-auto mb-8 max-w-5xl rounded-3xl border p-5 shadow-sm sm:p-7 ${tone}`}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#a67816]">My registration</p>
          <h2 id="my-registration-title" className="mt-1 text-xl font-bold text-[#800018] sm:text-2xl">
            {expired ? "Your free registration has expired" : daysLabel(days)}
          </h2>
          <p className="mt-1 text-sm text-gray-600">
            {reg.registration_type === "Extended" ? "Extended registration" : "Free registration"} · valid until{" "}
            <strong className="text-gray-900">{formatIstDate(reg.current_expiry_date)}</strong>
          </p>
        </div>
        {!expired && (
          <div className="text-right">
            <p className="text-4xl font-bold tabular-nums text-[#800018]">{Math.max(days, 0)}</p>
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">days remaining</p>
          </div>
        )}
      </div>

      <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-3">
        <div className="rounded-xl bg-white/70 p-3 ring-1 ring-gray-100">
          <dt className="text-gray-500">Registration date</dt>
          <dd className="font-semibold text-gray-900">{formatIstDate(reg.registration_date)}</dd>
        </div>
        <div className="rounded-xl bg-white/70 p-3 ring-1 ring-gray-100">
          <dt className="text-gray-500">Original free expiry</dt>
          <dd className="font-semibold text-gray-900">{formatIstDate(reg.original_expiry_date)}</dd>
        </div>
        <div className="rounded-xl bg-white/70 p-3 ring-1 ring-gray-100">
          <dt className="text-gray-500">Extensions approved</dt>
          <dd className="font-semibold text-gray-900">{data.extensions.length}</dd>
        </div>
      </dl>

      <RegistrationPolicy compact className="mt-5" />

      <div className="mt-5">
        {message && <p role="status" className="mb-3 rounded-xl bg-green-50 p-3 text-sm font-medium text-green-800">{message}</p>}
        {error && data && <p role="alert" className="mb-3 rounded-xl bg-rose-50 p-3 text-sm text-[#800018]">{error}</p>}
        {data.pending_request ? (
          <p className="rounded-xl border border-[#a67816]/40 bg-[#fffaf0] p-3 text-sm text-gray-800">
            Extension request sent on <strong>{formatIstDate(data.pending_request.requested_at)}</strong> is awaiting
            approval. The AVMS administration will contact you. Your validity is extended only after approval.
          </p>
        ) : showForm ? (
          <div className="rounded-xl border border-gray-200 bg-white p-4">
            <label htmlFor="extension-note" className="text-sm font-medium text-gray-700">
              Message to the AVMS administration (optional)
            </label>
            <textarea
              id="extension-note"
              rows={3}
              maxLength={1000}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="For example: best time to call, or how you would like to contribute."
              className="mt-2 w-full rounded-xl border border-gray-200 p-3 text-sm outline-none focus:border-[#800018] focus:ring-2 focus:ring-rose-100"
            />
            <div className="mt-3 flex flex-wrap gap-3">
              <button
                type="button"
                disabled={sending}
                onClick={() => void submit()}
                className="rounded-xl bg-[#800018] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#600012] disabled:opacity-60"
              >
                {sending ? "Sending…" : "Send extension request"}
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="rounded-xl border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-700">
                Cancel
              </button>
            </div>
          </div>
        ) : (
          (expired || days <= 30) && (
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="rounded-xl bg-[#800018] px-5 py-2.5 text-sm font-semibold text-white shadow hover:bg-[#600012]"
            >
              Request 180-day extension
            </button>
          )
        )}
      </div>
    </section>
  );
}
