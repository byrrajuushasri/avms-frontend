"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FilterX,
  Info,
  RefreshCw,
  Search,
  X,
} from "lucide-react";

import {
  ageOf,
  clean,
  formatDate,
  formatNumber,
  formatProfileId,
  genderOf,
  GENDER_LABEL,
  invitationStatus,
  INVITATION_STATUS_LABEL,
  loadInvitations,
  lower,
  toTime,
  type Gender,
  type Invitation,
  type InvitationParty,
  type InvitationStatus,
} from "@/components/admin/matrimony/data";
import { InvitationStatusPill, PartyAvatar } from "@/components/admin/matrimony/parts";
import { EmptyState, SkeletonRows } from "@/components/admin/ui";

type GenderFilter = "all" | Gender;
type StatusFilter = "all" | InvitationStatus;

const PAGE_SIZE = 15;

const selectClass =
  "rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#8B1E3F] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200";

/** Applies ?status=, ?sender=, ?receiver= and ?profile= from links. */
function UrlFilters({
  onApply,
}: {
  onApply: (filters: { status?: StatusFilter; sender?: GenderFilter; receiver?: GenderFilter; profile?: string }) => void;
}) {
  const params = useSearchParams();
  const status = params.get("status");
  const sender = params.get("sender");
  const receiver = params.get("receiver");
  const profile = params.get("profile");

  useEffect(() => {
    const asGender = (value: string | null): GenderFilter | undefined =>
      value === "male" || value === "female" ? value : undefined;
    const statusValue = lower(status);
    onApply({
      status: ["pending", "accepted", "rejected", "cancelled"].includes(statusValue)
        ? (statusValue as StatusFilter)
        : undefined,
      sender: asGender(sender),
      receiver: asGender(receiver),
      profile: profile ?? undefined,
    });
  }, [status, sender, receiver, profile, onApply]);

  return null;
}

export default function InvitationTrackerPage() {
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [profileFilter, setProfileFilter] = useState("");
  const [senderGender, setSenderGender] = useState<GenderFilter>("all");
  const [receiverGender, setReceiverGender] = useState<GenderFilter>("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Invitation | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setInvitations(await loadInvitations());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load invitations.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const applyUrlFilters = useCallback(
    (filters: { status?: StatusFilter; sender?: GenderFilter; receiver?: GenderFilter; profile?: string }) => {
      setStatus(filters.status ?? "all");
      setSenderGender(filters.sender ?? "all");
      setReceiverGender(filters.receiver ?? "all");
      setProfileFilter(filters.profile ?? "");
      setPage(1);
    },
    [],
  );

  const filtered = useMemo(() => {
    const term = lower(search).replace(/^#/, "");
    const fromTime = from ? new Date(`${from}T00:00:00`).getTime() : 0;
    const toTimeLimit = to ? new Date(`${to}T00:00:00`).getTime() + 86_400_000 : 0;
    const profileId = Number(clean(profileFilter).replace(/^#/, ""));

    return invitations.filter((invitation) => {
      if (status !== "all" && invitationStatus(invitation.status) !== status) return false;
      if (senderGender !== "all" && genderOf(invitation.sender.gender) !== senderGender) return false;
      if (receiverGender !== "all" && genderOf(invitation.receiver.gender) !== receiverGender) return false;
      if (profileId && invitation.sender.id !== profileId && invitation.receiver.id !== profileId) return false;
      const created = toTime(invitation.created_at);
      if (fromTime && created < fromTime) return false;
      if (toTimeLimit && created >= toTimeLimit) return false;
      if (!term) return true;
      return [
        String(invitation.id),
        String(invitation.sender.id),
        String(invitation.receiver.id),
        invitation.sender.name,
        invitation.receiver.name,
      ].some((value) => lower(value).includes(term));
    });
  }, [invitations, search, profileFilter, senderGender, receiverGender, status, from, to]);

  const counts = useMemo(() => {
    const result: Record<InvitationStatus, number> = { pending: 0, accepted: 0, rejected: 0, cancelled: 0 };
    filtered.forEach((invitation) => {
      result[invitationStatus(invitation.status)] += 1;
    });
    return result;
  }, [filtered]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const rows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const hasFilters =
    !!search || !!profileFilter || senderGender !== "all" || receiverGender !== "all" || status !== "all" || !!from || !!to;

  const resetFilters = () => {
    setSearch("");
    setProfileFilter("");
    setSenderGender("all");
    setReceiverGender("all");
    setStatus("all");
    setFrom("");
    setTo("");
    setPage(1);
  };

  const exportCsv = () => {
    const header = [
      "Invitation ID", "Sender Profile ID", "Sender Name", "Sender Gender",
      "Receiver Profile ID", "Receiver Name", "Receiver Gender", "Invitation Date", "Status", "Last Updated",
    ];
    const escape = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const lines = filtered.map((invitation) =>
      [
        invitation.id,
        invitation.sender.id,
        invitation.sender.name,
        GENDER_LABEL[genderOf(invitation.sender.gender)],
        invitation.receiver.id,
        invitation.receiver.name,
        GENDER_LABEL[genderOf(invitation.receiver.gender)],
        invitation.created_at,
        INVITATION_STATUS_LABEL[invitationStatus(invitation.status)],
        invitation.updated_at,
      ].map(escape).join(","),
    );
    const blob = new Blob([[header.map(escape).join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `matrimony-invitations-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const update = <T,>(setter: (value: T) => void) => (value: T) => {
    setter(value);
    setPage(1);
  };

  return (
    <div className="mx-auto max-w-[1500px] space-y-5">
      <Suspense fallback={null}>
        <UrlFilters onApply={applyUrlFilters} />
      </Suspense>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">Invitation tracker</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Every interest request between Matrimony profiles, in both directions.
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh
          </button>
          <button type="button" onClick={exportCsv} disabled={!filtered.length} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
            <Download className="h-4 w-4" /> Export CSV
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="space-y-3 rounded-3xl border border-slate-200/70 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr_1fr_1fr_1fr]">
          <label className="relative block">
            <span className="sr-only">Search</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => update(setSearch)(event.target.value)}
              placeholder="Search by name, profile ID or invitation ID"
              className={`${selectClass} w-full pl-9`}
            />
          </label>
          <select aria-label="Sender gender" value={senderGender} onChange={(e) => update(setSenderGender)(e.target.value as GenderFilter)} className={selectClass}>
            <option value="all">Any sender</option>
            <option value="male">Male sender</option>
            <option value="female">Female sender</option>
          </select>
          <select aria-label="Receiver gender" value={receiverGender} onChange={(e) => update(setReceiverGender)(e.target.value as GenderFilter)} className={selectClass}>
            <option value="all">Any receiver</option>
            <option value="male">Male receiver</option>
            <option value="female">Female receiver</option>
          </select>
          <select aria-label="Status" value={status} onChange={(e) => update(setStatus)(e.target.value as StatusFilter)} className={selectClass}>
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="accepted">Accepted</option>
            <option value="rejected">Rejected</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <input type="date" aria-label="Sent from" value={from} max={to || undefined} onChange={(e) => update(setFrom)(e.target.value)} className={selectClass} />
          <input type="date" aria-label="Sent to" value={to} min={from || undefined} onChange={(e) => update(setTo)(e.target.value)} className={selectClass} />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-slate-900 dark:text-white">{formatNumber(filtered.length)}</span> invitations
          </span>
          {(Object.keys(counts) as InvitationStatus[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => update(setStatus)(status === key ? "all" : key)}
              className={`rounded-full border px-2.5 py-1 transition ${
                status === key
                  ? "border-[#8B1E3F] bg-[#8B1E3F]/5 text-[#8B1E3F] dark:border-rose-400 dark:text-rose-300"
                  : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
            >
              {INVITATION_STATUS_LABEL[key]} · {counts[key]}
            </button>
          ))}
          {profileFilter && (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              Profile {formatProfileId(profileFilter.replace(/^#/, ""))}
              <button type="button" aria-label="Clear profile filter" onClick={() => update(setProfileFilter)("")}>
                <X className="h-3 w-3" />
              </button>
            </span>
          )}
          {hasFilters && (
            <button type="button" onClick={resetFilters} className="ml-auto inline-flex items-center gap-1 font-medium text-[#8B1E3F] hover:underline dark:text-rose-300">
              <FilterX className="h-3.5 w-3.5" /> Clear filters
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      {/* Table */}
      <div className="overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {loading ? (
          <div className="p-5"><SkeletonRows rows={8} /></div>
        ) : !rows.length ? (
          <div className="p-5"><EmptyState message={hasFilters ? "No invitations match these filters." : "No invitations yet."} /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-sm">
              <thead className="bg-slate-50 text-left text-[11px] uppercase tracking-wide text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">Invitation</th>
                  <th className="px-4 py-3 font-semibold">Sender</th>
                  <th className="px-2 py-3" />
                  <th className="px-4 py-3 font-semibold">Receiver</th>
                  <th className="px-4 py-3 font-semibold">Sent on</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {rows.map((invitation) => (
                  <tr key={invitation.id} className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono text-xs text-slate-500 dark:text-slate-400">INV-{invitation.id}</td>
                    <td className="px-4 py-3"><PartyCell party={invitation.sender} /></td>
                    <td className="px-2 py-3"><ArrowRight className="h-4 w-4 text-slate-300" /></td>
                    <td className="px-4 py-3"><PartyCell party={invitation.receiver} /></td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{formatDate(invitation.created_at)}</td>
                    <td className="px-4 py-3"><InvitationStatusPill status={invitation.status} /></td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <ProfileLink party={invitation.sender} label="Sender" />
                        <ProfileLink party={invitation.receiver} label="Receiver" />
                        <button
                          type="button"
                          onClick={() => setSelected(invitation)}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          <Info className="h-3.5 w-3.5" /> Details
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && filtered.length > PAGE_SIZE && (
          <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-sm dark:border-slate-800">
            <span className="text-slate-500 dark:text-slate-400">
              {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filtered.length)} of {formatNumber(filtered.length)}
            </span>
            <div className="flex items-center gap-1">
              <button type="button" aria-label="Previous page" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)} className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-2 tabular-nums text-slate-600 dark:text-slate-300">{currentPage} / {totalPages}</span>
              <button type="button" aria-label="Next page" disabled={currentPage === totalPages} onClick={() => setPage(currentPage + 1)} className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800">
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {selected && <InvitationDetails invitation={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

function genderText(party: InvitationParty) {
  return GENDER_LABEL[genderOf(party.gender)];
}

function PartyCell({ party }: { party: InvitationParty }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <PartyAvatar party={party} size="h-9 w-9" />
      <div className="min-w-0">
        <p className="truncate font-medium text-slate-900 dark:text-white">{party.name || "Deleted profile"}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {formatProfileId(party.id)} · {genderText(party)}
        </p>
      </div>
    </div>
  );
}

function ProfileLink({ party, label }: { party: InvitationParty; label: string }) {
  if (party.deleted) {
    return <span className="px-2 py-1.5 text-xs text-slate-400">{label} deleted</span>;
  }
  return (
    <Link
      href={`/admin/matrimony/view/${party.id}`}
      className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
    >
      <Eye className="h-3.5 w-3.5" /> {label}
    </Link>
  );
}

function InvitationDetails({ invitation, onClose }: { invitation: Invitation; onClose: () => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const status = invitationStatus(invitation.status);
  const responded = status !== "pending" && invitation.updated_at !== invitation.created_at;

  const party = (title: string, value: InvitationParty) => {
    const age = ageOf(value.date_of_birth);
    return (
      <div className="flex-1 rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
        <p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-slate-400">{title}</p>
        <div className="flex items-center gap-3">
          <PartyAvatar party={value} size="h-12 w-12" />
          <div className="min-w-0">
            <p className="truncate font-semibold text-slate-900 dark:text-white">{value.name || "Deleted profile"}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{formatProfileId(value.id)}</p>
          </div>
        </div>
        <dl className="mt-3 space-y-1 text-xs">
          <Row label="Gender" value={genderText(value)} />
          <Row label="Age" value={age !== null ? `${age} years` : "—"} />
          <Row label="Location" value={value.location || "—"} />
          <Row label="Profile status" value={value.status || (value.deleted ? "Deleted" : "Pending")} />
        </dl>
        {!value.deleted && (
          <Link href={`/admin/matrimony/view/${value.id}`} className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#8B1E3F] hover:underline dark:text-rose-300">
            Open full profile <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Invitation INV-${invitation.id}`}
        className="w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl dark:bg-slate-900"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-5 flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-xs text-slate-400">INV-{invitation.id}</p>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Invitation details</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
          {party("Sender", invitation.sender)}
          <ArrowRight className="mx-auto h-5 w-5 shrink-0 rotate-90 text-slate-300 sm:rotate-0" />
          {party("Receiver", invitation.receiver)}
        </div>
        <dl className="mt-5 grid gap-3 rounded-2xl bg-slate-50 p-4 text-sm dark:bg-slate-800/60 sm:grid-cols-3">
          <div>
            <dt className="text-xs text-slate-500 dark:text-slate-400">Status</dt>
            <dd className="mt-1"><InvitationStatusPill status={invitation.status} /></dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500 dark:text-slate-400">Sent on</dt>
            <dd className="mt-1 font-medium text-slate-900 dark:text-white">{formatDate(invitation.created_at)}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500 dark:text-slate-400">{responded ? `${INVITATION_STATUS_LABEL[status]} on` : "Last updated"}</dt>
            <dd className="mt-1 font-medium text-slate-900 dark:text-white">{formatDate(invitation.updated_at)}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className="truncate text-right font-medium text-slate-800 dark:text-slate-200">{value}</dd>
    </div>
  );
}
