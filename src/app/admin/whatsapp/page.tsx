"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, MessageCircle, RotateCcw, Search, Send, Users } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";

import { EmptyState, Panel, SkeletonRows, StatCard } from "@/components/admin/ui";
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

export default function WhatsAppInvitePage() {
  const [profiles, setProfiles] = useState<MatrimonyProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sent, setSent] = useState<SentMap>({});
  const [template, setTemplate] = useState(DEFAULT_TEMPLATE);
  const [filter, setFilter] = useState<SentFilter>("todo");
  const [activeOnly, setActiveOnly] = useState(true);
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setProfiles(await loadProfiles());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load members.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // State updates happen after the awaited request.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    // Browser-only values (saved in localStorage).
    setSent(readSent());
    setTemplate(readTemplate());
  }, [load]);

  const saveSent = (next: SentMap) => {
    setSent(next);
    writeSent(next);
  };

  const updateTemplate = (value: string) => {
    setTemplate(value);
    writeTemplate(value);
  };

  // Real members with a usable WhatsApp number (test profiles left out).
  const members = useMemo(
    () =>
      profiles
        .filter((profile) => !isTestProfile(profile) && whatsappNumber(profile.mobile))
        .filter((profile) => !activeOnly || profileState(profile) === "active"),
    [profiles, activeOnly],
  );

  const rows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return members
      .filter((profile) => (filter === "all" ? true : filter === "sent" ? !!sent[profile.id] : !sent[profile.id]))
      .filter(
        (profile) =>
          !query ||
          profileName(profile).toLowerCase().includes(query) ||
          String(profile.id) === query.replace(/^#/, "") ||
          String(profile.mobile || "").includes(query),
      )
      .sort((a, b) => a.id - b.id);
  }, [members, sent, filter, search]);

  const sentCount = members.filter((profile) => sent[profile.id]).length;

  const open = (profile: MatrimonyProfile) => {
    const link = inviteLink(template, profile);
    if (!link) return;
    window.open(link, "_blank", "noopener");
    saveSent({ ...sent, [profile.id]: Date.now() });
  };

  const unmark = (profile: MatrimonyProfile) => {
    const next = { ...sent };
    delete next[profile.id];
    saveSent(next);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-white">WhatsApp Invite</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Tap <strong>Send on WhatsApp</strong>: WhatsApp opens with the message ready, then tap Send there. Use this on the
          phone (or WhatsApp Web) of the number you want to send from. Send to about 20–30 members a day.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Users} tone="blue" label="Members with WhatsApp number" value={members.length} loading={loading} />
        <StatCard icon={CheckCircle2} tone="green" label="Message sent" value={sentCount} loading={loading} />
        <StatCard icon={Send} tone="amber" label="Not sent yet" value={members.length - sentCount} loading={loading} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Panel title="Members" subtitle={`${rows.length} shown`} icon={Users}>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <div className="relative min-w-48 flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name, #ID or mobile"
                className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-[#800018] dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            {(
              [
                ["todo", "Not sent"],
                ["sent", "Sent"],
                ["all", "All"],
              ] as [SentFilter, string][]
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value)}
                className={`h-10 rounded-xl px-3.5 text-sm font-medium ring-1 transition ${
                  filter === value
                    ? "bg-[#800018] text-white ring-[#800018]"
                    : "bg-white text-slate-600 ring-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700"
                }`}
              >
                {label}
              </button>
            ))}
            <label className="flex h-10 items-center gap-2 rounded-xl px-2 text-sm text-slate-600 dark:text-slate-300">
              <input type="checkbox" checked={activeOnly} onChange={(event) => setActiveOnly(event.target.checked)} />
              Active only
            </label>
          </div>

          {error ? (
            <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>
          ) : loading ? (
            <SkeletonRows rows={6} height="h-14" />
          ) : rows.length === 0 ? (
            <EmptyState message={filter === "todo" ? "Everyone in this list has been sent the message." : "No members match."} />
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.map((profile) => {
                const sentAt = sent[profile.id];
                return (
                  <li key={profile.id} className="flex flex-wrap items-center gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-slate-900 dark:text-white">
                        {profileName(profile)} <span className="font-mono text-xs text-slate-400">#{profile.id}</span>
                      </p>
                      <p className="text-xs text-slate-500">
                        {GENDER_LABEL[genderOf(profile.gender)]} · {profile.mobile}
                        {sentAt ? <span className="text-green-700"> · Sent {formatSent(sentAt)}</span> : null}
                      </p>
                    </div>
                    {sentAt && (
                      <button
                        type="button"
                        onClick={() => unmark(profile)}
                        title="Mark as not sent"
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Undo
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => open(profile)}
                      className={`inline-flex h-9 items-center gap-2 rounded-lg px-3.5 text-sm font-semibold transition ${
                        sentAt
                          ? "border border-[#25D366] text-[#128C7E] hover:bg-green-50"
                          : "bg-[#25D366] text-white hover:bg-[#1ebe5a]"
                      }`}
                    >
                      <FaWhatsapp className="h-4 w-4" /> {sentAt ? "Send again" : "Send on WhatsApp"}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel
          title="Message"
          subtitle="{name} becomes the member's first name"
          icon={MessageCircle}
          action={
            template !== DEFAULT_TEMPLATE ? (
              <button
                type="button"
                onClick={() => updateTemplate(DEFAULT_TEMPLATE)}
                className="text-xs font-medium text-[#800018] hover:underline"
              >
                Reset
              </button>
            ) : null
          }
        >
          <textarea
            value={template}
            onChange={(event) => updateTemplate(event.target.value)}
            rows={18}
            className="w-full resize-y rounded-xl border border-slate-200 bg-white p-3 text-sm leading-6 text-slate-800 outline-none focus:border-[#800018] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </Panel>
      </div>
    </div>
  );
}
