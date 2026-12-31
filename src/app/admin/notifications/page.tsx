"use client";

import { useCallback, useEffect, useState } from "react";
import {
  BellOff,
  BellRing,
  CheckCircle2,
  History,
  Loader2,
  Send,
  Smartphone,
  UserRound,
  Users,
} from "lucide-react";

import { ADMIN_BACKEND_URL, authHeaders, getAdminToken } from "@/components/admin/admin-session";
import { EmptyState, Panel, SkeletonRows, StatCard } from "@/components/admin/ui";
import {
  disableAdminTestPush,
  enableAdminTestPush,
  getPushState,
  type PushState,
} from "@/lib/push";

type Audience = "all" | "male" | "female";

type Broadcast = {
  id: number;
  title: string;
  body: string;
  audience: Audience | "test";
  url: string;
  is_test: boolean;
  device_count: number;
  sent_count: number;
  sent_by: string | null;
  created_at: string;
};

type Stats = {
  enabled: boolean;
  devices: { all: number; male: number; female: number };
  admin_devices: number;
  sent_last_24h: number;
  daily_limit: number;
  limits: { title: number; body: number };
  pages: string[];
  history: Broadcast[];
};

const PAGE_LABELS: Record<string, string> = {
  "/": "Home",
  "/search": "Profiles",
  "/contact": "Contact",
  "/notifications": "Notifications",
};

const AUDIENCE_LABELS: Record<string, string> = {
  all: "All members",
  male: "Men",
  female: "Women",
  test: "Test (my devices)",
};

const chip = (active: boolean) =>
  `inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
    active
      ? "border-[#8B1E3F] bg-[#8B1E3F] text-white shadow-sm"
      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
  }`;

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#8B1E3F] focus:ring-2 focus:ring-[#8B1E3F]/15 dark:border-slate-700 dark:bg-slate-900 dark:text-white";

const length = (text: string) => [...text].length;

const formatDate = (value: string) =>
  new Date(value).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });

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

export default function SendNotificationPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState<Audience>("all");
  const [url, setUrl] = useState("/");
  const [device, setDevice] = useState<PushState | "loading">("loading");
  const [busy, setBusy] = useState<"" | "device" | "test" | "send">("");
  const [notice, setNotice] = useState<{ tone: "good" | "bad"; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      setStats(await request<Stats>("/push/admin/stats"));
    } catch (error) {
      setNotice({ tone: "bad", text: (error as Error).message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    request<Stats>("/push/admin/stats")
      .then(setStats)
      .catch((error: Error) => setNotice({ tone: "bad", text: error.message }))
      .finally(() => setLoading(false));
    getPushState()
      .then(setDevice)
      .catch(() => setDevice("unsupported"));
  }, []);

  const titleMax = stats?.limits.title ?? 60;
  const bodyMax = stats?.limits.body ?? 160;
  const limit = stats?.daily_limit ?? 3;
  const sentToday = stats?.sent_last_24h ?? 0;
  const reachable = stats ? stats.devices[audience] : 0;
  const testReady = device === "on" && (stats?.admin_devices ?? 0) > 0;
  const valid =
    title.trim().length > 0 && body.trim().length > 0 && length(title) <= titleMax && length(body) <= bodyMax;

  const toggleDevice = async () => {
    const token = getAdminToken();
    if (!token) return;
    setBusy("device");
    setNotice(null);
    try {
      const next = testReady ? await disableAdminTestPush(token) : await enableAdminTestPush(token);
      setDevice(next);
      if (next === "denied") setNotice({ tone: "bad", text: "Notifications are blocked for this site in your browser settings." });
      await load();
    } catch (error) {
      setNotice({ tone: "bad", text: (error as Error).message });
    } finally {
      setBusy("");
    }
  };

  const sendTest = async () => {
    setBusy("test");
    setNotice(null);
    try {
      const result = await request<{ sent: number; total: number }>("/push/admin/test", { title, body, audience, url });
      setNotice({ tone: "good", text: `Test sent to ${result.sent} of your ${result.total} device(s). Check your phone.` });
      await load();
    } catch (error) {
      setNotice({ tone: "bad", text: (error as Error).message });
    } finally {
      setBusy("");
    }
  };

  const send = async () => {
    const ok = window.confirm(
      `Send this notification to ${reachable} phone(s) (${AUDIENCE_LABELS[audience]})?\n\n${title}\n${body}\n\nThis cannot be undone.`,
    );
    if (!ok) return;
    setBusy("send");
    setNotice(null);
    try {
      const result = await request<{ sent: number; total: number }>("/push/admin/send", { title, body, audience, url });
      setNotice({ tone: "good", text: `Sent to ${result.sent} of ${result.total} phone(s).` });
      setTitle("");
      setBody("");
      await load();
    } catch (error) {
      setNotice({ tone: "bad", text: (error as Error).message });
    } finally {
      setBusy("");
    }
  };

  const deviceNote =
    device === "unsupported"
      ? "This browser cannot receive notifications."
      : device === "ios-install"
        ? "On iPhone, open the installed app to receive notifications."
        : device === "denied"
          ? "Notifications are blocked for this site in your browser settings."
          : device === "off"
            ? "Push is switched off on the server."
            : testReady
              ? "New registration alerts and test messages come to this device."
              : "Turn on to get new registration alerts and test messages on this device.";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">Send Notification</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Send a phone notification to matrimony members who turned on alerts.
        </p>
      </div>

      {stats && !stats.enabled && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          Push notifications are switched off on the server (VAPID keys are not set).
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={Smartphone} tone="rose" label="Phones with alerts on" value={stats?.devices.all ?? 0} loading={loading} note="All members" />
        <StatCard icon={UserRound} tone="blue" label="Men" value={stats?.devices.male ?? 0} loading={loading} note="Phones" />
        <StatCard icon={Users} tone="orange" label="Women" value={stats?.devices.female ?? 0} loading={loading} note="Phones" />
        <StatCard
          icon={Send}
          tone="green"
          label="Sent in last 24 hours"
          value={`${sentToday} / ${limit}`}
          loading={loading}
          note={sentToday >= limit ? "Daily limit reached" : `${limit - sentToday} left today`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Panel title="New notification" subtitle="Short and clear works best." icon={BellRing}>
          <div className="space-y-5">
            <label className="block">
              <span className="mb-1.5 flex justify-between text-sm font-medium text-slate-700 dark:text-slate-200">
                Title
                <span className={`tabular-nums text-xs ${length(title) > titleMax ? "text-red-600" : "text-slate-400"}`}>
                  {length(title)}/{titleMax}
                </span>
              </span>
              <input
                className={inputClass}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="e.g. 5 new profiles this week"
              />
            </label>

            <label className="block">
              <span className="mb-1.5 flex justify-between text-sm font-medium text-slate-700 dark:text-slate-200">
                Message
                <span className={`tabular-nums text-xs ${length(body) > bodyMax ? "text-red-600" : "text-slate-400"}`}>
                  {length(body)}/{bodyMax}
                </span>
              </span>
              <textarea
                className={`${inputClass} min-h-24 resize-y`}
                value={body}
                onChange={(event) => setBody(event.target.value)}
                placeholder="e.g. New brides and grooms joined. Tap to see the latest profiles."
              />
            </label>

            <div>
              <p className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-200">Send to</p>
              <div className="flex flex-wrap gap-2">
                {(["all", "male", "female"] as const).map((value) => (
                  <button key={value} type="button" className={chip(audience === value)} onClick={() => setAudience(value)}>
                    {AUDIENCE_LABELS[value]}
                    <span className="tabular-nums opacity-75">({stats?.devices[value] ?? 0})</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-200">Open this page on tap</p>
              <div className="flex flex-wrap gap-2">
                {(stats?.pages ?? Object.keys(PAGE_LABELS)).map((page) => (
                  <button key={page} type="button" className={chip(url === page)} onClick={() => setUrl(page)}>
                    {PAGE_LABELS[page] ?? page}
                  </button>
                ))}
              </div>
            </div>

            {notice && (
              <div
                role="status"
                className={`flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-sm ${
                  notice.tone === "good"
                    ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200"
                    : "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-200"
                }`}
              >
                {notice.tone === "good" && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
                {notice.text}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
              <button
                type="button"
                onClick={sendTest}
                disabled={!valid || !testReady || busy !== ""}
                title={testReady ? "Sends only to your own devices" : "Turn on alerts on this device first"}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {busy === "test" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Smartphone className="h-4 w-4" />}
                Send me a test
              </button>
              <button
                type="button"
                onClick={send}
                disabled={!valid || !stats?.enabled || reachable === 0 || sentToday >= limit || busy !== ""}
                className="inline-flex items-center gap-2 rounded-xl bg-[#8B1E3F] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#741834] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy === "send" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                Send to {reachable} phone{reachable === 1 ? "" : "s"}
              </button>
              <span className="text-xs text-slate-400">Max {limit} notifications in 24 hours.</span>
            </div>
          </div>
        </Panel>

        <div className="space-y-6">
          <Panel title="Preview" subtitle="How it looks on a phone" icon={Smartphone}>
            <div className="rounded-[28px] bg-linear-to-b from-slate-800 to-slate-900 p-4 pt-6">
              <p className="mb-4 text-center text-3xl font-light tabular-nums text-white/90">9:41</p>
              <div className="rounded-2xl bg-white/95 p-3 shadow-lg">
                <div className="mb-1 flex items-center gap-2 text-[11px] text-slate-500">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/icons/icon-192.png" alt="" className="h-4 w-4 rounded" />
                  <span className="font-medium">AVMS Matrimony</span>
                  <span className="ml-auto">now</span>
                </div>
                <p className="wrap-break-word text-sm font-semibold text-slate-900">{title.trim() || "Notification title"}</p>
                <p className="wrap-break-word text-[13px] leading-snug text-slate-600">
                  {body.trim() || "Your message appears here."}
                </p>
              </div>
              <p className="mt-3 text-center text-[11px] text-white/50">
                Tap opens: {PAGE_LABELS[url] ?? url}
              </p>
            </div>
          </Panel>

          <Panel title="Admin alerts on this device" subtitle={deviceNote} icon={testReady ? BellRing : BellOff}>
            <button
              type="button"
              onClick={toggleDevice}
              disabled={busy !== "" || device === "loading" || device === "unsupported" || device === "off" || device === "ios-install"}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {busy === "device" && <Loader2 className="h-4 w-4 animate-spin" />}
              {testReady ? "Turn off alerts on this device" : "Turn on alerts on this device"}
            </button>
          </Panel>
        </div>
      </div>

      <Panel title="Recent notifications" subtitle="Last 15 sent" icon={History}>
        {loading ? (
          <SkeletonRows rows={3} />
        ) : !stats?.history.length ? (
          <EmptyState message="No notifications sent yet." />
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {stats.history.map((item) => (
              <li key={item.id} className="flex flex-wrap items-start gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                    {item.title}
                    {item.is_test && (
                      <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                        Test
                      </span>
                    )}
                  </p>
                  <p className="text-sm text-slate-600 dark:text-slate-300">{item.body}</p>
                  <p className="mt-1 text-xs text-slate-400">
                    {formatDate(item.created_at)} · {AUDIENCE_LABELS[item.audience] ?? item.audience} · opens{" "}
                    {PAGE_LABELS[item.url] ?? item.url}
                    {item.sent_by ? ` · by ${item.sent_by}` : ""}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-xs font-semibold tabular-nums text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {item.sent_count}/{item.device_count}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
