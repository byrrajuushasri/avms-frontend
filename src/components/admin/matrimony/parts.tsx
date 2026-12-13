"use client";

import { useState } from "react";
import { Ban, CheckCircle2, Clock, XCircle } from "lucide-react";

import { ADMIN_BACKEND_URL, getInitials } from "@/components/admin/admin-session";
import {
  invitationStatus,
  INVITATION_STATUS_LABEL,
  type InvitationParty,
} from "@/components/admin/matrimony/data";
import { STATUS_COLORS } from "@/components/admin/ui";
import { getStorageImageUrl } from "@/lib/storage-image-url";

export function PartyAvatar({ party, size = "h-9 w-9" }: { party: Pick<InvitationParty, "name" | "photo">; size?: string }) {
  const [failed, setFailed] = useState(false);
  const url = getStorageImageUrl(party.photo, ADMIN_BACKEND_URL);
  if (url && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={url} alt={party.name || "Profile"} onError={() => setFailed(true)} className={`${size} shrink-0 rounded-full object-cover`} />
    );
  }
  return (
    <span className={`${size} flex shrink-0 items-center justify-center rounded-full bg-slate-200 text-[11px] font-bold text-slate-600 dark:bg-slate-700 dark:text-slate-200`}>
      {getInitials(party.name)}
    </span>
  );
}

export function InvitationStatusPill({ status }: { status: string }) {
  const value = invitationStatus(status);
  const meta = {
    accepted: { color: STATUS_COLORS.good, icon: CheckCircle2 },
    pending: { color: STATUS_COLORS.warning, icon: Clock },
    rejected: { color: STATUS_COLORS.critical, icon: XCircle },
    cancelled: { color: STATUS_COLORS.neutral, icon: Ban },
  }[value];
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300">
      <meta.icon className="h-3 w-3" style={{ color: meta.color }} />
      {INVITATION_STATUS_LABEL[value]}
    </span>
  );
}
