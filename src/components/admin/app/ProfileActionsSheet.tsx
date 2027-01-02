"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Bell, ChevronRight, Heart, Loader2, X } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";

import { ADMIN_BACKEND_URL, authHeaders } from "@/components/admin/admin-session";
import { profileName, type MatrimonyProfile } from "@/components/admin/matrimony/data";
import { inviteLink, readSent, readTemplate, writeSent } from "@/components/admin/whatsapp-invite";
import { ADMIN_APP_HOME, ProfilePhoto } from "./admin-app";

type Phones = { enabled: boolean; devices: number; limits: { title: number; body: number } };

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

/**
 * Admin app, ⋮ on a profile: WhatsApp invite, this member's invitations,
 * and a personal phone notification. Slides up from the bottom.
 */
export default function ProfileActionsSheet({ profile, onClose }: { profile: MatrimonyProfile; onClose: () => void }) {
  const [view, setView] = useState<"menu" | "notify">("menu");
  const [phones, setPhones] = useState<Phones | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<{ tone: "good" | "bad"; text: string } | null>(null);
  const [sentAt, setSentAt] = useState<number | null>(null);

  const waLink = inviteLink(readTemplate(), profile);

  useEffect(() => {
    // Browser-only value (saved in localStorage).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSentAt(readSent()[profile.id] ?? null);
    request<Phones>(`/push/admin/member/${profile.id}`)
      .then(setPhones)
      .catch(() => setPhones({ enabled: false, devices: 0, limits: { title: 60, body: 160 } }));
  }, [profile.id]);

  const sendWhatsApp = () => {
    if (!waLink) return;
    window.open(waLink, "_blank", "noopener");
    const now = Date.now();
    writeSent({ ...readSent(), [profile.id]: now });
    setSentAt(now);
  };

  const titleMax = phones?.limits.title ?? 60;
  const bodyMax = phones?.limits.body ?? 160;
  const canSend =
    !!phones?.enabled &&
    phones.devices > 0 &&
    !!title.trim() &&
    !!body.trim() &&
    length(title) <= titleMax &&
    length(body) <= bodyMax &&
    !sending;

  const sendNotification = async () => {
    setSending(true);
    setNotice(null);
    try {
      const result = await request<{ sent: number; total: number }>(`/push/admin/member/${profile.id}`, {
        title: title.trim(),
        body: body.trim(),
      });
      setNotice({ tone: "good", text: `Sent to ${result.sent} of ${result.total} ${result.total === 1 ? "phone" : "phones"}.` });
      setTitle("");
      setBody("");
    } catch (error) {
      setNotice({ tone: "bad", text: (error as Error).message });
    } finally {
      setSending(false);
    }
  };

  const phonesText = !phones
    ? "Checking…"
    : !phones.enabled
      ? "Phone alerts are off"
      : phones.devices === 0
        ? "Has not turned on phone alerts"
        : `Alerts on ${phones.devices} ${phones.devices === 1 ? "phone" : "phones"}`;

  const rowCls = "flex w-full items-center gap-4 rounded-2xl px-2 py-3 text-left active:bg-[#faf6f6] disabled:opacity-50";
  const iconCls = "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl";

  return (
    <div
      className="fixed inset-0 z-[9500] flex items-end bg-black/25"
      style={{ animation: "app-fade-in 160ms ease-out" }}
      role="dialog"
      aria-modal="true"
      aria-label={`Options for ${profileName(profile)}`}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="max-h-[90dvh] w-full overflow-y-auto rounded-t-[28px] bg-white px-4 pt-3 shadow-2xl"
        style={{ animation: "app-sheet-up 220ms ease-out", paddingBottom: "calc(20px + env(safe-area-inset-bottom, 0px))" }}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#e2d8d9]" aria-hidden="true" />
        <div className="flex items-center gap-3 px-2">
          {view === "notify" ? (
            <button
              type="button"
              onClick={() => setView("menu")}
              aria-label="Back"
              className="-ml-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full active:bg-[#f4eeee]"
            >
              <ArrowLeft className="h-6 w-6" />
            </button>
          ) : (
            <ProfilePhoto profile={profile} className="h-12 w-12 shrink-0 rounded-2xl" />
          )}
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-[18px] font-bold text-[#1f1416]">
              {view === "notify" ? "Send notification" : profileName(profile)}
            </h2>
            <p className="truncate text-[13px] text-[#6b5558]">
              {view === "notify" ? profileName(profile) : `#${profile.id}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="-mr-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full active:bg-[#f4eeee]"
            aria-label="Close"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {view === "menu" ? (
          <ul className="mt-2">
            <li>
              <button type="button" onClick={sendWhatsApp} disabled={!waLink} className={rowCls}>
                <span className={`${iconCls} bg-[#e7f8ee] text-[#128C7E]`}>
                  <FaWhatsapp className="h-6 w-6" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[16px] font-semibold text-[#1f1416]">WhatsApp invite</span>
                  <span className={`block text-[13px] ${sentAt ? "text-green-700" : "text-[#6b5558]"}`}>
                    {!waLink
                      ? "No valid mobile number"
                      : sentAt
                        ? `Sent ${new Date(sentAt).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })} · send again`
                        : "Opens WhatsApp with the invite message"}
                  </span>
                </span>
              </button>
            </li>
            <li>
              <Link href={`${ADMIN_APP_HOME}/invitations?profile=${profile.id}`} onClick={onClose} className={rowCls}>
                <span className={`${iconCls} bg-[#f6eddf] text-[#9C6B30]`}>
                  <Heart className="h-6 w-6" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[16px] font-semibold text-[#1f1416]">Invitations</span>
                  <span className="block text-[13px] text-[#6b5558]">Interest requests sent and received</span>
                </span>
                <ChevronRight className="h-5 w-5 text-[#b5a5a8]" />
              </Link>
            </li>
            <li>
              <button type="button" onClick={() => setView("notify")} className={rowCls}>
                <span className={`${iconCls} bg-[#f6ecdf] text-[#7a2a3a]`}>
                  <Bell className="h-6 w-6" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[16px] font-semibold text-[#1f1416]">Send notification</span>
                  <span className="block text-[13px] text-[#6b5558]">{phonesText}</span>
                </span>
                <ChevronRight className="h-5 w-5 text-[#b5a5a8]" />
              </button>
            </li>
          </ul>
        ) : (
          <div className="px-2 pt-3">
            <p className={`text-[13px] ${phones && phones.devices > 0 ? "text-green-700" : "text-[#800018]"}`}>{phonesText}</p>
            <div className="mt-3 flex items-baseline justify-between">
              <label htmlFor="member-notify-title" className="text-[15px] font-semibold text-[#1f1416]">
                Title
              </label>
              <span className={`text-[13px] ${length(title) > titleMax ? "text-red-600" : "text-[#6b5558]"}`}>
                {length(title)}/{titleMax}
              </span>
            </div>
            <input
              id="member-notify-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Please add your photo"
              className="mt-2 h-13 w-full rounded-[18px] bg-[#f4f1f1] px-4 text-[16px] text-[#1f1416] outline-none placeholder:text-[#9a8b8e] focus:ring-2 focus:ring-[#C9A063]/40"
            />
            <div className="mt-4 flex items-baseline justify-between">
              <label htmlFor="member-notify-body" className="text-[15px] font-semibold text-[#1f1416]">
                Message
              </label>
              <span className={`text-[13px] ${length(body) > bodyMax ? "text-red-600" : "text-[#6b5558]"}`}>
                {length(body)}/{bodyMax}
              </span>
            </div>
            <textarea
              id="member-notify-body"
              value={body}
              onChange={(event) => setBody(event.target.value)}
              rows={3}
              placeholder="Profiles with a photo get more interest requests."
              className="mt-2 w-full resize-none rounded-[18px] bg-[#f4f1f1] px-4 py-3 text-[16px] leading-relaxed text-[#1f1416] outline-none placeholder:text-[#9a8b8e] focus:ring-2 focus:ring-[#C9A063]/40"
            />
            {notice && (
              <p
                role={notice.tone === "bad" ? "alert" : "status"}
                className={`mt-3 rounded-2xl px-4 py-3 text-[14px] ${
                  notice.tone === "good" ? "bg-green-50 text-green-800" : "bg-red-50 text-[#800018]"
                }`}
              >
                {notice.text}
              </p>
            )}
            <button
              type="button"
              onClick={() => void sendNotification()}
              disabled={!canSend}
              className="mt-4 flex h-[3.25rem] w-full items-center justify-center gap-2 rounded-full bg-[#C9A063] text-[16px] font-bold text-[#2b1a0e] disabled:opacity-45"
            >
              {sending && <Loader2 className="h-5 w-5 animate-spin" />}
              Send notification
            </button>
            <p className="mt-2 text-center text-[12px] text-[#6b5558]">Up to 3 messages per member in 24 hours.</p>
          </div>
        )}
      </div>
    </div>
  );
}
