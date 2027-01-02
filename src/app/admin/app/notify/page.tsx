"use client";

import { useEffect, useState } from "react";
import { Check, Loader2, Users, X } from "lucide-react";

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

/** Ready-made messages: tap one to fill the form, then edit if needed. */
const READY: { label: string; title: string; body: string }[] = [
  {
    label: "New profiles",
    title: "New profiles this week",
    body: "New brides and grooms have joined. Tap to see the latest profiles.",
  },
  {
    label: "Update profile",
    title: "Keep your profile fresh",
    body: "Add a clear photo and your latest details so families can find you.",
  },
  {
    label: "Check invitations",
    title: "You may have new invitations",
    body: "Open the app to see who is interested in your profile.",
  },
];

const AUDIENCES: { value: Audience; label: string; hint: string }[] = [
  { value: "all", label: "Everyone", hint: "All members" },
  { value: "male", label: "Grooms", hint: "Male profiles" },
  { value: "female", label: "Brides", hint: "Female profiles" },
];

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

/** Admin app: send a phone notification to members in three clear steps. */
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
  const openPage = stats?.pages.includes("/search") ? "/search" : (stats?.pages[0] ?? "/");
  const titleLong = length(title) > titleMax;
  const bodyLong = length(body) > bodyMax;
  const valid = !!title.trim() && !!body.trim() && !titleLong && !bodyLong;
  const canSend = !!stats?.enabled && valid && left > 0 && phones > 0 && !sending;
  const who = AUDIENCES.find((item) => item.value === audience)!;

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
      setNotice({ tone: "good", text: `Sent. ${result.sent} of ${result.total} phones got it.` });
      setTitle("");
      setBody("");
      setStats(await request<Stats>("/push/admin/stats"));
    } catch (error) {
      setNotice({ tone: "bad", text: (error as Error).message });
    } finally {
      setSending(false);
    }
  };

  // One plain sentence on why the button is off, shown above it.
  const blocker = !stats
    ? ""
    : !stats.enabled
      ? "Phone alerts are switched off on the server."
      : left === 0
        ? `Today's ${limit} messages are used. You can send again tomorrow.`
        : phones === 0
          ? audience === "all"
            ? "No member has turned on phone alerts yet."
            : `No ${who.label.toLowerCase()} have turned on phone alerts yet.`
          : !valid && (title || body)
            ? titleLong || bodyLong
              ? "The message is too long. Please shorten it."
              : "Please write both a heading and a message."
            : "";

  return (
    <div className="px-5 pb-32 pt-3">
      <p className="text-[14px] text-[#6b5558]">
        {stats ? (
          <>
            You can send <span className="font-semibold text-[#1f1416]">{left} more</span> today
          </>
        ) : (
          "Loading…"
        )}
      </p>

      {/* Step 1 */}
      <Step n={1} title="Who should get it?" />
      <div className="mt-3 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Who should get it?">
        {AUDIENCES.map((item) => {
          const on = audience === item.value;
          return (
            <button
              key={item.value}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setAudience(item.value)}
              className={`relative rounded-[20px] border-2 px-2 py-3 text-center transition active:scale-[0.98] ${
                on ? "border-[#C9A063] bg-[#fbf4e8]" : "border-[#eee5e6] bg-white"
              }`}
            >
              {on && (
                <span className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#C9A063] text-[#2b1a0e]">
                  <Check className="h-3.5 w-3.5" />
                </span>
              )}
              <span className={`block text-[16px] font-semibold ${on ? "text-[#9C6B30]" : "text-[#1f1416]"}`}>
                {item.label}
              </span>
              <span className="mt-0.5 block text-[12px] text-[#6b5558]">
                {stats ? `${stats.devices[item.value]} phones` : "…"}
              </span>
            </button>
          );
        })}
      </div>

      {/* Step 2 */}
      <Step n={2} title="Write the message" />
      <p className="mt-1 text-[13px] text-[#6b5558]">Tap a ready message, or type your own.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {READY.map((item) => {
          const on = title === item.title && body === item.body;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                setTitle(item.title);
                setBody(item.body);
              }}
              className={`h-10 shrink-0 rounded-full px-4 text-[14px] font-medium transition ${
                on ? "bg-[#C9A063] text-[#2b1a0e]" : "bg-[#f4f1f1] text-[#3d2c2f]"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="mt-3 overflow-hidden rounded-[20px] border border-[#eee5e6] bg-white focus-within:border-[#C9A063]">
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Heading"
          aria-label="Heading"
          className="h-14 w-full border-b border-[#f1ebec] bg-transparent px-4 text-[17px] font-semibold text-[#1f1416] outline-none placeholder:font-normal placeholder:text-[#9a8b8e]"
        />
        <textarea
          value={body}
          onChange={(event) => setBody(event.target.value)}
          rows={3}
          placeholder="Message"
          aria-label="Message"
          className="w-full resize-none bg-transparent px-4 py-3 text-[16px] leading-relaxed text-[#1f1416] outline-none placeholder:text-[#9a8b8e]"
        />
        {(titleLong || bodyLong) && (
          <p className="px-4 pb-3 text-[13px] text-red-600">
            {titleLong ? `Heading: ${length(title)}/${titleMax}` : ""}
            {titleLong && bodyLong ? " · " : ""}
            {bodyLong ? `Message: ${length(body)}/${bodyMax}` : ""}
          </p>
        )}
      </div>

      {/* Step 3 */}
      <Step n={3} title="How it looks on the phone" />
      <div className="mt-3 rounded-[24px] bg-gradient-to-b from-[#3a2a2d] to-[#1f1416] p-3">
        <div className="flex gap-3 rounded-[18px] bg-white/95 p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/icon-192.png" alt="" className="h-10 w-10 shrink-0 rounded-[10px]" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 text-[12px] text-[#6b5558]">
              <span className="font-medium">AVMS Matrimony</span>
              <span>now</span>
            </div>
            <p className="truncate text-[15px] font-semibold text-[#1f1416]">{title.trim() || "Heading"}</p>
            <p className="line-clamp-2 text-[14px] leading-snug text-[#4a3a3d]">{body.trim() || "Message"}</p>
          </div>
        </div>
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

      {/* Send bar, above the bottom tabs */}
      <div
        className="fixed inset-x-0 z-30 border-t border-[#f1ebec] bg-white/95 px-5 pb-3 pt-2 backdrop-blur"
        style={{ bottom: "calc(71px + env(safe-area-inset-bottom, 0px))" }}
      >
        {blocker && <p className="mb-2 text-center text-[13px] text-[#6b5558]">{blocker}</p>}
        <button
          type="button"
          disabled={!canSend}
          onClick={() => setConfirmOpen(true)}
          className="flex h-[3.25rem] w-full items-center justify-center gap-2 rounded-full bg-[#C9A063] text-[17px] font-bold text-[#2b1a0e] active:scale-[0.99] disabled:opacity-40"
        >
          {sending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Users className="h-5 w-5" />}
          {sending ? "Sending…" : `Send to ${who.label}${phones ? ` (${phones})` : ""}`}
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
              <h2 className="text-[21px] font-bold text-[#1f1416]">Send now?</h2>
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
              <span className="font-semibold text-[#1f1416]">{who.label}</span> ({phones}{" "}
              {phones === 1 ? "phone" : "phones"}) will get it right away. It can&apos;t be taken back.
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
                className="h-[3.25rem] flex-1 rounded-full bg-[#C9A063] text-[17px] font-bold text-[#2b1a0e]"
              >
                Send
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Step({ n, title }: { n: number; title: string }) {
  return (
    <h2 className="mt-6 flex items-center gap-2.5 text-[17px] font-bold text-[#1f1416]">
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#C9A063] text-[14px] font-bold text-[#2b1a0e]">
        {n}
      </span>
      {title}
    </h2>
  );
}
