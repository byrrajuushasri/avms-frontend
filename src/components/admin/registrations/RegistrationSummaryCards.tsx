"use client";

import {
  AlarmClock,
  BadgeCheck,
  CalendarClock,
  CalendarX2,
  Hourglass,
  Repeat,
  ShieldCheck,
  TimerReset,
} from "lucide-react";

import { StatCard } from "@/components/admin/ui";
import type { RegistrationSummary } from "@/lib/matrimony-registrations";

const BASE = "/admin/matrimony/registrations";

/** The eight registration-validity cards (dashboard + registrations page). */
export default function RegistrationSummaryCards({
  summary,
  loading,
}: {
  summary: RegistrationSummary | null;
  loading: boolean;
}) {
  const s = summary;
  const v = (n: number | undefined) => n ?? 0;
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
      <StatCard loading={loading} icon={ShieldCheck} tone="green" label="Active free registrations" value={v(s?.activeFree)} note="Within the 99-day free period" href={`${BASE}?filter=active`} />
      <StatCard loading={loading} icon={CalendarClock} tone="amber" label="Expiring within 30 days" value={v(s?.expiringWithin30)} note="Includes the 15- and 7-day groups" href={`${BASE}?filter=expiring`} />
      <StatCard loading={loading} icon={AlarmClock} tone="orange" label="Expiring within 15 days" value={v(s?.expiringWithin15)} href={`${BASE}?filter=expiring`} />
      <StatCard loading={loading} icon={Hourglass} tone="red" label="Expiring within 7 days" value={v(s?.expiringWithin7)} href={`${BASE}?filter=expiring`} />
      <StatCard loading={loading} icon={CalendarX2} tone="slate" label="Expired registrations" value={v(s?.expired)} note="Records and photos are kept" href={`${BASE}?filter=expired`} />
      <StatCard loading={loading} icon={TimerReset} tone="violet" label="Extension requests pending" value={v(s?.pendingRequests)} note={s?.pendingRequests ? "Awaiting your review" : "All caught up"} href={`${BASE}?tab=requests`} />
      <StatCard loading={loading} icon={BadgeCheck} tone="teal" label="Extensions approved" value={v(s?.approvedExtensions)} note="All 180-day extensions so far" href={`${BASE}?tab=history`} />
      <StatCard loading={loading} icon={Repeat} tone="rose" label="Total extended users" value={v(s?.extendedUsers)} note="Members with at least one extension" href={`${BASE}?filter=extended`} />
    </div>
  );
}
