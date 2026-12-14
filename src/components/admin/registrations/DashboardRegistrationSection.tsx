"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertTriangle, ArrowRight } from "lucide-react";

import { SectionHeading } from "@/components/admin/ui";
import { fetchRegistrationSummary, type RegistrationSummary } from "@/lib/matrimony-registrations";
import RegistrationSummaryCards from "./RegistrationSummaryCards";

/** Bottom section of the admin dashboard: registration validity at a glance. */
export default function DashboardRegistrationSection({ reloadKey = 0 }: { reloadKey?: number }) {
  const [summary, setSummary] = useState<RegistrationSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetchRegistrationSummary()
      .then((data) => {
        if (cancelled) return;
        setSummary(data);
        setError("");
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load registration validity.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <SectionHeading
          title="Registration validity & extensions"
          subtitle="Free for 99 days · extendable by 180 days with a three-digit volunteer contribution"
        />
        <Link href="/admin/matrimony/registrations" className="inline-flex items-center gap-1 text-xs font-semibold text-[#8B1E3F] hover:underline dark:text-rose-300">
          Manage registrations <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
      {error && (
        <p className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0" /> {error}
        </p>
      )}
      <RegistrationSummaryCards summary={summary} loading={loading} />
    </section>
  );
}
