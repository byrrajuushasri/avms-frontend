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

const DAY_MS = 24 * 60 * 60 * 1000;

/** Whole days between two dates (by calendar day). */
const daysBetween = (from: string | null, to: string | null) => {
  if (!from || !to) return null;
  const start = new Date(from);
  const end = new Date(to);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;
  return Math.max(Math.round((end.getTime() - start.getTime()) / DAY_MS), 0);
};

/** Round progress ring: days left (coloured) out of the whole period. */
function DaysRing({ left, total, color }: { left: number; total: number; color: string }) {
  const size = 132;
  const stroke = 12;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const share = total > 0 ? Math.min(Math.max(left / total, 0), 1) : 0;
  return (
    <div className="relative h-[132px] w-[132px] shrink-0">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="h-full w-full -rotate-90"
        role="img"
        aria-label={`${left} of ${total} days left`}
      >
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#efe4e0" strokeWidth={stroke} />
        {share > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${circumference * share} ${circumference}`}
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[34px] font-extrabold leading-none tabular-nums text-[#2a0f14]">{left}</span>
        <span className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-gray-500">days left</span>
      </div>
    </div>
  );
}

/** The signed-in Matrimony user's registration validity and extension. */
export default function MyRegistrationCard({ variant = "web" }: { variant?: "web" | "app" }) {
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

  const actions = (
    <div className="mt-5 empty:hidden">
      {message && <p role="status" className="mb-3 rounded-xl bg-green-50 p-3 text-sm font-medium text-green-800">{message}</p>}
      {error && data && <p role="alert" className="mb-3 rounded-xl bg-rose-50 p-3 text-sm text-[#800018]">{error}</p>}
      {data.pending_request ? (
        <p className="rounded-xl border border-[#a67816]/40 bg-[#fffaf0] p-3 text-sm text-gray-800">
          Extension request sent on <strong>{formatIstDate(data.pending_request.requested_at)}</strong> is awaiting
          approval. The AVMS administration will contact you. Your validity is extended only after approval.
        </p>
      ) : showForm ? (
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <div className="of mt-2">
          <label htmlFor="extension-note" className="of-label">
            Message to the AVMS administration (optional)
          </label>
          <textarea
            id="extension-note"
            rows={3}
            maxLength={1000}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="For example: best time to call, or how you would like to contribute."
            className="w-full rounded-xl border border-gray-200 p-3 pt-4 text-sm outline-none focus:border-[#800018] focus:ring-2 focus:ring-rose-100"
          />
          </div>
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
  );

  if (variant === "app") {
    const total = daysBetween(reg.registration_date, reg.current_expiry_date) ?? Math.max(days, 0);
    const left = expired ? 0 : Math.min(Math.max(days, 0), total || Math.max(days, 0));
    const used = Math.max(total - left, 0);
    const ringColor = expired ? "#9ca3af" : days <= 7 ? "#d97706" : "#800018";
    return (
      <section aria-labelledby="my-registration-title" className="rounded-2xl border border-[#ece4e5] bg-white p-4">
        <h2 id="my-registration-title" className="text-[15px] font-bold text-[#6b5558]">
          My registration
        </h2>
        <div className="mt-3 flex items-center gap-5 border-t border-[#efe7e8] pt-4">
          <DaysRing left={left} total={total} color={ringColor} />
          <div className="min-w-0 flex-1">
            <p className="text-[17px] font-bold leading-snug text-[#800018]">
              {expired ? "Registration expired" : daysLabel(days)}
            </p>
            <p className="mt-0.5 text-[13px] text-gray-600">
              {reg.registration_type === "Extended" ? "Extended" : "Free"} · until {formatIstDate(reg.current_expiry_date)}
            </p>
            <ul className="mt-3 space-y-1.5 text-[13px]">
              <li className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: ringColor }} />
                <span className="text-gray-600">Left</span>
                <span className="ml-auto font-semibold tabular-nums text-[#2a0f14]">{left} days</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#efe4e0] ring-1 ring-[#e0d2cd]" />
                <span className="text-gray-600">Used</span>
                <span className="ml-auto font-semibold tabular-nums text-[#2a0f14]">{used} days</span>
              </li>
              <li className="flex items-center gap-2 border-t border-[#efe7e8] pt-1.5">
                <span className="h-2.5 w-2.5 shrink-0" />
                <span className="text-gray-600">Total</span>
                <span className="ml-auto font-semibold tabular-nums text-[#2a0f14]">{total} days</span>
              </li>
            </ul>
          </div>
        </div>
        <dl className="mt-4 grid grid-cols-3 divide-x divide-[#efe7e8] rounded-xl bg-[#fbf8f8] py-2.5 text-center">
          <div className="px-1">
            <dt className="text-[11px] text-gray-500">Registered</dt>
            <dd className="mt-0.5 text-[13px] font-semibold text-[#2a0f14]">{formatIstDate(reg.registration_date)}</dd>
          </div>
          <div className="px-1">
            <dt className="text-[11px] text-gray-500">Expires</dt>
            <dd className="mt-0.5 text-[13px] font-semibold text-[#2a0f14]">{formatIstDate(reg.current_expiry_date)}</dd>
          </div>
          <div className="px-1">
            <dt className="text-[11px] text-gray-500">Extensions</dt>
            <dd className="mt-0.5 text-[13px] font-semibold text-[#2a0f14]">{data.extensions.length}</dd>
          </div>
        </dl>
        {actions}
      </section>
    );
  }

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

      {actions}
    </section>
  );
}
