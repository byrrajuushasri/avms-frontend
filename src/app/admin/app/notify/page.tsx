"use client";

import { useEffect, useState } from "react";
import { Heart, Loader2, X } from "lucide-react";

import { ADMIN_BACKEND_URL, authHeaders } from "@/components/admin/admin-session";

type Audience = "all" | "male" | "female";

type Stats = {
  enabled: boolean;
  devices: Record<Audience, number>;
  sent_last_24h: number;
  daily_limit: number;
  limits: { title: number; body: number };
  pages: string[];
};

const length = (value: string) => [...value].length;

async function request<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(`${ADMIN_BACKEND_URL}${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = Array.isArray(data?.message) ? data.message[0] : data?.message;
    throw new Error(message || "Something went wrong. Please try again.");
  }
  return data as T;
}

/** Admin app: send a phone notification to members (same rules as the full admin page). */
export default function AdminAppNotifyPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState<Audience>("all");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<{ tone: "good" | "bad"; text: string } | null>(null);

  useEffect(() => {
    request<Stats>("/push/admin/stats")
      .then(setStats)
      .catch((error: Error) => setNotice({ tone: "bad", text: error.message }));
  }, []);

  const titleMax = stats?.limits.title ?? 60;
  const bodyMax = stats?.limits.body ?? 160;
  const limit = stats?.daily_limit ?? 3;
  const left = Math.max(0, limit - (stats?.sent_last_24h ?? 0));
  const phones = stats?.devices[audience] ?? 0;
  // Tapping the notification opens Profiles (falls back to home).
  const openPage = stats?.pages.includes("/search") ? "/search" : stats?.pages[0] ?? "/";
  const valid = title.trim() && body.trim() && length(title) <= titleMax && length(body) <= bodyMax;
  const canSend = !!stats?.enabled && !!valid && left > 0 && phones > 0 && !sending;

  const send = async () => {
    setConfirmOpen(false);
    setSending(true);
    setNotice(null);
    try {
      const result = await request<{ sent: number; total: number }>("/push/admin/send", {
        title: title.trim(),
        body: body.trim(),
        audience,
        url: openPage,
      });
      setNotice({ tone: "good", text: `Sent to ${result.sent} of ${result.total} phones.` });
      setTitle("");
      setBody("");
      setStats(await request<Stats>("/push/admin/stats"));
    } catch (error) {
      setNotice({ tone: "bad", text: (error as Error).message });
    } finally {
      setSending(false);
    }
  };

  const audiences: { value: Audience; label: string }[] = [
    { value: "all", label: "All" },
    { value: "male", label: "Men" },
    { value: "female", label: "Women" },
  ];

  const buttonLabel = !stats
    ? "Loading…"
    : !stats.enabled
      ? "Notifications are off"
      : left === 0
        ? "Daily limit reached"
        : phones === 0
          ? "No phones to send to"
          : `Send to ${phones} ${phones === 1 ? "phone" : "phones"}`;

  return (
    <div className="flex min-h-[calc(100dvh-76px)] flex-col px-5 pt-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-[26px] font-bold leading-tight tracking-tight text-[#1f1416]">Notify</h1>
        {stats && (
          <span className="rounded-full bg-[#fbe4e7] px-3.5 py-1.5 text-[13px] font-medium text-[#800018]">
            {left} left today
          </span>
        )}
      </div>

      <div className="mt-3 flex items-baseline justify-between">
        <label htmlFor="notify-title" className="text-[15px] font-semibold text-[#1f1416]">
          Title
        </label>
        <span className={`text-[14px] ${length(title) > titleMax ? "text-red-600" : "text-[#6b5558]"}`}>
          {length(title)}/{titleMax}
        </span>
      </div>
      <input
        id="notify-title"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder="5 new profiles this week"
        className="mt-2 h-14 w-full rounded-[20px] bg-[#f4f1f1] px-5 text-[16px] text-[#1f1416] outline-none placeholder:text-[#9a8b8e] focus:ring-2 focus:ring-[#800018]/25"
      />

      <div className="mt-5 flex items-baseline justify-between">
        <label htmlFor="notify-body" className="text-[15px] font-semibold text-[#1f1416]">
          Message
        </label>
        <span className={`text-[14px] ${length(body) > bodyMax ? "text-red-600" : "text-[#6b5558]"}`}>
          {length(body)}/{bodyMax}
        </span>
      </div>
      <textarea
        id="notify-body"
        value={body}
        onChange={(event) => setBody(event.target.value)}
        rows={3}
        placeholder="New brides and grooms joined. Tap to see the latest profiles."
        className="mt-2 w-full resize-none rounded-[20px] bg-[#f4f1f1] px-5 py-4 text-[16px] leading-relaxed text-[#1f1416] outline-none placeholder:text-[#9a8b8e] focus:ring-2 focus:ring-[#800018]/25"
      />

      <p className="mt-5 text-[15px] font-semibold text-[#1f1416]">Send to</p>
      <div className="mt-2 flex rounded-full bg-[#f4f1f1] p-1.5" role="radiogroup" aria-label="Send to">
        {audiences.map((item) => (
          <button
            key={item.value}
            type="button"
            role="radio"
            aria-checked={audience === item.value}
            onClick={() => setAudience(item.value)}
            className={`h-11 flex-1 rounded-full text-[15px] transition ${
              audience === item.value ? "bg-white font-semibold text-[#800018] shadow-sm" : "font-medium text-[#4a3a3d]"
            }`}
          >
            {item.label} {stats ? stats.devices[item.value] : ""}
          </button>
        ))}
      </div>

      <p className="mt-5 text-[15px] font-semibold text-[#1f1416]">Preview</p>
      <div className="mt-2 flex gap-4 rounded-[20px] border border-[#e9e2e3] p-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-[#800018] text-white">
          <Heart className="h-6 w-6" />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-semibold text-[#1f1416]">{title.trim() || "Title"}</span>
          <span className="mt-0.5 line-clamp-2 block text-[14px] leading-snug text-[#6b5558]">
            {body.trim() || "Your message"}
          </span>
        </span>
      </div>

      {notice && (
        <p
          role="status"
          className={`mt-4 rounded-2xl px-4 py-3 text-[15px] font-medium ${
            notice.tone === "good" ? "bg-[#e3f4e8] text-[#17663a]" : "bg-red-50 text-[#800018]"
          }`}
        >
          {notice.text}
        </p>
      )}

      <div className="mt-auto pb-4 pt-6">
        <button
          type="button"
          disabled={!canSend}
          onClick={() => setConfirmOpen(true)}
          className="flex h-[3.5rem] w-full items-center justify-center gap-2 rounded-full bg-[#800018] text-[17px] font-bold text-white active:scale-[0.99] disabled:opacity-50"
        >
          {sending && <Loader2 className="h-5 w-5 animate-spin" />}
          {sending ? "Sending…" : buttonLabel}
        </button>
      </div>

      {confirmOpen && (
        <div
          className="fixed inset-0 z-[9500] flex items-end bg-black/30"
          role="dialog"
          aria-modal="true"
          aria-label="Send notification"
          onClick={(event) => {
            if (event.target === event.currentTarget) setConfirmOpen(false);
          }}
        >
          <div
            className="w-full rounded-t-[28px] bg-white px-6 pt-6 shadow-2xl"
            style={{ paddingBottom: "calc(24px + env(safe-area-inset-bottom, 0px))" }}
          >
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-[21px] font-bold text-[#1f1416]">
                Send to {phones} {phones === 1 ? "phone" : "phones"}?
              </h2>
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                aria-label="Close"
                className="-mr-2 -mt-1 flex h-11 w-11 items-center justify-center rounded-full active:bg-[#f4eeee]"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            <p className="mt-3 text-[16px] leading-6 text-[#4a3a3d]">
              Members&apos; phones get this right away, and it can&apos;t be taken back. {left - 1} more can be sent in the
              next 24 hours.
            </p>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="h-[3.25rem] flex-1 rounded-full border-2 border-[#d9cdd0] text-[17px] font-bold text-[#3d2c2f]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void send()}
                className="h-[3.25rem] flex-1 rounded-full bg-[#800018] text-[17px] font-bold text-white"
              >
                Send now
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
