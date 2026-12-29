"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Bell, Check, Eye, Heart, Send } from "lucide-react";

import PushCard from "@/components/app/PushCard";
import { useMemberAccount } from "@/components/app/useMemberAccount";
import {
  acceptMemberRequest,
  fetchMemberRequests,
  requestProfileName,
  requestProfilePhoto,
  type MemberRequest,
} from "@/lib/member-requests";

type Kind = "received" | "accepted-by-me" | "accepted-mine";

interface Item {
  key: string;
  kind: Kind;
  request: MemberRequest;
  time: number;
}

const timeAgo = (time: number, now: number) => {
  if (!time) return "";
  const minutes = Math.max(0, Math.round((now - time) / 60000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
  return new Date(time).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

const getToken = () => {
  try {
    return localStorage.getItem("access_token");
  } catch {
    return null;
  }
};

/** Member notifications: interest requests received and accepted. */
export default function NotificationsPage() {
  const account = useMemberAccount();
  const [received, setReceived] = useState<MemberRequest[]>([]);
  const [sent, setSent] = useState<MemberRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [acceptingId, setAcceptingId] = useState<number | null>(null);
  const [now, setNow] = useState(0);

  const load = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const result = await fetchMemberRequests(token);
      setReceived(result.received);
      setSent(result.sent);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your notifications.");
    } finally {
      setNow(Date.now());
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const items = useMemo<Item[]>(() => {
    const list: Item[] = [];
    for (const request of received) {
      if (request.status === "Rejected") continue;
      list.push({
        key: `r-${request.id}`,
        kind: request.status === "Pending" ? "received" : "accepted-by-me",
        request,
        time: request.created_at ? new Date(request.created_at).getTime() : 0,
      });
    }
    for (const request of sent) {
      if (request.status !== "Accepted") continue;
      list.push({
        key: `s-${request.id}`,
        kind: "accepted-mine",
        request,
        time: request.created_at ? new Date(request.created_at).getTime() : 0,
      });
    }
    // New requests first, then the newest.
    return list.sort((a, b) => Number(b.kind === "received") - Number(a.kind === "received") || b.time - a.time);
  }, [received, sent]);

  const accept = async (requestId: number) => {
    const token = getToken();
    if (!token) return;
    setAcceptingId(requestId);
    setMessage("");
    setError("");
    try {
      await acceptMemberRequest(token, requestId);
      setReceived((current) =>
        current.map((request) => (request.id === requestId ? { ...request, status: "Accepted" } : request)),
      );
      setMessage("Request accepted. You can now see each other's details.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not accept this request.");
    } finally {
      setAcceptingId(null);
    }
  };

  if (!loading && !account.loggedIn) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-6 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#f8e9eb] text-[#800018]">
          <Bell className="h-8 w-8" />
        </span>
        <h1 className="mt-4 text-lg font-bold text-[#6b5558]">Log in to see your notifications</h1>
        <p className="mt-1 text-sm text-gray-600">Interest requests and accepted requests appear here.</p>
        <Link href="/login?next=/notifications" className="mt-5 rounded-lg bg-[#800018] px-6 py-3 text-sm font-bold text-white">
          Log in
        </Link>
      </main>
    );
  }

  const newCount = items.filter((item) => item.kind === "received").length;

  return (
    <main className="min-h-[70vh] bg-[#fbf8f8] pb-8">
      <div className="mx-auto max-w-2xl px-5 pt-4">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm font-semibold text-gray-600">
            {loading ? "Loading…" : newCount ? `${newCount} new request${newCount === 1 ? "" : "s"}` : "You're all caught up"}
          </p>
          <button type="button" onClick={() => void load()} className="text-sm font-semibold text-[#800018]">
            Refresh
          </button>
        </div>

        <PushCard />

        {(error || message) && (
          <p
            role={error ? "alert" : "status"}
            className={`mb-3 rounded-xl px-4 py-3 text-sm ${error ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}
          >
            {error || message}
          </p>
        )}

        {loading ? (
          <div className="space-y-3">
            {[0, 1, 2].map((index) => (
              <div key={index} className="h-[88px] animate-pulse rounded-2xl bg-white" />
            ))}
          </div>
        ) : !items.length ? (
          <div className="flex flex-col items-center rounded-2xl border border-[#ece4e5] bg-white px-6 py-12 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#f8e9eb] text-[#800018]">
              <Bell className="h-7 w-7" />
            </span>
            <p className="mt-3 font-bold text-[#6b5558]">No notifications yet</p>
            <p className="mt-1 text-sm text-gray-600">When someone sends you an interest request, it appears here.</p>
            <Link href="/search" className="mt-4 rounded-lg border border-[#800018] px-5 py-2.5 text-sm font-bold text-[#800018]">
              Browse profiles
            </Link>
          </div>
        ) : (
          <ul className="space-y-3">
            {items.map(({ key, kind, request, time }) => {
              const name = requestProfileName(request.profile);
              const profileId = request.profile?.id;
              const isNew = kind === "received";
              const Icon = kind === "received" ? Heart : kind === "accepted-mine" ? Check : Send;
              return (
                <li
                  key={key}
                  className={`rounded-2xl border bg-white p-4 ${isNew ? "border-[#e7c875] shadow-[0_2px_10px_rgba(167,120,22,0.12)]" : "border-[#ece4e5]"}`}
                >
                  <div className="flex gap-3">
                    <div className="relative shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={requestProfilePhoto(request.profile)}
                        alt=""
                        width={52}
                        height={52}
                        className="h-[52px] w-[52px] rounded-full bg-[#f3eded] object-cover object-top"
                        onError={(event) => {
                          event.currentTarget.onerror = null;
                          event.currentTarget.src = "/images/default-profile.jpg";
                        }}
                      />
                      <span
                        className={`absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white text-white ${
                          kind === "accepted-mine" ? "bg-green-600" : "bg-[#800018]"
                        }`}
                      >
                        <Icon className="h-2.5 w-2.5" strokeWidth={3} />
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px] leading-snug text-gray-700">
                        {kind === "received" && (
                          <>
                            <b className="text-[#6b5558]">{name}</b> sent you an interest request
                          </>
                        )}
                        {kind === "accepted-mine" && (
                          <>
                            <b className="text-[#6b5558]">{name}</b> accepted your interest request
                          </>
                        )}
                        {kind === "accepted-by-me" && (
                          <>
                            You accepted <b className="text-[#6b5558]">{name}</b>&apos;s interest request
                          </>
                        )}
                      </p>
                      <p className="mt-0.5 text-xs text-gray-500">
                        {timeAgo(time, now)}
                        {isNew && <span className="ml-2 rounded-full bg-[#f8e9eb] px-2 py-0.5 font-bold text-[#800018]">New</span>}
                      </p>

                      <div className="mt-3 flex gap-2">
                        {kind === "received" ? (
                          <>
                            <button
                              type="button"
                              disabled={acceptingId === request.id}
                              onClick={() => void accept(request.id)}
                              className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#800018] text-sm font-bold text-white disabled:opacity-60"
                            >
                              <Check className="h-4 w-4" />
                              {acceptingId === request.id ? "Accepting…" : "Accept"}
                            </button>
                            {profileId != null && (
                              <Link
                                href={`/search?highlight=${encodeURIComponent(String(profileId))}`}
                                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-gray-300 text-sm font-bold text-[#6b5558]"
                              >
                                <Eye className="h-4 w-4" /> See card
                              </Link>
                            )}
                          </>
                        ) : (
                          profileId != null && (
                            <Link
                              href={`/profile/${encodeURIComponent(String(profileId))}`}
                              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-[#800018] px-4 text-sm font-bold text-[#800018]"
                            >
                              <Eye className="h-4 w-4" /> View profile
                            </Link>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </main>
  );
}
