"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  CalendarClock,
  CheckCircle2,
  Clock,
  Eye,
  Heart,
  HeartHandshake,
  Inbox,
  Mail,
  MailCheck,
  MailX,
  RefreshCw,
  Send,
  TrendingUp,
  UserRound,
  Users,
  XCircle,
} from "lucide-react";

import {
  ageOf,
  countByBucket,
  defaultGranularity,
  formatDate,
  formatNumber,
  formatProfileId,
  genderOf,
  GRANULARITIES,
  inRange,
  invitationStatus,
  INVITATION_STATUS_LABEL,
  lastMonths,
  loadInvitations,
  loadProfiles,
  loadProfileViews,
  makeBuckets,
  percentChange,
  previousRange,
  isTestProfile,
  profileState,
  registeredTime,
  resolveRange,
  toTime,
  type Granularity,
  type Invitation,
  type InvitationParty,
  type MatrimonyProfile,
  type ProfileState,
  type ProfileViews,
  type RangePreset,
} from "@/components/admin/matrimony/data";
import {
  DateRangeFilter,
  EmptyState,
  GroupedBars,
  LineChart,
  Panel,
  SectionHeading,
  Segmented,
  SkeletonRows,
  SplitBar,
  StatCard,
  STATUS_COLORS,
  StatusList,
  useChartColors,
} from "@/components/admin/ui";
import { InvitationStatusPill, PartyAvatar } from "@/components/admin/matrimony/parts";
import DashboardRegistrationSection from "@/components/admin/registrations/DashboardRegistrationSection";
import TrafficSourcesSection from "@/components/admin/traffic/TrafficSourcesSection";

const PERIOD_LABEL: Record<RangePreset, string> = {
  today: "today",
  "7d": "in 7 days",
  "30d": "in 30 days",
  "90d": "in 90 days",
  year: "this year",
  all: "all time",
  custom: "in range",
};

const STATE_META: Record<Exclude<ProfileState, "other">, { label: string; color: string; icon: typeof CheckCircle2 }> = {
  active: { label: "Active", color: STATUS_COLORS.good, icon: CheckCircle2 },
  pending: { label: "Pending", color: STATUS_COLORS.warning, icon: Clock },
  expired: { label: "Expired", color: STATUS_COLORS.serious, icon: CalendarClock },
  inactive: { label: "Inactive", color: STATUS_COLORS.neutral, icon: Ban },
  rejected: { label: "Rejected", color: STATUS_COLORS.critical, icon: XCircle },
};
const STATES = Object.keys(STATE_META) as Exclude<ProfileState, "other">[];

/* =========================================================
   DATA
========================================================= */

function useMatrimonyData() {
  const [profiles, setProfiles] = useState<MatrimonyProfile[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [views, setViews] = useState<ProfileViews | null>(null);
  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState<string[]>([]);
  // Time of the last load; status rules such as "expired" are evaluated against it.
  const [loadedAt, setLoadedAt] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    const [profileResult, invitationResult, viewResult] = await Promise.allSettled([
      loadProfiles(),
      loadInvitations(),
      loadProfileViews(),
    ]);
    const nextErrors: string[] = [];
    // Test (sandbox) profiles are left out of every dashboard number.
    const testIds = new Set(
      profileResult.status === "fulfilled" ? profileResult.value.filter(isTestProfile).map((profile) => profile.id) : [],
    );
    if (profileResult.status === "fulfilled") setProfiles(profileResult.value.filter((profile) => !isTestProfile(profile)));
    else nextErrors.push(`Profiles: ${profileResult.reason?.message ?? profileResult.reason}`);
    if (invitationResult.status === "fulfilled")
      setInvitations(
        invitationResult.value.filter((item) => !testIds.has(item.sender.id) && !testIds.has(item.receiver.id)),
      );
    else nextErrors.push(`Invitations: ${invitationResult.reason?.message ?? invitationResult.reason}`);
    setViews(viewResult.status === "fulfilled" ? viewResult.value : null);
    setErrors(nextErrors);
    setLoadedAt(Date.now());
    setLoading(false);
  }, []);

  useEffect(() => {
    // State updates happen after the awaited requests.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  return { profiles, invitations, views, loading, errors, loadedAt, reload: load };
}

/* =========================================================
   PAGE
========================================================= */

export default function MatrimonyDashboardPage() {
  const colors = useChartColors();
  const { profiles, invitations, views, loading, errors, loadedAt, reload } = useMatrimonyData();

  const [preset, setPreset] = useState<RangePreset>("30d");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [granularity, setGranularity] = useState<Granularity | null>(null);

  const earliest = useMemo(() => {
    const times = profiles.map(registeredTime).filter(Boolean);
    return times.length ? Math.min(...times) : 0;
  }, [profiles]);

  const range = useMemo(() => resolveRange(preset, from, to, earliest), [preset, from, to, earliest]);
  const previous = useMemo(() => previousRange(range), [range]);
  const activeGranularity = granularity ?? defaultGranularity(range);
  const periodLabel = PERIOD_LABEL[preset];

  /* ---------------- profile stats ---------------- */

  const stats = useMemo(() => {
    const states = profiles.map((profile) => profileState(profile, loadedAt));
    const genders = profiles.map((profile) => genderOf(profile.gender));
    const times = profiles.map(registeredTime);

    const count = (predicate: (index: number) => boolean) =>
      profiles.reduce((sum, _profile, index) => sum + (predicate(index) ? 1 : 0), 0);
    const change = (predicate: (index: number) => boolean) => {
      const current = count((i) => predicate(i) && inRange(times[i], range));
      const before = count((i) => predicate(i) && inRange(times[i], previous));
      return { current, percent: preset === "all" ? null : percentChange(current, before), periodLabel };
    };

    const byState = (gender: "male" | "female") =>
      STATES.map((state) => count((i) => genders[i] === gender && states[i] === state));

    return {
      total: profiles.length,
      male: count((i) => genders[i] === "male"),
      female: count((i) => genders[i] === "female"),
      unknownGender: count((i) => genders[i] === "unknown"),
      active: count((i) => states[i] === "active"),
      pending: count((i) => states[i] === "pending"),
      approved: count((i) => states[i] === "active" || states[i] === "expired"),
      rejected: count((i) => states[i] === "rejected"),
      expired: count((i) => states[i] === "expired"),
      inactive: count((i) => states[i] === "inactive"),
      totalChange: change(() => true),
      maleChange: change((i) => genders[i] === "male"),
      femaleChange: change((i) => genders[i] === "female"),
      maleByState: byState("male"),
      femaleByState: byState("female"),
      registeredInRange: count((i) => inRange(times[i], range)),
      times,
      genders,
    };
  }, [profiles, range, previous, preset, periodLabel, loadedAt]);

  /* ---------------- invitation stats ---------------- */

  const inviteStats = useMemo(() => {
    const statuses = invitations.map((invitation) => invitationStatus(invitation.status));
    const times = invitations.map((invitation) => toTime(invitation.created_at));
    const count = (predicate: (index: number) => boolean) =>
      invitations.reduce((sum, _invitation, index) => sum + (predicate(index) ? 1 : 0), 0);
    const change = (predicate: (index: number) => boolean) => {
      const current = count((i) => predicate(i) && inRange(times[i], range));
      const before = count((i) => predicate(i) && inRange(times[i], previous));
      return { current, percent: preset === "all" ? null : percentChange(current, before), periodLabel };
    };

    const accepted = count((i) => statuses[i] === "accepted");
    const rejected = count((i) => statuses[i] === "rejected");

    const direction = (senderGender: "male" | "female") => {
      const indexes = invitations
        .map((invitation, index) => ({ invitation, index }))
        .filter(({ invitation }) => {
          const sender = genderOf(invitation.sender.gender);
          const receiver = genderOf(invitation.receiver.gender);
          return sender === senderGender && receiver !== senderGender && receiver !== "unknown";
        })
        .map(({ index }) => index);
      const acceptedCount = indexes.filter((i) => statuses[i] === "accepted").length;
      return { total: indexes.length, accepted: acceptedCount };
    };

    const topBy = (side: "sender" | "receiver") => {
      const map = new Map<number, { party: InvitationParty; total: number; accepted: number }>();
      invitations.forEach((invitation, index) => {
        const party = invitation[side];
        const entry = map.get(party.id) ?? { party, total: 0, accepted: 0 };
        entry.total += 1;
        if (statuses[index] === "accepted") entry.accepted += 1;
        map.set(party.id, entry);
      });
      return { list: [...map.values()].sort((a, b) => b.total - a.total).slice(0, 5), distinct: map.size };
    };

    return {
      total: invitations.length,
      pending: count((i) => statuses[i] === "pending"),
      accepted,
      rejected,
      cancelled: count((i) => statuses[i] === "cancelled"),
      acceptanceRate: accepted + rejected ? Math.round((accepted / (accepted + rejected)) * 100) : null,
      responseRate: invitations.length ? Math.round(((accepted + rejected) / invitations.length) * 100) : null,
      totalChange: change(() => true),
      acceptedChange: change((i) => statuses[i] === "accepted"),
      rejectedChange: change((i) => statuses[i] === "rejected"),
      pendingChange: change((i) => statuses[i] === "pending"),
      maleToFemale: direction("male"),
      femaleToMale: direction("female"),
      senders: topBy("sender"),
      receivers: topBy("receiver"),
      times,
      statuses,
    };
  }, [invitations, range, previous, preset, periodLabel]);

  /* ---------------- views ---------------- */

  const viewChange = useMemo(() => {
    if (!views?.tracked) return undefined;
    const sum = (r: { start: number; end: number }) =>
      views.by_day.reduce((total, day) => total + (inRange(toTime(`${day.date}T00:00:00`), r) ? day.views : 0), 0);
    const current = sum(range);
    return { current, percent: preset === "all" ? null : percentChange(current, sum(previous)), periodLabel };
  }, [views, range, previous, preset, periodLabel]);

  /* ---------------- time series ---------------- */

  const buckets = useMemo(() => makeBuckets(range, activeGranularity), [range, activeGranularity]);

  const registrationSeries = useMemo(() => {
    const maleTimes = stats.times.filter((_t, i) => stats.genders[i] === "male");
    const femaleTimes = stats.times.filter((_t, i) => stats.genders[i] === "female");
    return {
      male: countByBucket(buckets, maleTimes),
      female: countByBucket(buckets, femaleTimes),
      all: countByBucket(buckets, stats.times),
    };
  }, [buckets, stats.times, stats.genders]);

  const invitationSeries = useMemo(() => ({
    sent: countByBucket(buckets, inviteStats.times),
    accepted: countByBucket(
      buckets,
      inviteStats.times.filter((_t, i) => inviteStats.statuses[i] === "accepted"),
    ),
  }), [buckets, inviteStats.times, inviteStats.statuses]);

  const months = useMemo(() => lastMonths(12), []);
  const monthlyGender = useMemo(() => ({
    male: countByBucket(months, stats.times.filter((_t, i) => stats.genders[i] === "male")),
    female: countByBucket(months, stats.times.filter((_t, i) => stats.genders[i] === "female")),
  }), [months, stats.times, stats.genders]);

  const invitationsHref = "/admin/matrimony/invitations";

  return (
    <div className="mx-auto max-w-[1500px] space-y-6">
      {/* ================= TOOLBAR ================= */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/70 bg-white px-4 py-3 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:flex-row lg:items-center lg:justify-between">
        <DateRangeFilter preset={preset} onPreset={(value) => { setPreset(value); setGranularity(null); }} from={from} to={to} onFrom={setFrom} onTo={setTo} />
        <button
          type="button"
          onClick={() => void reload()}
          disabled={loading}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 lg:self-auto"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {errors.length > 0 && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">Some data could not be loaded</p>
            <p className="mt-0.5 opacity-80">{errors.join(" · ")}</p>
          </div>
        </div>
      )}

      {/* ================= A. STATISTICS ================= */}
      <SectionHeading title="Profiles" subtitle="All Matrimony registrations. Change compares the selected period with the one before it." />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard loading={loading} icon={Users} tone="rose" label="Total profiles" value={stats.total} change={stats.totalChange} href="/admin/matrimony" />
        <StatCard loading={loading} icon={UserRound} tone="blue" label="Male profiles" value={stats.male} change={stats.maleChange} href="/admin/matrimony?gender=male" />
        <StatCard loading={loading} icon={UserRound} tone="orange" label="Female profiles" value={stats.female} change={stats.femaleChange} href="/admin/matrimony?gender=female" />
        <StatCard loading={loading} icon={CheckCircle2} tone="green" label="Active profiles" value={stats.active} note={share(stats.active, stats.total, "of all profiles")} href="/admin/matrimony?status=active" />
        <StatCard loading={loading} icon={Clock} tone="amber" label="Pending profiles" value={stats.pending} note={stats.pending ? "Awaiting your review" : "All caught up"} href="/admin/matrimony?status=pending" />
        <StatCard loading={loading} icon={HeartHandshake} tone="green" label="Approved profiles" value={stats.approved} note={share(stats.approved, stats.total, "approval rate")} href="/admin/matrimony?status=approved" />
        <StatCard loading={loading} icon={XCircle} tone="red" label="Rejected profiles" value={stats.rejected} note={share(stats.rejected, stats.total, "of all profiles")} href="/admin/matrimony?status=rejected" />
        <StatCard loading={loading} icon={CalendarClock} tone="slate" label="Expired profiles" value={stats.expired} note="Approval period has ended" href="/admin/matrimony?status=expired" />
      </div>

      <SectionHeading title="Invitations & engagement" subtitle="Each invitation is counted once: it is sent by one profile and received by another." />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <StatCard loading={loading} icon={Send} tone="teal" label="Invitations sent" value={inviteStats.total} change={inviteStats.totalChange} href={invitationsHref} />
        <StatCard loading={loading} icon={Inbox} tone="violet" label="Invitations received" value={inviteStats.total} note={`by ${formatNumber(inviteStats.receivers.distinct)} profiles from ${formatNumber(inviteStats.senders.distinct)} senders`} href={invitationsHref} />
        <StatCard loading={loading} icon={MailCheck} tone="green" label="Accepted" value={inviteStats.accepted} change={inviteStats.acceptedChange} href={`${invitationsHref}?status=accepted`} />
        <StatCard loading={loading} icon={MailX} tone="red" label="Rejected" value={inviteStats.rejected} change={inviteStats.rejectedChange} href={`${invitationsHref}?status=rejected`} />
        <StatCard loading={loading} icon={Mail} tone="amber" label="Pending" value={inviteStats.pending} change={inviteStats.pendingChange} href={`${invitationsHref}?status=pending`} />
        <StatCard
          loading={loading}
          icon={Eye}
          tone="blue"
          label="Profile views"
          value={views?.tracked ? views.total : "—"}
          change={viewChange}
          note={views?.tracked ? undefined : "Tracking starts after the database update"}
          href={views?.tracked ? "/admin/matrimony?sort=views" : undefined}
        />
      </div>

      {/* ================= B. MALE VS FEMALE ================= */}
      <SectionHeading title="Male vs female" subtitle="Gender split across all Matrimony profiles" />
      <div className="grid gap-6 xl:grid-cols-5">
        <Panel className="xl:col-span-2" title="Gender split" subtitle="Share of all profiles, and each status by gender" icon={Users}>
          {loading ? (
            <SkeletonRows rows={5} />
          ) : (
            <div className="space-y-6">
              <SplitBar
                parts={[
                  { label: "Male", value: stats.male, color: colors.male },
                  { label: "Female", value: stats.female, color: colors.female },
                  ...(stats.unknownGender ? [{ label: "Not set", value: stats.unknownGender, color: colors.neutral }] : []),
                ]}
              />
              <GroupedBars
                height={200}
                firstColumn="Status"
                labels={STATES.map((state) => STATE_META[state].label)}
                series={[
                  { key: "male", label: "Male", color: colors.male, values: stats.maleByState },
                  { key: "female", label: "Female", color: colors.female, values: stats.femaleByState },
                ]}
              />
            </div>
          )}
        </Panel>
        <Panel className="xl:col-span-3" title="Monthly registrations by gender" subtitle="New profiles in each of the last 12 months" icon={TrendingUp}>
          {loading ? (
            <div className="h-64 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />
          ) : (
            <GroupedBars
              height={280}
              firstColumn="Month"
              labels={months.map((month) => month.label)}
              fullLabels={months.map((month) => month.fullLabel)}
              series={[
                { key: "male", label: "Male", color: colors.male, values: monthlyGender.male },
                { key: "female", label: "Female", color: colors.female, values: monthlyGender.female },
              ]}
            />
          )}
        </Panel>
      </div>

      {/* ================= C. REGISTRATIONS ================= */}
      <SectionHeading title="Registration analytics" subtitle={`${formatNumber(stats.registeredInRange)} new profiles ${periodLabel}`} />
      <div className="grid gap-6 xl:grid-cols-3">
        <Panel
          className="xl:col-span-2"
          title="Registration trend"
          subtitle="Male and female registrations in the selected period"
          icon={TrendingUp}
          action={<Segmented size="xs" value={activeGranularity} options={GRANULARITIES} onChange={setGranularity} />}
        >
          {loading ? (
            <div className="h-64 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />
          ) : (
            <LineChart
              height={260}
              labels={buckets.map((bucket) => bucket.label)}
              fullLabels={buckets.map((bucket) => bucket.fullLabel)}
              series={[
                { key: "male", label: "Male", color: colors.male, values: registrationSeries.male },
                { key: "female", label: "Female", color: colors.female, values: registrationSeries.female },
              ]}
              footer={(index) => (
                <p className="mt-1.5 flex justify-between border-t border-slate-100 pt-1.5 text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  Total <span className="font-semibold tabular-nums text-slate-900 dark:text-white">{registrationSeries.all[index]}</span>
                </p>
              )}
            />
          )}
        </Panel>
        <Panel title="Active vs inactive" subtitle="Current state of every profile" icon={CheckCircle2}>
          {loading ? (
            <SkeletonRows rows={5} />
          ) : (
            <StatusList
              items={STATES.map((state) => ({
                label: STATE_META[state].label,
                value: stats[state],
                color: STATE_META[state].color,
                icon: STATE_META[state].icon,
                href: `/admin/matrimony?status=${state}`,
              }))}
            />
          )}
        </Panel>
      </div>

      {/* ================= D. INVITATIONS ================= */}
      <SectionHeading title="Invitation analytics" subtitle="Interest requests between Matrimony profiles" />
      <div className="grid gap-6 xl:grid-cols-3">
        <Panel
          className="xl:col-span-2"
          title="Invitation trend"
          subtitle="Invitations sent in each period, and how many of those were accepted"
          icon={TrendingUp}
          action={<Segmented size="xs" value={activeGranularity} options={GRANULARITIES} onChange={setGranularity} />}
        >
          {loading ? (
            <div className="h-64 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />
          ) : (
            <LineChart
              height={260}
              labels={buckets.map((bucket) => bucket.label)}
              fullLabels={buckets.map((bucket) => bucket.fullLabel)}
              series={[
                { key: "sent", label: "Sent", color: colors.sent, values: invitationSeries.sent },
                { key: "accepted", label: "Accepted", color: colors.accepted, values: invitationSeries.accepted },
              ]}
            />
          )}
        </Panel>
        <Panel title="Invitation status" subtitle="Accepted vs rejected vs pending" icon={Mail}>
          {loading ? (
            <SkeletonRows rows={5} />
          ) : (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-3">
                <Metric label="Acceptance rate" value={inviteStats.acceptanceRate === null ? "—" : `${inviteStats.acceptanceRate}%`} hint="of answered invitations" />
                <Metric label="Response rate" value={inviteStats.responseRate === null ? "—" : `${inviteStats.responseRate}%`} hint="answered so far" />
              </div>
              <StatusList
                items={[
                  { label: INVITATION_STATUS_LABEL.accepted, value: inviteStats.accepted, color: STATUS_COLORS.good, icon: CheckCircle2, href: `${invitationsHref}?status=accepted` },
                  { label: INVITATION_STATUS_LABEL.pending, value: inviteStats.pending, color: STATUS_COLORS.warning, icon: Clock, href: `${invitationsHref}?status=pending` },
                  { label: INVITATION_STATUS_LABEL.rejected, value: inviteStats.rejected, color: STATUS_COLORS.critical, icon: XCircle, href: `${invitationsHref}?status=rejected` },
                  { label: INVITATION_STATUS_LABEL.cancelled, value: inviteStats.cancelled, color: STATUS_COLORS.neutral, icon: Ban, href: `${invitationsHref}?status=cancelled` },
                ]}
              />
            </div>
          )}
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Panel title="Who invites whom" subtitle="Direction of invitations by sender gender" icon={Heart}>
          {loading ? (
            <SkeletonRows rows={3} />
          ) : (
            <DirectionBars
              items={[
                { label: "Male → Female", ...inviteStats.maleToFemale, color: colors.male, href: `${invitationsHref}?sender=male` },
                { label: "Female → Male", ...inviteStats.femaleToMale, color: colors.female, href: `${invitationsHref}?sender=female` },
              ]}
            />
          )}
        </Panel>
        <Panel title="Most active senders" subtitle="Profiles that sent the most invitations" icon={Send}>
          <TopProfiles loading={loading} entries={inviteStats.senders.list} verb="sent" />
        </Panel>
        <Panel title="Most invited profiles" subtitle="Profiles that received the most invitations" icon={Inbox}>
          <TopProfiles loading={loading} entries={inviteStats.receivers.list} verb="received" />
        </Panel>
      </div>

      <Panel
        title="Latest invitations"
        subtitle="Who sent an invitation to whom"
        icon={Mail}
        action={
          <Link href={invitationsHref} className="inline-flex items-center gap-1 text-xs font-semibold text-[#8B1E3F] hover:underline dark:text-rose-300">
            Open invitation tracker <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      >
        <LatestInvitations loading={loading} invitations={invitations.slice(0, 6)} />
      </Panel>

      {/* ================= REGISTRATION VALIDITY ================= */}
      <DashboardRegistrationSection reloadKey={loadedAt} />

      {/* ================= TRAFFIC SOURCES ================= */}
      <TrafficSourcesSection reloadKey={loadedAt} />
    </div>
  );
}

const share = (value: number, total: number, suffix: string) =>
  total ? `${Math.round((value / total) * 100)}% ${suffix}` : "No profiles yet";

/* =========================================================
   SMALL PIECES
========================================================= */

function Metric({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/60">
      <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-0.5 text-xl font-bold tabular-nums text-slate-900 dark:text-white">{value}</p>
      <p className="text-[11px] text-slate-400">{hint}</p>
    </div>
  );
}

function DirectionBars({
  items,
}: {
  items: { label: string; total: number; accepted: number; color: string; href: string }[];
}) {
  const max = Math.max(1, ...items.map((item) => item.total));
  if (!items.some((item) => item.total)) return <EmptyState message="No invitations yet." />;
  return (
    <ul className="space-y-5">
      {items.map((item) => (
        <li key={item.label}>
          <Link href={item.href} className="block rounded-xl p-1 transition hover:bg-slate-50 dark:hover:bg-slate-800/60">
            <div className="mb-1.5 flex items-center justify-between text-sm">
              <span className="font-medium text-slate-700 dark:text-slate-200">{item.label}</span>
              <span className="font-semibold tabular-nums text-slate-900 dark:text-white">{formatNumber(item.total)}</span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800">
              <div className="h-2.5 rounded-full" style={{ width: `${(item.total / max) * 100}%`, background: item.color }} />
            </div>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              {formatNumber(item.accepted)} accepted
              {item.total ? ` · ${Math.round((item.accepted / item.total) * 100)}% acceptance` : ""}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function TopProfiles({
  loading,
  entries,
  verb,
}: {
  loading: boolean;
  entries: { party: InvitationParty; total: number; accepted: number }[];
  verb: string;
}) {
  if (loading) return <SkeletonRows rows={5} />;
  if (!entries.length) return <EmptyState message="No invitations yet." />;
  return (
    <ol className="space-y-1">
      {entries.map(({ party, total, accepted }, index) => {
        const age = ageOf(party.date_of_birth);
        const genderLabel = genderOf(party.gender) === "unknown" ? "" : genderOf(party.gender) === "male" ? "Male" : "Female";
        return (
          <li key={party.id}>
            <Link href={party.deleted ? "#" : `/admin/matrimony/view/${party.id}`} className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-slate-50 dark:hover:bg-slate-800/60">
              <span className="w-4 text-xs font-semibold tabular-nums text-slate-400">{index + 1}</span>
              <PartyAvatar party={party} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-slate-900 dark:text-white">{party.name || "Deleted profile"}</span>
                <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
                  {[formatProfileId(party.id), genderLabel, age !== null ? `${age} yrs` : ""].filter(Boolean).join(" · ")}
                </span>
              </span>
              <span className="text-right">
                <span className="block text-sm font-semibold tabular-nums text-slate-900 dark:text-white">{total}</span>
                <span className="block text-[11px] text-slate-400">{verb} · {accepted} ✓</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

function LatestInvitations({ loading, invitations }: { loading: boolean; invitations: Invitation[] }) {
  if (loading) return <SkeletonRows rows={4} />;
  if (!invitations.length) return <EmptyState message="No invitations yet." />;
  const party = (value: InvitationParty) => (
    <Link href={value.deleted ? "#" : `/admin/matrimony/view/${value.id}`} className="flex min-w-0 items-center gap-2.5 hover:underline">
      <PartyAvatar party={value} size="h-8 w-8" />
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium text-slate-900 dark:text-white">{value.name || "Deleted profile"}</span>
        <span className="block text-xs text-slate-500 dark:text-slate-400">
          {formatProfileId(value.id)} · {genderOf(value.gender) === "unknown" ? "—" : genderOf(value.gender) === "male" ? "Male" : "Female"}
        </span>
      </span>
    </Link>
  );
  return (
    <ul className="divide-y divide-slate-100 dark:divide-slate-800">
      {invitations.map((invitation) => (
        <li key={invitation.id} className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 py-3 md:grid-cols-[1fr_auto_1fr_auto_auto]">
          {party(invitation.sender)}
          <ArrowRight className="h-4 w-4 text-slate-300" />
          {party(invitation.receiver)}
          <span className="hidden md:block"><InvitationStatusPill status={invitation.status} /></span>
          <span className="hidden w-24 text-right text-xs text-slate-400 md:block">{formatDate(invitation.created_at)}</span>
        </li>
      ))}
    </ul>
  );
}
