"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CalendarCheck2, History, Mail, PlayCircle, TimerReset, Users } from "lucide-react";

import AdminDialog, { type AdminDialogOptions } from "@/components/admin/AdminDialog";
import { Segmented } from "@/components/admin/ui";
import RegistrationPolicy from "@/components/matrimony/RegistrationPolicy";
import {
  fetchRegistrationSummary,
  runDailyCheck,
  type RegistrationFilter,
  type RegistrationSummary,
} from "@/lib/matrimony-registrations";
import ExtensionDialog, { type ExtensionTarget } from "./ExtensionDialog";
import HistoryTab from "./HistoryTab";
import RegistrationSummaryCards from "./RegistrationSummaryCards";
import RegistrationsTab, { FILTERS } from "./RegistrationsTab";
import RemindersTab from "./RemindersTab";
import RequestsTab from "./RequestsTab";

type Tab = "registrations" | "requests" | "history" | "reminders";

const TABS: { value: Tab; label: string; icon: typeof Users }[] = [
  { value: "registrations", label: "Registrations", icon: Users },
  { value: "requests", label: "Extension requests", icon: TimerReset },
  { value: "history", label: "Extension history", icon: History },
  { value: "reminders", label: "Email reminders", icon: Mail },
];

const isTab = (value: string | null): value is Tab => TABS.some((t) => t.value === value);
const isFilter = (value: string | null): value is RegistrationFilter => FILTERS.some((f) => f.value === value);

export default function RegistrationsManager() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const tabParam = params.get("tab");
  const filterParam = params.get("filter");
  const tab: Tab = isTab(tabParam) ? tabParam : "registrations";
  const filter: RegistrationFilter = isFilter(filterParam) ? filterParam : "all";

  const [summary, setSummary] = useState<RegistrationSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [target, setTarget] = useState<ExtensionTarget | null>(null);
  const [dialog, setDialog] = useState<AdminDialogOptions | null>(null);
  const [running, setRunning] = useState(false);

  const setUrl = (next: { tab?: Tab; filter?: RegistrationFilter }) => {
    const search = new URLSearchParams(params.toString());
    const nextTab = next.tab ?? tab;
    const nextFilter = next.filter ?? (next.tab && next.tab !== "registrations" ? "all" : filter);
    if (nextTab === "registrations") search.delete("tab");
    else search.set("tab", nextTab);
    if (nextFilter === "all" || nextTab !== "registrations") search.delete("filter");
    else search.set("filter", nextFilter);
    const query = search.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const loadSummary = useCallback(async () => {
    setSummaryLoading(true);
    try {
      setSummary(await fetchRegistrationSummary());
    } catch {
      setSummary(null);
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch
    void loadSummary();
  }, [loadSummary, reloadKey]);

  const refreshAll = () => setReloadKey((key) => key + 1);

  const notice = (message: string, ok: boolean) =>
    setDialog({ title: ok ? "Done" : "Something went wrong", message, tone: ok ? "success" : "error" });

  const runCheck = () =>
    setDialog({
      title: "Run the daily expiry check now?",
      message:
        "This marks registrations past their expiry date as Expired and sends any reminder emails that are due today (30, 15, 7, 3, 1 day and expiry). Members who already received a reminder will not get it twice.",
      tone: "info",
      confirmLabel: "Run check",
      onConfirm: () => {
        setRunning(true);
        setDialog(null);
        runDailyCheck()
          .then((r) => {
            notice(
              `Checked ${r.checked} registrations. Marked expired: ${r.expiredMarked}. Reminders sent: ${r.sent}, failed: ${r.failed}, already sent: ${r.skippedDuplicates}.`,
              r.failed === 0,
            );
            refreshAll();
          })
          .catch((err: unknown) => notice(err instanceof Error ? err.message : "The check failed.", false))
          .finally(() => setRunning(false));
      },
    });

  return (
    <div className="mx-auto max-w-[1500px] space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
            <CalendarCheck2 className="h-5 w-5 text-[#8B1E3F] dark:text-rose-300" /> Registrations &amp; extensions
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            99-day free registrations, 180-day extensions and expiry reminders.
          </p>
        </div>
        <button
          type="button"
          onClick={runCheck}
          disabled={running}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <PlayCircle className={`h-4 w-4 ${running ? "animate-pulse" : ""}`} /> {running ? "Running…" : "Run daily check now"}
        </button>
      </div>

      <RegistrationPolicy compact />

      <RegistrationSummaryCards summary={summary} loading={summaryLoading} />

      <div className="overflow-x-auto">
        <Segmented value={tab} options={TABS} onChange={(value) => setUrl({ tab: value })} />
      </div>

      {tab === "registrations" && (
        <RegistrationsTab filter={filter} onFilter={(value) => setUrl({ filter: value })} reloadKey={reloadKey} onExtend={setTarget} />
      )}
      {tab === "requests" && <RequestsTab reloadKey={reloadKey} onReview={setTarget} />}
      {tab === "history" && <HistoryTab reloadKey={reloadKey} />}
      {tab === "reminders" && <RemindersTab reloadKey={reloadKey} onNotice={notice} />}

      {target && (
        <ExtensionDialog
          target={target}
          onClose={() => setTarget(null)}
          onDone={(message) => {
            setTarget(null);
            notice(message, true);
            refreshAll();
          }}
        />
      )}

      {dialog && <AdminDialog {...dialog} onClose={() => setDialog(null)} />}
    </div>
  );
}
