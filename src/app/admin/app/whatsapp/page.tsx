"use client";

import { useEffect, useMemo, useState } from "react";
import { MessageSquareText, RotateCcw, Search, X } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";

import { ProfilePhoto } from "@/components/admin/app/admin-app";
import {
  GENDER_LABEL,
  genderOf,
  isTestProfile,
  loadProfiles,
  profileName,
  profileState,
  type MatrimonyProfile,
} from "@/components/admin/matrimony/data";
import {
  DEFAULT_TEMPLATE,
  formatSent,
  inviteLink,
  readSent,
  readTemplate,
  whatsappNumber,
  writeSent,
  writeTemplate,
  type SentMap,
} from "@/components/admin/whatsapp-invite";

type SentFilter = "todo" | "sent" | "all";

const FILTERS: { value: SentFilter; label: string }[] = [
  { value: "todo", label: "Not sent" },
  { value: "sent", label: "Sent" },
  { value: "all", label: "All" },
];

/**
 * Admin app: WhatsApp invite. Same list, message and "Sent" marks as the
 * full admin page; tapping Send opens WhatsApp with the message ready.
 */
export default function AdminAppWhatsAppPage() {
  const [profiles, setProfiles] = useState<MatrimonyProfile[] | null>(null);
  const [error, setError] = useState("");
  const [sent, setSent] = useState<SentMap>({});
  const [template, setTemplate] = useState(DEFAULT_TEMPLATE);
  const [filter, setFilter] = useState<SentFilter>("todo");
  const [query, setQuery] = useState("");
  const [messageOpen, setMessageOpen] = useState(false);

  useEffect(() => {
    loadProfiles()
      .then(setProfiles)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not load members."));
    // Browser-only values (saved in localStorage).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSent(readSent());
    setTemplate(readTemplate());
  }, []);

  // Active real members with a usable WhatsApp number.
  const members = useMemo(
    () =>
      (profiles ?? []).filter(
        (profile) => !isTestProfile(profile) && whatsappNumber(profile.mobile) && profileState(profile) === "active",
      ),
    [profiles],
  );

  const rows = useMemo(() => {
    const text = query.trim().toLowerCase();
    return members
      .filter((profile) => (filter === "all" ? true : filter === "sent" ? !!sent[profile.id] : !sent[profile.id]))
      .filter(
        (profile) =>
          !text ||
          profileName(profile).toLowerCase().includes(text) ||
          String(profile.id) === text.replace(/^#/, "") ||
          String(profile.mobile || "").includes(text),
      )
      .sort((a, b) => a.id - b.id);
  }, [members, sent, filter, query]);

  const sentCount = members.filter((profile) => sent[profile.id]).length;

  const saveSent = (next: SentMap) => {
    setSent(next);
    writeSent(next);
  };

  const updateTemplate = (value: string) => {
    setTemplate(value);
    writeTemplate(value);
  };

  const send = (profile: MatrimonyProfile) => {
    const link = inviteLink(template, profile);
    if (!link) return;
    window.open(link, "_blank", "noopener");
    saveSent({ ...sent, [profile.id]: Date.now() });
  };

  const undo = (profile: MatrimonyProfile) => {
    const next = { ...sent };
    delete next[profile.id];
    saveSent(next);
  };

  return (
    <div className="px-5 pt-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-[26px] font-bold leading-tight tracking-tight text-[#1f1416]">WhatsApp invite</h1>
        <button
          type="button"
          onClick={() => setMessageOpen(true)}
          aria-label="Edit message"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#f4f1f1] text-[#2b1416] active:scale-95"
        >
          <MessageSquareText className="h-5 w-5" />
        </button>
      </div>
      <p className="mt-1 text-[14px] text-[#6b5558]">
        {profiles ? `${sentCount} sent · ${members.length - sentCount} not sent yet` : "Loading members…"}
      </p>

      <label className="mt-4 flex h-14 items-center gap-3 rounded-full bg-[#f4f1f1] px-5">
        <Search className="h-5 w-5 shrink-0 text-[#6b5558]" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search name, ID or mobile"
          aria-label="Search name, ID or mobile"
          className="min-w-0 flex-1 bg-transparent text-[16px] text-[#1f1416] outline-none placeholder:text-[#7d6d70]"
        />
        {query && (
          <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="text-[#6b5558]">
            <X className="h-5 w-5" />
          </button>
        )}
      </label>

      <div className="mt-3 flex rounded-full bg-[#f4f1f1] p-1.5" role="radiogroup" aria-label="Show">
        {FILTERS.map((item) => (
          <button
            key={item.value}
            type="button"
            role="radio"
            aria-checked={filter === item.value}
            onClick={() => setFilter(item.value)}
            className={`h-10 flex-1 rounded-full text-[15px] transition ${
              filter === item.value ? "bg-white font-semibold text-[#800018] shadow-sm" : "font-medium text-[#4a3a3d]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <p className="mt-3 text-[13px] leading-snug text-[#6b5558]">
        Send opens WhatsApp with the message ready; tap Send there. About 20–30 members a day.
      </p>

      {error ? (
        <p role="alert" className="mt-6 rounded-2xl bg-red-50 p-4 text-[15px] text-[#800018]">
          {error}
        </p>
      ) : !profiles ? (
        <ul className="mt-3" aria-label="Loading">
          {Array.from({ length: 6 }, (_, index) => (
            <li key={index} className="flex items-center gap-4 py-3">
              <span className="h-[52px] w-[52px] animate-pulse rounded-[16px] bg-[#f1ecec]" />
              <span className="flex-1 space-y-2">
                <span className="block h-4 w-2/5 animate-pulse rounded bg-[#f1ecec]" />
                <span className="block h-3.5 w-1/4 animate-pulse rounded bg-[#f1ecec]" />
              </span>
            </li>
          ))}
        </ul>
      ) : rows.length === 0 ? (
        <p className="mt-12 text-center text-[16px] text-[#6b5558]">
          {filter === "todo" && !query ? "Everyone has been sent the message." : "No members match."}
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-[#f1ebec]">
          {rows.map((profile) => {
            const sentAt = sent[profile.id];
            return (
              <li key={profile.id} className="flex items-center gap-4 py-3">
                <ProfilePhoto profile={profile} className="h-[52px] w-[52px] shrink-0 rounded-[16px]" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[16px] font-medium text-[#1f1416]">{profileName(profile)}</p>
                  <p className="truncate text-[13px] text-[#6b5558]">
                    {GENDER_LABEL[genderOf(profile.gender)]} · {profile.mobile}
                  </p>
                  {sentAt ? (
                    <p className="flex items-center gap-2 text-[13px] text-green-700">
                      Sent {formatSent(sentAt)}
                      <button
                        type="button"
                        onClick={() => undo(profile)}
                        className="inline-flex items-center gap-1 font-medium text-[#6b5558]"
                        aria-label={`Mark ${profileName(profile)} as not sent`}
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Undo
                      </button>
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => send(profile)}
                  className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-[14px] font-semibold active:scale-95 ${
                    sentAt ? "border border-[#25D366] text-[#128C7E]" : "bg-[#25D366] text-white"
                  }`}
                >
                  <FaWhatsapp className="h-4 w-4" /> {sentAt ? "Again" : "Send"}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {messageOpen && (
        <div
          className="fixed inset-0 z-[9500] flex items-end bg-black/25"
          role="dialog"
          aria-modal="true"
          aria-label="Message"
          onClick={(event) => {
            if (event.target === event.currentTarget) setMessageOpen(false);
          }}
        >
          <div
            className="w-full rounded-t-[28px] bg-white px-6 pt-6 shadow-2xl"
            style={{ paddingBottom: "calc(20px + env(safe-area-inset-bottom, 0px))" }}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[22px] font-bold text-[#1f1416]">Message</h2>
              <button
                type="button"
                onClick={() => setMessageOpen(false)}
                className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full active:bg-[#f4eeee]"
                aria-label="Close"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            <p className="mt-1 text-[13px] text-[#6b5558]">{"{name}"} becomes the member&apos;s first name.</p>
            <textarea
              value={template}
              onChange={(event) => updateTemplate(event.target.value)}
              rows={12}
              aria-label="Message"
              className="mt-3 max-h-[55dvh] w-full resize-none rounded-[20px] bg-[#f4f1f1] px-4 py-3 text-[15px] leading-relaxed text-[#1f1416] outline-none focus:ring-2 focus:ring-[#800018]/25"
            />
            <div className="mt-4 flex gap-3">
              {template !== DEFAULT_TEMPLATE && (
                <button
                  type="button"
                  onClick={() => updateTemplate(DEFAULT_TEMPLATE)}
                  className="h-[3.25rem] flex-1 rounded-full border border-[#800018] text-[16px] font-semibold text-[#800018]"
                >
                  Reset
                </button>
              )}
              <button
                type="button"
                onClick={() => setMessageOpen(false)}
                className="h-[3.25rem] flex-1 rounded-full bg-[#800018] text-[16px] font-bold text-white"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
