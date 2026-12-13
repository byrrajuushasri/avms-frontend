"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Ban,
  BriefcaseBusiness,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  GraduationCap,
  Heart,
  Home,
  IndianRupee,
  Mail,
  MailCheck,
  MapPin,
  Pencil,
  Phone,
  Power,
  Ruler,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
  UserRound,
  Users,
  X,
  XCircle,
  type LucideIcon,
} from "lucide-react";

import AdminDialog, { type AdminDialogOptions } from "@/components/admin/AdminDialog";
import { ADMIN_BACKEND_URL, authHeaders, getInitials } from "@/components/admin/admin-session";
import {
  ageOf,
  clean,
  formatDate,
  formatProfileId,
  genderOf,
  GENDER_LABEL,
  invitationStatus,
  loadInvitations,
  loadProfileViews,
  loadRequestCounts,
  profileName,
  profileState,
  STATE_LABEL,
  toTime,
  type Invitation,
  type MatrimonyProfile,
  type ProfileState,
  type RequestCounts,
} from "@/components/admin/matrimony/data";
import { InvitationStatusPill, PartyAvatar } from "@/components/admin/matrimony/parts";
import { STATUS_COLORS } from "@/components/admin/ui";
import { getStorageImageUrl } from "@/lib/storage-image-url";

/* =========================================================
   HELPERS
========================================================= */

type Profile = MatrimonyProfile;

/** Read in event handlers and after loads, never during render. */
const currentTime = () => Date.now();

/** First non-empty value among the given keys (older records used other names). */
const pick = (profile: Profile, ...keys: string[]) => {
  for (const key of keys) {
    const value = clean(profile[key]);
    if (value) return value;
  }
  return "";
};

const formatDateTime = (value: unknown) => {
  const time = toTime(value);
  if (!time) return "";
  return new Date(time).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const STATE_META: Record<ProfileState, { color: string; icon: LucideIcon; tone: string }> = {
  active: { color: STATUS_COLORS.good, icon: CheckCircle2, tone: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30" },
  pending: { color: STATUS_COLORS.warning, icon: Clock, tone: "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-200 dark:ring-amber-500/30" },
  expired: { color: STATUS_COLORS.serious, icon: CalendarClock, tone: "bg-orange-50 text-orange-700 ring-orange-200 dark:bg-orange-500/10 dark:text-orange-300 dark:ring-orange-500/30" },
  inactive: { color: STATUS_COLORS.neutral, icon: Ban, tone: "bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700" },
  rejected: { color: STATUS_COLORS.critical, icon: XCircle, tone: "bg-red-50 text-red-700 ring-red-200 dark:bg-red-500/10 dark:text-red-300 dark:ring-red-500/30" },
  other: { color: STATUS_COLORS.neutral, icon: Clock, tone: "bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700" },
};

const SECTIONS = [
  { id: "personal", label: "Personal" },
  { id: "horoscope", label: "Horoscope" },
  { id: "career", label: "Education & career" },
  { id: "family", label: "Family" },
  { id: "property", label: "Address & property" },
  { id: "preferences", label: "Preferences" },
];

/* =========================================================
   PAGE
========================================================= */

export default function MatrimonyProfileDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const id = String(params?.id ?? "");

  const [profile, setProfile] = useState<Profile | null>(null);
  const [counts, setCounts] = useState<RequestCounts | null>(null);
  const [views, setViews] = useState<number | null>(null);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [loadedAt, setLoadedAt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState<AdminDialogOptions | null>(null);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [copied, setCopied] = useState("");

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${ADMIN_BACKEND_URL}/matrimonial-users/${id}`, {
        headers: { Accept: "application/json", ...authHeaders() },
        cache: "no-store",
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          Array.isArray(result?.message) ? result.message.join(", ") : result?.message || "Unable to load this profile.",
        );
      }
      setProfile((result?.data ?? result) as Profile);

      const numericId = Number(id);
      const [countResult, viewResult, invitationResult] = await Promise.allSettled([
        loadRequestCounts(),
        loadProfileViews(),
        loadInvitations(),
      ]);
      setCounts(countResult.status === "fulfilled" ? countResult.value.find((row) => row.profile_id === numericId) ?? null : null);
      setViews(
        viewResult.status === "fulfilled" && viewResult.value.tracked
          ? viewResult.value.by_profile.find((row) => row.profile_id === numericId)?.views ?? 0
          : null,
      );
      setInvitations(
        invitationResult.status === "fulfilled"
          ? invitationResult.value.filter((row) => row.sender.id === numericId || row.receiver.id === numericId)
          : [],
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load this profile.");
    } finally {
      setLoadedAt(currentTime());
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const state = useMemo(() => (profile ? profileState(profile, loadedAt) : "pending"), [profile, loadedAt]);

  /* ---------------- actions (same endpoints as the list page) ---------------- */

  const request = async (path: string, method: string, body?: unknown) => {
    const response = await fetch(`${ADMIN_BACKEND_URL}/matrimonial-users/${path}`, {
      method,
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(Array.isArray(data?.message) ? data.message.join(", ") : data?.message || `Request failed (${response.status})`);
    }
    return data;
  };

  const changeStatus = async (next: "Approved" | "Rejected" | "Inactive") => {
    if (!profile) return;
    setBusy(true);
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
      setLoadedAt(currentTime());
      setDialog({ title: "Status updated", message: data?.message || `Profile is now ${next.toLowerCase()}.`, tone: "success" });
    } catch (err) {
      setDialog({ title: "Unable to update status", message: err instanceof Error ? err.message : "Please try again.", tone: "error" });
    } finally {
      setBusy(false);
    }
  };

  const sendReminder = async () => {
    if (!profile) return;
    setBusy(true);
    try {
      const data = await request(`${profile.id}/send-reminder`, "POST");
      if (!data?.email_sent) throw new Error(data?.message || "The reminder email could not be sent.");
      setDialog({ title: "Reminder sent", message: `A reminder was emailed to ${profile.email}.`, tone: "success" });
    } catch (err) {
      setDialog({ title: "Unable to send reminder", message: err instanceof Error ? err.message : "Please try again.", tone: "error" });
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = () => {
    if (!profile) return;
    setDialog({
      title: "Delete matrimonial profile?",
      message: `Delete ${profileName(profile)}'s profile? This action cannot be undone.`,
      tone: "danger",
      confirmLabel: "Delete",
      onConfirm: async () => {
        setDialog(null);
        setBusy(true);
        try {
          await request(String(profile.id), "DELETE");
          router.push("/admin/matrimony");
        } catch (err) {
          setBusy(false);
          setDialog({ title: "Unable to delete profile", message: err instanceof Error ? err.message : "Please try again.", tone: "error" });
        }
      },
    });
  };

  const copy = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
      window.setTimeout(() => setCopied(""), 1500);
    } catch {
      /* clipboard unavailable */
    }
  };

  /* ---------------- states ---------------- */

  if (loading && !profile) return <LoadingSkeleton />;

  if (error || !profile) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <AlertTriangle className="mx-auto h-10 w-10 text-amber-500" />
        <h1 className="mt-3 text-lg font-semibold text-slate-900 dark:text-white">Profile not available</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{error || "This profile could not be found."}</p>
        <Link href="/admin/matrimony" className="mt-5 inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
          <ArrowLeft className="h-4 w-4" /> Back to profiles
        </Link>
      </div>
    );
  }

  /* ---------------- derived values ---------------- */

  const name = profileName(profile);
  const gender = genderOf(profile.gender);
  const age = ageOf(profile.date_of_birth);
  const photoUrl = getStorageImageUrl(profile.photo, ADMIN_BACKEND_URL);
  const stateMeta = STATE_META[state];

  const approvedAt = toTime(profile.approved_at);
  const expiryAt = toTime(profile.expiry_date);
  const daysLeft = expiryAt ? Math.ceil((expiryAt - loadedAt) / 86_400_000) : null;
  const periodProgress =
    approvedAt && expiryAt && expiryAt > approvedAt
      ? Math.min(100, Math.max(0, ((loadedAt - approvedAt) / (expiryAt - approvedAt)) * 100))
      : null;

  const consent = ["1", "true"].includes(String(profile.consent).toLowerCase());
  const volunteerName = pick(profile, "area_volunteer_name", "preference_name", "areaVolunteerName");
  const volunteerContact = pick(profile, "area_volunteer_contact", "preference_phone", "areaVolunteerContact");
  const volunteerArea = pick(profile, "area_volunteer_position", "preference_area", "areaVolunteerPosition");
  const accepted = (counts?.requests_sent_accepted ?? 0) + (counts?.requests_received_accepted ?? 0);

  const primaryAction =
    state === "pending"
      ? { label: "Approve", icon: CheckCircle2, run: () => void changeStatus("Approved"), className: "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/25" }
      : state === "active"
        ? null
        : { label: state === "rejected" ? "Approve" : "Activate", icon: CheckCircle2, run: () => void changeStatus("Approved"), className: "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/25" };

  const outlineButton =
    "inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800";

  return (
    <div className="mx-auto max-w-[1400px] space-y-6">
      {/* ================= TOP BAR ================= */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin/matrimony" className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-[#8B1E3F] dark:text-slate-400 dark:hover:text-rose-300">
          <ArrowLeft className="h-4 w-4" /> All profiles
        </Link>
        <div className="flex flex-wrap gap-2">
          {primaryAction && (
            <button type="button" disabled={busy} onClick={primaryAction.run} className={`inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-white shadow-sm transition disabled:opacity-60 ${primaryAction.className}`}>
              <primaryAction.icon className="h-4 w-4" /> {primaryAction.label}
            </button>
          )}
          {state === "pending" && (
            <button type="button" disabled={busy} onClick={() => void changeStatus("Rejected")} className={`${outlineButton} text-red-600 dark:text-red-400`}>
              <XCircle className="h-4 w-4" /> Reject
            </button>
          )}
          {state === "active" && (
            <button type="button" disabled={busy} onClick={() => void changeStatus("Inactive")} className={outlineButton}>
              <Power className="h-4 w-4" /> Deactivate
            </button>
          )}
          <Link href={`/admin/matrimony/edit/${profile.id}`} className={outlineButton}>
            <Pencil className="h-4 w-4" /> Edit
          </Link>
          {profile.email && (
            <button type="button" disabled={busy} onClick={() => void sendReminder()} className={outlineButton}>
              <Send className="h-4 w-4" /> Send reminder
            </button>
          )}
          <button type="button" disabled={busy} onClick={confirmDelete} aria-label="Delete profile" title="Delete profile" className={`${outlineButton} px-3 text-red-600 dark:text-red-400`}>
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* ================= HERO ================= */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="h-28 bg-[radial-gradient(circle_at_20%_0%,rgba(139,30,63,0.35),transparent_55%),radial-gradient(circle_at_90%_10%,rgba(245,158,11,0.25),transparent_45%)] bg-slate-50 dark:bg-slate-800/40 sm:h-32" />
        <div className="px-5 pb-6 sm:px-8">
          <div className="-mt-16 flex flex-col gap-6 lg:flex-row lg:items-end">
            <button
              type="button"
              onClick={() => photoUrl && setPhotoOpen(true)}
              className="group relative h-40 w-32 shrink-0 overflow-hidden rounded-3xl bg-slate-200 shadow-lg ring-4 ring-white dark:bg-slate-800 dark:ring-slate-900 sm:h-48 sm:w-40"
              aria-label="Open photo"
            >
              {photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photoUrl} alt={name} className="h-full w-full object-cover object-[center_22%] transition duration-500 group-hover:scale-105" />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-3xl font-semibold text-slate-500">{getInitials(name)}</span>
              )}
            </button>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${stateMeta.tone}`}>
                  <stateMeta.icon className="h-3.5 w-3.5" /> {STATE_LABEL[state]}
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 font-mono text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">{formatProfileId(profile.id)}</span>
                {clean(profile.profile_category) && (
                  <span className="rounded-full bg-[#8B1E3F]/10 px-2.5 py-1 text-xs font-semibold text-[#8B1E3F] dark:bg-rose-400/10 dark:text-rose-300">{clean(profile.profile_category)}</span>
                )}
              </div>
              <h1 className="mt-2 truncate text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">{name}</h1>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1"><UserRound className="h-4 w-4" /> {GENDER_LABEL[gender]}</span>
                {age !== null && <span className="inline-flex items-center gap-1"><CalendarDays className="h-4 w-4" /> {age} years</span>}
                {clean(profile.height) && <span className="inline-flex items-center gap-1"><Ruler className="h-4 w-4" /> {clean(profile.height)}</span>}
                {clean(profile.marital_status) && <span className="inline-flex items-center gap-1"><Heart className="h-4 w-4" /> {clean(profile.marital_status)}</span>}
                {clean(profile.location) && <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4" /> {clean(profile.location)}</span>}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:w-[420px]">
              <MiniStat icon={Send} label="Sent" value={counts?.requests_sent ?? 0} />
              <MiniStat icon={Mail} label="Received" value={counts?.requests_received ?? 0} />
              <MiniStat icon={MailCheck} label="Accepted" value={accepted} />
              <MiniStat icon={Eye} label="Views" value={views ?? "—"} />
            </div>
          </div>

          {/* key facts */}
          <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <KeyFact icon={GraduationCap} label="Education" value={clean(profile.education)} />
            <KeyFact icon={BriefcaseBusiness} label="Profession" value={clean(profile.occupation)} />
            <KeyFact icon={IndianRupee} label="Annual income" value={clean(profile.annual_income)} />
            <KeyFact icon={Sparkles} label="Gotram" value={clean(profile.gotram)} />
          </div>
        </div>
      </section>

      {/* ================= SECTION NAV ================= */}
      <nav className="sticky top-[84px] z-20 flex gap-1 overflow-x-auto rounded-2xl border border-slate-200/70 bg-white/90 p-1.5 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
        {SECTIONS.map((section) => (
          <a key={section.id} href={`#${section.id}`} className="whitespace-nowrap rounded-xl px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white">
            {section.label}
          </a>
        ))}
      </nav>

      {/* ================= BODY ================= */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <DetailSection id="personal" icon={User} title="Personal details">
            <Fields>
              <Field label="Full name" value={pick(profile, "full_name", "name")} />
              <Field label="Surname" value={clean(profile.surname)} />
              <Field label="Gender" value={gender === "unknown" ? "" : GENDER_LABEL[gender]} />
              <Field label="Date of birth" value={profile.date_of_birth ? `${formatDate(profile.date_of_birth)}${age !== null ? ` (${age} yrs)` : ""}` : ""} />
              <Field label="Height" value={clean(profile.height)} />
              <Field label="Complexion" value={clean(profile.color)} />
              <Field label="Physical status" value={clean(profile.physical_status)} />
              <Field label="Marital status" value={clean(profile.marital_status)} />
              <Field label="Number of children" value={profile.number_of_children === null || profile.number_of_children === undefined ? "" : String(profile.number_of_children)} />
              <Field label="Profile category" value={clean(profile.profile_category)} />
            </Fields>
            <LongText label="Previous marriage conditions" value={clean(profile.previous_marriage_conditions)} />
          </DetailSection>

          <DetailSection id="horoscope" icon={Sparkles} title="Gotram & horoscope">
            <Fields>
              <Field label="Gotram" value={clean(profile.gotram)} />
              <Field label="Father's gotram" value={clean(profile.father_gotram)} />
              <Field label="Mother's gotram" value={clean(profile.mother_gotram)} />
              <Field label="Grandmother's gotram" value={clean(profile.grandmother_gotram)} />
              <Field label="Nakshatram" value={clean(profile.nakshatram)} />
              <Field label="Padham" value={clean(profile.padham)} />
              <Field label="Rasi" value={clean(profile.rasi)} />
            </Fields>
          </DetailSection>

          <DetailSection id="career" icon={GraduationCap} title="Education & career">
            <Fields>
              <Field label="Education" value={clean(profile.education)} />
              <Field label="Occupation" value={clean(profile.occupation)} />
              <Field label="Annual income" value={clean(profile.annual_income)} />
            </Fields>
          </DetailSection>

          <DetailSection id="family" icon={Users} title="Family">
            <Fields>
              <Field label="Father's name" value={clean(profile.father_name)} />
              <Field label="Father's occupation" value={pick(profile, "father_occupation", "fatherOccupation")} />
              <Field label="Mother's name" value={clean(profile.mother_name)} />
              <Field label="Mother's occupation" value={pick(profile, "mother_occupation", "motherOccupation")} />
              <Field label="Family status" value={clean(profile.family_status)} />
            </Fields>
            <LongText label="Family details" value={clean(profile.family_details)} />
            <div className="grid gap-4 md:grid-cols-2">
              <LongText label="Brothers" value={pick(profile, "brother_details", "brotherDetails")} />
              <LongText label="Sisters" value={pick(profile, "sister_details", "sisterDetails")} />
            </div>
          </DetailSection>

          <DetailSection id="property" icon={Home} title="Address & property">
            <Fields>
              <Field label="Location" value={clean(profile.location)} />
            </Fields>
            <LongText label="Address" value={clean(profile.address)} />
            <LongText label="Property details" value={pick(profile, "property_details", "propertyDetails")} />
          </DetailSection>

          <DetailSection id="preferences" icon={Heart} title="Partner preferences & notes">
            <LongText label="Preferred requirements" value={pick(profile, "preferred_requirements", "preferredRequirements")} />
            <LongText label="Additional details" value={clean(profile.additional_details)} />
          </DetailSection>
        </div>

        {/* ================= SIDEBAR ================= */}
        <aside className="space-y-6">
          <SideCard title="Contact">
            <ContactRow icon={Phone} label="Mobile" value={clean(profile.mobile)} href={profile.mobile ? `tel:${clean(profile.mobile)}` : undefined} onCopy={copy} copied={copied} />
            <ContactRow icon={Mail} label="Email" value={clean(profile.email)} href={profile.email ? `mailto:${clean(profile.email)}` : undefined} onCopy={copy} copied={copied} />
          </SideCard>

          <SideCard title="Approval period">
            {approvedAt || expiryAt ? (
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500 dark:text-slate-400">Approved</span>
                  <span className="font-medium text-slate-900 dark:text-white">{formatDate(profile.approved_at)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500 dark:text-slate-400">Expires</span>
                  <span className="font-medium text-slate-900 dark:text-white">{formatDate(profile.expiry_date)}</span>
                </div>
                {periodProgress !== null && (
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${periodProgress}%`, background: daysLeft !== null && daysLeft <= 0 ? STATUS_COLORS.serious : daysLeft !== null && daysLeft <= 14 ? STATUS_COLORS.warning : STATUS_COLORS.good }}
                    />
                  </div>
                )}
                {daysLeft !== null && (
                  <p className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                    {daysLeft > 0 ? <Clock className="h-3.5 w-3.5" /> : <CalendarClock className="h-3.5 w-3.5" style={{ color: STATUS_COLORS.serious }} />}
                    {daysLeft > 0 ? `${daysLeft} days left` : `Expired ${Math.abs(daysLeft)} days ago`}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">Not approved yet.</p>
            )}
          </SideCard>

          <SideCard
            title="Invitation activity"
            action={
              <Link href={`/admin/matrimony/invitations?profile=${profile.id}`} className="inline-flex items-center gap-1 text-xs font-semibold text-[#8B1E3F] hover:underline dark:text-rose-300">
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          >
            {invitations.length ? (
              <ul className="-mx-1 space-y-1">
                {invitations.slice(0, 5).map((invitation) => {
                  const outgoing = invitation.sender.id === profile.id;
                  const other = outgoing ? invitation.receiver : invitation.sender;
                  return (
                    <li key={invitation.id}>
                      <Link href={other.deleted ? "#" : `/admin/matrimony/view/${other.id}`} className="flex items-center gap-3 rounded-xl p-1.5 transition hover:bg-slate-50 dark:hover:bg-slate-800/60">
                        <PartyAvatar party={other} size="h-9 w-9" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-slate-900 dark:text-white">{other.name || "Deleted profile"}</span>
                          <span className="block text-xs text-slate-500 dark:text-slate-400">
                            {outgoing ? "Sent to" : "Received from"} · {formatDate(invitation.created_at)}
                          </span>
                        </span>
                        <InvitationStatusPill status={invitationStatus(invitation.status)} />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">No invitations yet.</p>
            )}
          </SideCard>

          <SideCard title="Area reference">
            <dl className="space-y-2.5">
              <SideField label="Name" value={volunteerName} />
              <SideField label="Contact" value={volunteerContact} />
              <SideField label="Position / area" value={volunteerArea} />
            </dl>
          </SideCard>

          <SideCard title="Registration">
            <dl className="space-y-2.5">
              <SideField label="Profile ID" value={formatProfileId(profile.id)} />
              <SideField label="Status" value={STATE_LABEL[state]} />
              <SideField label="Registered" value={formatDateTime(profile.registered_at || profile.created_at)} />
              <SideField label="Last updated" value={formatDateTime(profile.updated_at)} />
              {clean(profile.member_id) && <SideField label="Legacy membership ID" value={clean(profile.member_id)} />}
            </dl>
            <div className={`mt-4 flex items-start gap-2 rounded-xl p-3 text-xs ${consent ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"}`}>
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
              {consent ? "Declaration and consent accepted at registration." : "Consent not recorded for this profile."}
            </div>
          </SideCard>
        </aside>
      </div>

      {photoOpen && photoUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm" onClick={() => setPhotoOpen(false)}>
          <button type="button" aria-label="Close photo" className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20">
            <X className="h-5 w-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photoUrl} alt={name} className="max-h-[90vh] max-w-full rounded-2xl object-contain shadow-2xl" onClick={(event) => event.stopPropagation()} />
        </div>
      )}

      {dialog && <AdminDialog {...dialog} busy={dialog.busy || busy} onClose={() => setDialog(null)} />}
    </div>
  );
}

/* =========================================================
   PIECES
========================================================= */

function MiniStat({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: number | string }) {
  return (
    <div className="rounded-2xl bg-slate-50 px-3 py-2.5 text-center dark:bg-slate-800/60">
      <p className="text-lg font-bold tabular-nums text-slate-900 dark:text-white">{value}</p>
      <p className="flex items-center justify-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
        <Icon className="h-3 w-3" /> {label}
      </p>
    </div>
  );
}

function KeyFact({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-slate-200/70 p-3 dark:border-slate-800">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#8B1E3F]/[0.07] text-[#8B1E3F] dark:bg-rose-400/10 dark:text-rose-300">
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{label}</p>
        <p className={`truncate text-sm font-semibold ${value ? "text-slate-900 dark:text-white" : "text-slate-400"}`}>{value || "Not provided"}</p>
      </div>
    </div>
  );
}

function DetailSection({ id, icon: Icon, title, children }: { id: string; icon: LucideIcon; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-36 rounded-3xl border border-slate-200/70 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
      <h2 className="mb-5 flex items-center gap-2.5 text-base font-semibold text-slate-900 dark:text-white">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          <Icon className="h-4 w-4" />
        </span>
        {title}
      </h2>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

function Fields({ children }: { children: React.ReactNode }) {
  return <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">{children}</dl>;
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 border-b border-slate-100 pb-3 dark:border-slate-800">
      <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{label}</dt>
      <dd className={`mt-1 break-words text-sm font-medium ${value ? "text-slate-900 dark:text-slate-100" : "text-slate-400"}`}>{value || "Not provided"}</dd>
    </div>
  );
}

function LongText({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{label}</p>
      <p className={`mt-1.5 whitespace-pre-line rounded-2xl bg-slate-50 p-4 text-sm leading-relaxed dark:bg-slate-800/50 ${value ? "text-slate-700 dark:text-slate-200" : "text-slate-400"}`}>
        {value || "Not provided"}
      </p>
    </div>
  );
}

function SideCard({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-slate-200/70 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function SideField({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 text-sm">
      <dt className="shrink-0 text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className={`truncate text-right font-medium ${value ? "text-slate-900 dark:text-white" : "text-slate-400"}`}>{value || "Not provided"}</dd>
    </div>
  );
}

function ContactRow({
  icon: Icon,
  label,
  value,
  href,
  onCopy,
  copied,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  href?: string;
  onCopy: (label: string, value: string) => void;
  copied: string;
}) {
  return (
    <div className="flex items-center gap-3 border-b border-slate-100 py-2.5 last:border-0 dark:border-slate-800">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] text-slate-400">{label}</p>
        {value && href ? (
          <a href={href} className="block truncate text-sm font-medium text-slate-900 hover:text-[#8B1E3F] dark:text-white dark:hover:text-rose-300">{value}</a>
        ) : (
          <p className="text-sm text-slate-400">Not provided</p>
        )}
      </div>
      {value && (
        <button type="button" onClick={() => onCopy(label, value)} aria-label={`Copy ${label}`} title={`Copy ${label}`} className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200">
          {copied === label ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
        </button>
      )}
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="mx-auto max-w-[1400px] space-y-6">
      <div className="h-10 w-40 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
      <div className="h-80 animate-pulse rounded-3xl bg-slate-100 dark:bg-slate-800" />
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="h-96 animate-pulse rounded-3xl bg-slate-100 dark:bg-slate-800" />
        <div className="h-96 animate-pulse rounded-3xl bg-slate-100 dark:bg-slate-800" />
      </div>
    </div>
  );
}
