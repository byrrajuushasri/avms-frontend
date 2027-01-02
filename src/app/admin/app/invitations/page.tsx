"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowDown, X } from "lucide-react";

import { ADMIN_APP_HOME } from "@/components/admin/app/admin-app";
import {
  formatDate,
  formatProfileId,
  invitationStatus,
  INVITATION_STATUS_LABEL,
  loadInvitations,
  toTime,
  type Invitation,
  type InvitationParty,
  type InvitationStatus,
} from "@/components/admin/matrimony/data";
import { PartyAvatar } from "@/components/admin/matrimony/parts";

const STATUS_STYLE: Record<InvitationStatus, string> = {
  pending: "bg-amber-50 text-amber-800",
  accepted: "bg-green-50 text-green-800",
  rejected: "bg-red-50 text-[#800018]",
  cancelled: "bg-[#f4f1f1] text-[#6b5558]",
};

/**
 * Admin app: Invitations as simple cards, newest first. No filters; a link
 * from a profile's ⋮ menu (?profile=ID) shows only that profile's invitations.
 */
export default function AdminAppInvitationsPage() {
  return (
    <Suspense fallback={null}>
      <InvitationsList />
    </Suspense>
  );
}

function InvitationsList() {
  const profileParam = useSearchParams().get("profile");
  const profileId = Number(profileParam) || 0;

  const [invitations, setInvitations] = useState<Invitation[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    loadInvitations()
      .then(setInvitations)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not load invitations."));
  }, []);

  const rows = useMemo(
    () =>
      (invitations ?? [])
        .filter((item) => !profileId || item.sender.id === profileId || item.receiver.id === profileId)
        .sort((a, b) => toTime(b.created_at) - toTime(a.created_at)),
    [invitations, profileId],
  );

  const pending = rows.filter((item) => invitationStatus(item.status) === "pending").length;
  const accepted = rows.filter((item) => invitationStatus(item.status) === "accepted").length;
  const profileName = profileId
    ? [...rows.map((item) => item.sender), ...rows.map((item) => item.receiver)].find((p) => p.id === profileId)?.name
    : null;

  return (
    <div className="px-5 pt-3">
      {profileId ? (
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 truncate text-[14px] text-[#6b5558]">
            Invitations of <span className="font-semibold text-[#1f1416]">{profileName || formatProfileId(profileId)}</span>
          </p>
          <Link
            href={`${ADMIN_APP_HOME}/invitations`}
            className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full bg-[#f4f1f1] px-3 text-[13px] font-medium text-[#4a3a3d]"
          >
            <X className="h-4 w-4" /> Show all
          </Link>
        </div>
      ) : (
        <p className="text-[14px] text-[#6b5558]">
          {invitations ? `${rows.length} total · ${pending} waiting · ${accepted} accepted` : "Loading invitations…"}
        </p>
      )}

      {error ? (
        <p role="alert" className="mt-6 rounded-2xl bg-red-50 p-4 text-[15px] text-[#800018]">
          {error}
        </p>
      ) : !invitations ? (
        <ul className="mt-3 space-y-3" aria-label="Loading">
          {Array.from({ length: 4 }, (_, index) => (
            <li key={index} className="h-[148px] animate-pulse rounded-[24px] bg-[#f6f2f2]" />
          ))}
        </ul>
      ) : rows.length === 0 ? (
        <p className="mt-12 text-center text-[16px] text-[#6b5558]">No invitations yet.</p>
      ) : (
        <ul className="mt-3 space-y-3 pb-4">
          {rows.map((item) => {
            const status = invitationStatus(item.status);
            return (
              <li key={item.id} className="rounded-[24px] border border-[#efe6e7] bg-white p-4 shadow-[0_1px_3px_rgba(43,20,22,0.05)]">
                <div className="flex items-center justify-between gap-3">
                  <span className={`rounded-full px-3 py-1 text-[13px] font-semibold ${STATUS_STYLE[status]}`}>
                    {INVITATION_STATUS_LABEL[status]}
                  </span>
                  <span className="text-[13px] text-[#6b5558]">{formatDate(item.created_at)}</span>
                </div>
                <Person party={item.sender} label="Sent by" />
                <div className="ml-[22px] flex h-5 items-center text-[#c9b3b6]" aria-hidden>
                  <ArrowDown className="h-4 w-4" />
                </div>
                <Person party={item.receiver} label="To" />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Person({ party, label }: { party: InvitationParty; label: string }) {
  const body = (
    <>
      <PartyAvatar party={party} size="h-11 w-11" />
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] text-[#7d6d70]">{label}</span>
        <span className="block truncate text-[16px] font-medium text-[#1f1416]">
          {party.name || "Deleted profile"}
        </span>
      </span>
      <span className="shrink-0 text-[13px] text-[#6b5558]">{formatProfileId(party.id)}</span>
    </>
  );
  if (party.deleted) return <div className="mt-3 flex items-center gap-3">{body}</div>;
  return (
    <Link href={`${ADMIN_APP_HOME}/profile/${party.id}`} className="mt-3 flex items-center gap-3 active:opacity-70">
      {body}
    </Link>
  );
}
