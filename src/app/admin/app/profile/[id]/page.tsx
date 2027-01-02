"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, Ellipsis, Loader2, X } from "lucide-react";

import { ADMIN_BACKEND_URL, authHeaders } from "@/components/admin/admin-session";
import {
  ageOf,
  clean,
  formatDate,
  isTestProfile,
  profileName,
  profileState,
  STATE_LABEL,
  type MatrimonyProfile,
} from "@/components/admin/matrimony/data";
import { ADMIN_APP_HOME, ProfilePhoto, STATE_CHIP } from "@/components/admin/app/admin-app";

type TabKey = "about" | "family" | "horoscope" | "contact";
const TABS: { key: TabKey; label: string }[] = [
  { key: "about", label: "About" },
  { key: "family", label: "Family" },
  { key: "horoscope", label: "Horoscope" },
  { key: "contact", label: "Contact" },
];

type Row = { label: string; value: unknown; href?: string };
type StatusChange = "Approved" | "Rejected" | "Inactive";

const text = (value: unknown) => clean(value).replace(/\s+/g, " ");

async function request(path: string, method: string, body?: unknown) {
  const response = await fetch(`${ADMIN_BACKEND_URL}/matrimonial-users/${path}`, {
    method,
    headers: { "Content-Type": "application/json", Accept: "application/json", ...authHeaders() },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(Array.isArray(data?.message) ? data.message.join(", ") : data?.message || `Request failed (${response.status})`);
  }
  return data;
}

/** Admin app: one profile with its details and the approve action. */
export default function AdminAppProfilePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [profile, setProfile] = useState<MatrimonyProfile | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<TabKey>("about");
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirm, setConfirm] = useState<StatusChange | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: "good" | "bad"; text: string } | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const load = useCallback(async () => {
    try {
      const data = await request(String(id), "GET");
      setProfile((data?.data ?? data) as MatrimonyProfile);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load this profile.");
    }
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const state = useMemo(() => (profile ? profileState(profile, now) : "pending"), [profile, now]);

  const changeStatus = async (next: StatusChange) => {
    if (!profile) return;
    setConfirm(null);
    setBusy(true);
    setNotice(null);
    try {
      const data =
        next === "Approved" && state === "pending"
          ? await request(`${profile.id}/approve`, "PUT")
          : await request(`${profile.id}/status`, "PUT", { status: next });
      setProfile({
        ...profile,
        status: data?.data?.status || next,
        approved_at: data?.data?.approved_at ?? profile.approved_at,
        expiry_date: data?.data?.expiry_date ?? (next === "Approved" ? profile.expiry_date : null),
      });
      setNow(Date.now());
      setNotice({ tone: "good", text: data?.message || `Profile is now ${next.toLowerCase()}.` });
    } catch (err) {
      setNotice({ tone: "bad", text: err instanceof Error ? err.message : "Please try again." });
    } finally {
      setBusy(false);
    }
  };

  if (error) {
    return (
      <div className="px-6 pt-20 text-center">
        <p className="text-[17px] font-semibold text-[#1f1416]">Profile not available</p>
        <p className="mt-2 text-[15px] text-[#6b5558]">{error}</p>
        <Link href={ADMIN_APP_HOME} className="mt-6 inline-block font-bold text-[#9C6B30]">
          Back to profiles
        </Link>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex h-[70dvh] items-center justify-center text-[#9C6B30]">
        <Loader2 className="h-8 w-8 animate-spin" aria-label="Loading" />
      </div>
    );
  }

  const age = ageOf(profile.date_of_birth);
  const place = text(profile.location);
  const lookingFor = text(profile.preferred_requirements);

  const sections: Record<TabKey, Row[]> = {
    about: [
      { label: "Education", value: profile.education },
      { label: "Occupation", value: profile.occupation },
      { label: "Income", value: profile.annual_income },
      { label: "Height", value: profile.height },
      { label: "Complexion", value: profile.color },
      { label: "Marital status", value: profile.marital_status },
      { label: "Children", value: profile.number_of_children },
      { label: "Physical status", value: profile.physical_status },
      { label: "Date of birth", value: profile.date_of_birth ? formatDate(profile.date_of_birth) : "" },
      { label: "Gotram", value: profile.gotram },
      { label: "Category", value: profile.profile_category },
      { label: "Looking for", value: lookingFor },
      { label: "More details", value: profile.additional_details },
    ],
    family: [
      { label: "Father", value: profile.father_name },
      { label: "Father's occupation", value: profile.father_occupation },
      { label: "Father's gotram", value: profile.father_gotram },
      { label: "Mother", value: profile.mother_name },
      { label: "Mother's occupation", value: profile.mother_occupation },
      { label: "Mother's gotram", value: profile.mother_gotram },
      { label: "Grandmother's gotram", value: profile.grandmother_gotram },
      { label: "Family status", value: profile.family_status },
      { label: "Brothers", value: profile.brother_details },
      { label: "Sisters", value: profile.sister_details },
      { label: "Property", value: profile.property_details },
      { label: "Family details", value: profile.family_details },
    ],
    horoscope: [
      { label: "Nakshatram", value: profile.nakshatram },
      { label: "Padham", value: profile.padham },
      { label: "Rasi", value: profile.rasi },
    ],
    contact: [
      { label: "Mobile", value: profile.mobile, href: text(profile.mobile) ? `tel:${text(profile.mobile).replace(/[^\d+]/g, "")}` : undefined },
      { label: "Email", value: profile.email, href: text(profile.email) ? `mailto:${text(profile.email)}` : undefined },
      { label: "Location", value: place },
      { label: "Address", value: profile.address },
      { label: "Contact person", value: profile.preference_name },
      { label: "Contact phone", value: profile.preference_phone, href: text(profile.preference_phone) ? `tel:${text(profile.preference_phone).replace(/[^\d+]/g, "")}` : undefined },
      { label: "Area", value: profile.preference_area },
      { label: "Profile ID", value: `#${profile.id}` },
      { label: "Registered", value: formatDate(profile.registered_at || profile.created_at) },
      { label: "Approved", value: profile.approved_at ? formatDate(profile.approved_at) : "" },
      { label: "Valid until", value: profile.expiry_date ? formatDate(profile.expiry_date) : "" },
    ],
  };
  const rows = sections[tab].filter((row) => text(row.value));

  const canApprove = state !== "active";
  const confirmText: Record<StatusChange, { title: string; body: string; action: string }> = {
    Approved: {
      title: `Approve ${profileName(profile)}?`,
      body: "The profile becomes visible to members. They get an approval email, and members with alerts on are told about a new profile.",
      action: "Approve",
    },
    Rejected: { title: `Reject ${profileName(profile)}?`, body: "The profile will not be shown to members.", action: "Reject" },
    Inactive: { title: `Make ${profileName(profile)} inactive?`, body: "The profile is hidden from members until you approve it again.", action: "Make inactive" },
  };

  return (
    <div className="relative">
      {/* PHOTO */}
      <div className="relative h-[58dvh] max-h-[520px] min-h-[340px] w-full overflow-hidden bg-[#f3eded]">
        <ProfilePhoto profile={profile} className="h-full w-full" />
        <div
          className="absolute inset-x-0 top-0 flex items-center justify-between px-5 pt-5"
          style={{ paddingTop: "calc(20px + env(safe-area-inset-top, 0px))" }}
        >
          <button
            type="button"
            onClick={() => (window.history.length > 1 ? router.back() : router.replace(ADMIN_APP_HOME))}
            aria-label="Back"
            className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-[#1f1416] shadow-md active:scale-95"
          >
            <ChevronLeft className="h-7 w-7" />
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="More actions"
            className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-[#1f1416] shadow-md active:scale-95"
          >
            <Ellipsis className="h-7 w-7" />
          </button>
        </div>
      </div>

      {/* DETAILS CARD */}
      <div className="relative -mt-10 rounded-t-[32px] bg-white px-6 pt-8">
        <div className="flex items-start justify-between gap-3">
          <h1 className="min-w-0 text-[21px] font-bold leading-snug tracking-tight text-[#1f1416]">
            {profileName(profile)}
            {age ? `, ${age}` : ""}
          </h1>
          <span
            className={`mt-0.5 shrink-0 rounded-full px-3 py-1 text-[13px] font-semibold ${
              STATE_CHIP[state] ?? "bg-[#e3f4e8] text-[#17663a]"
            }`}
          >
            {STATE_LABEL[state]}
          </span>
        </div>
        <p className="mt-1 text-[15px] text-[#6b5558]">
          {[text(profile.occupation), place.split(",")[0]?.trim()].filter(Boolean).join(", ") || `#${profile.id}`}
          {isTestProfile(profile) ? " · Test profile" : ""}
        </p>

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

        <div className="mt-5 flex rounded-full bg-[#f4f1f1] p-1.5" role="tablist">
          {TABS.map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={tab === item.key}
              onClick={() => setTab(item.key)}
              className={`h-11 flex-1 rounded-full text-[14px] font-medium transition ${
                tab === item.key ? "bg-white font-semibold text-[#9C6B30] shadow-sm" : "text-[#4a3a3d]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <dl className="mt-3">
          {rows.length === 0 ? (
            <p className="py-6 text-center text-[15px] text-[#6b5558]">Not filled in.</p>
          ) : (
            rows.map((row) => (
              <div key={row.label} className="flex items-start justify-between gap-6 border-b border-[#efe9ea] py-3.5">
                <dt className="shrink-0 text-[15px] text-[#6b5558]">{row.label}</dt>
                <dd className="min-w-0 break-words text-right text-[15px] text-[#1f1416]">
                  {row.href ? (
                    <a href={row.href} className="font-medium text-[#9C6B30]">
                      {text(row.value)}
                    </a>
                  ) : (
                    text(row.value)
                  )}
                </dd>
              </div>
            ))
          )}
        </dl>
      </div>

      {/* ACTION BAR (above the bottom tabs) */}
      {canApprove && (
        <div
          className="fixed inset-x-0 z-[8900] border-t border-[#efe9ea] bg-white px-6 py-3"
          style={{ bottom: "calc(71px + env(safe-area-inset-bottom, 0px))" }}
        >
          <button
            type="button"
            disabled={busy}
            onClick={() => setConfirm("Approved")}
            className="flex h-[3.5rem] w-full items-center justify-center gap-2 rounded-full bg-[#C9A063] text-[17px] font-bold text-[#2b1a0e] active:scale-[0.99] disabled:opacity-60"
          >
            {busy && <Loader2 className="h-5 w-5 animate-spin" />}
            {state === "pending" ? "Approve profile" : "Approve again"}
          </button>
        </div>
      )}

      {/* ⋯ MENU */}
      {menuOpen && (
        <Sheet title="Actions" onClose={() => setMenuOpen(false)}>
          <div className="space-y-2">
            {state !== "rejected" && (
              <SheetButton onClick={() => { setMenuOpen(false); setConfirm("Rejected"); }}>Reject profile</SheetButton>
            )}
            {state !== "inactive" && (
              <SheetButton onClick={() => { setMenuOpen(false); setConfirm("Inactive"); }}>Make inactive</SheetButton>
            )}
            <SheetButton href={`/admin/matrimony/edit/${profile.id}`}>Edit profile</SheetButton>
            <SheetButton href={`/admin/matrimony/view/${profile.id}`}>Full admin details</SheetButton>
          </div>
        </Sheet>
      )}

      {/* CONFIRM */}
      {confirm && (
        <Sheet title={confirmText[confirm].title} onClose={() => setConfirm(null)}>
          <p className="text-[16px] leading-6 text-[#4a3a3d]">{confirmText[confirm].body}</p>
          <div className="mt-6 flex gap-3">
            <button
              type="button"
              onClick={() => setConfirm(null)}
              className="h-[3.25rem] flex-1 rounded-full border-2 border-[#d9cdd0] text-[17px] font-bold text-[#3d2c2f]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void changeStatus(confirm)}
              className="h-[3.25rem] flex-1 rounded-full bg-[#C9A063] text-[17px] font-bold text-[#2b1a0e]"
            >
              {confirmText[confirm].action}
            </button>
          </div>
        </Sheet>
      )}
    </div>
  );
}

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div
      className="fixed inset-0 z-[9500] flex items-end bg-black/30"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="w-full rounded-t-[28px] bg-white px-6 pt-6 shadow-2xl"
        style={{ paddingBottom: "calc(24px + env(safe-area-inset-bottom, 0px))" }}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 className="text-[21px] font-bold leading-snug text-[#1f1416]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-2 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full active:bg-[#f4eeee]"
          >
            <X className="h-6 w-6" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function SheetButton({ children, onClick, href }: { children: React.ReactNode; onClick?: () => void; href?: string }) {
  const cls = "flex h-14 w-full items-center rounded-2xl bg-[#f7f3f3] px-5 text-[17px] font-medium text-[#1f1416] active:bg-[#efe8e9]";
  return href ? (
    <Link href={href} className={cls}>
      {children}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {children}
    </button>
  );
}
