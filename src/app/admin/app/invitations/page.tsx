"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Briefcase, GraduationCap, Heart, MapPin, Sparkles, X } from "lucide-react";

import { ADMIN_BACKEND_URL, getInitials } from "@/components/admin/admin-session";
import { ADMIN_APP_HOME } from "@/components/admin/app/admin-app";
import {
  ageOf,
  clean,
  formatDate,
  genderOf,
  invitationStatus,
  INVITATION_STATUS_LABEL,
  loadInvitations,
  loadProfiles,
  toTime,
  type Invitation,
  type InvitationParty,
  type InvitationStatus,
  type MatrimonyProfile,
} from "@/components/admin/matrimony/data";
import { getStorageImageUrl } from "@/lib/storage-image-url";

const STATUS_STYLE: Record<InvitationStatus, string> = {
  pending: "bg-amber-50 text-amber-800 ring-amber-200",
  accepted: "bg-green-50 text-green-800 ring-green-200",
  rejected: "bg-red-50 text-[#800018] ring-red-200",
  cancelled: "bg-[#f4f1f1] text-[#6b5558] ring-[#e6dcdd]",
};

const STATUS_WORD: Record<InvitationStatus, string> = {
  pending: "Waiting for reply",
  accepted: "Accepted",
  rejected: "Declined",
  cancelled: "Cancelled",
};

/**
 * Admin app: Invitations as detail cards, newest first. No filters; a link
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
  const profileId = Number(useSearchParams().get("profile")) || 0;

  const [invitations, setInvitations] = useState<Invitation[] | null>(null);
  const [profiles, setProfiles] = useState<Map<number, MatrimonyProfile>>(new Map());
  const [error, setError] = useState("");

  useEffect(() => {
    loadInvitations()
      .then(setInvitations)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not load invitations."));
    // Extra details (studies, work, gotram); the cards still show without them.
    loadProfiles()
      .then((list) => setProfiles(new Map(list.map((profile) => [profile.id, profile]))))
      .catch(() => undefined);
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
    ? rows.flatMap((item) => [item.sender, item.receiver]).find((p) => p.id === profileId)?.name ||
      (profiles.get(profileId)?.name as string | undefined)
    : null;

  return (
    <div className="px-5 pt-3">
      {profileId ? (
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 truncate text-[14px] text-[#6b5558]">
            Invitations of <span className="font-semibold text-[#1f1416]">{profileName || "this member"}</span>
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
        <ul className="mt-3 space-y-4" aria-label="Loading">
          {Array.from({ length: 3 }, (_, index) => (
            <li key={index} className="h-[300px] animate-pulse rounded-[26px] bg-[#f6f2f2]" />
          ))}
        </ul>
      ) : rows.length === 0 ? (
        <p className="mt-12 text-center text-[16px] text-[#6b5558]">No invitations yet.</p>
      ) : (
        <ul className="mt-3 space-y-4 pb-4">
          {rows.map((item) => {
            const status = invitationStatus(item.status);
            const replied = status !== "pending" && toTime(item.updated_at) > toTime(item.created_at);
            return (
              <li
                key={item.id}
                className="overflow-hidden rounded-[26px] border border-[#efe6e7] bg-white shadow-[0_2px_10px_rgba(43,20,22,0.06)]"
              >
                <div className="flex items-center justify-between gap-3 bg-[#fbf7f7] px-4 py-3">
                  <span className={`rounded-full px-3 py-1 text-[13px] font-semibold ring-1 ${STATUS_STYLE[status]}`}>
                    {STATUS_WORD[status] || INVITATION_STATUS_LABEL[status]}
                  </span>
                  <span className="text-right text-[12px] leading-tight text-[#6b5558]">
                    Sent {formatDate(item.created_at)}
                    {replied && (
                      <span className="block">
                        {INVITATION_STATUS_LABEL[status]} {formatDate(item.updated_at)}
                      </span>
                    )}
                  </span>
                </div>

                <div className="px-4 pb-4">
                  <Person party={item.sender} profile={profiles.get(item.sender.id)} role="Sent interest" />
                  <div className="relative my-1 flex items-center justify-center" aria-hidden>
                    <span className="absolute inset-x-0 top-1/2 border-t border-dashed border-[#eadfe0]" />
                    <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-[#C9A063] text-[#2b1a0e]">
                      <Heart className="h-4 w-4" fill="currentColor" />
                    </span>
                  </div>
                  <Person party={item.receiver} profile={profiles.get(item.receiver.id)} role="Received" />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

const dob = (value: unknown) => {
  const text = clean(value).slice(0, 10);
  const time = toTime(text);
  if (!time) return "";
  const date = new Date(time).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  const age = ageOf(text);
  return age !== null ? `${date} (${age} yrs)` : date;
};

function Photo({ party }: { party: InvitationParty }) {
  const [failed, setFailed] = useState(false);
  const url = getStorageImageUrl(party.photo, ADMIN_BACKEND_URL);
  if (url && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={url}
        alt={party.name || "Profile"}
        onError={() => setFailed(true)}
        className="h-[76px] w-[76px] shrink-0 rounded-[20px] object-cover"
      />
    );
  }
  return (
    <span className="flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-[20px] bg-[#f6eddf] text-[20px] font-bold text-[#9C6B30]">
      {getInitials(party.name)}
    </span>
  );
}

function Person({ party, profile, role }: { party: InvitationParty; profile?: MatrimonyProfile; role: string }) {
  const gender = genderOf(party.gender || profile?.gender);
  const side = gender === "female" ? "Bride" : gender === "male" ? "Groom" : "";
  const city = clean(party.location || profile?.location);
  const studied = clean(profile?.education);
  const work = clean(profile?.occupation);
  const gotram = clean(profile?.father_gotram || profile?.gotram);
  const birth = dob(party.date_of_birth || profile?.date_of_birth);

  const facts: { icon: typeof MapPin; text: string }[] = [
    { icon: MapPin, text: city },
    { icon: GraduationCap, text: studied },
    { icon: Briefcase, text: work },
    { icon: Sparkles, text: gotram ? `${gotram} gotram` : "" },
  ].filter((fact) => fact.text);

  const body = (
    <>
      <Photo party={party} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 text-[12px] font-medium text-[#7d6d70]">
          {side && (
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                side === "Bride" ? "bg-pink-50 text-pink-700" : "bg-sky-50 text-sky-700"
              }`}
            >
              {side}
            </span>
          )}
          {role}
        </span>
        <span className="mt-1 block truncate text-[17px] font-semibold text-[#1f1416]">
          {party.name || "Deleted profile"}
        </span>
        {birth && <span className="block text-[13px] text-[#4a3a3d]">{birth}</span>}
        {facts.length > 0 && (
          <span className="mt-1.5 block space-y-1">
            {facts.map(({ icon: Icon, text }) => (
              <span key={text} className="flex items-center gap-1.5 text-[13px] text-[#5a4a4d]">
                <Icon className="h-3.5 w-3.5 shrink-0 text-[#a88a8f]" />
                <span className="truncate">{text}</span>
              </span>
            ))}
          </span>
        )}
      </span>
    </>
  );

  if (party.deleted) return <div className="flex gap-3 pt-4 opacity-70">{body}</div>;
  return (
    <Link href={`${ADMIN_APP_HOME}/profile/${party.id}`} className="flex gap-3 pt-4 active:opacity-70">
      {body}
    </Link>
  );
}
