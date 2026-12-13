"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  BarChart3,
  CalendarRange,
  Table2,
  type LucideIcon,
} from "lucide-react";

import { useAdminShell } from "@/components/admin/AdminLayout";
import {
  formatNumber,
  RANGE_PRESETS,
  type RangePreset,
} from "@/components/admin/matrimony/data";

/* =========================================================
   CHART COLORS
   Categorical slots validated with the dataviz palette checker
   (light vs #ffffff, dark vs #0f172a/#111827). Status colors are
   always paired with an icon and a label.
========================================================= */

export const CHART_COLORS = {
  light: {
    male: "#257de0",
    female: "#f47230",
    sent: "#00b894",
    accepted: "#6a4ce2",
    neutral: "#94a3b8",
  },
  dark: {
    male: "#338ced",
    female: "#e76624",
    sent: "#00a888",
    accepted: "#9887ef",
    neutral: "#64748b",
  },
} as const;

export const STATUS_COLORS = {
  good: "#0aac23",
  warning: "#fbb315",
  serious: "#f18a59",
  critical: "#dc3c3d",
  neutral: "#94a3b8",
} as const;

export const useChartColors = () => CHART_COLORS[useAdminShell().theme];

/* =========================================================
   LAYOUT
========================================================= */

export function Panel({
  title,
  subtitle,
  icon: Icon,
  action,
  className = "",
  children,
}: {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className={`flex min-w-0 flex-col rounded-3xl border border-slate-200/70 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6 ${className}`}
    >
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          {Icon && (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <Icon className="h-4 w-4" />
            </span>
          )}
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{title}</h2>
            {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
          </div>
        </div>
        {action}
      </div>
      <div className="min-w-0 flex-1">{children}</div>
    </section>
  );
}

export function SectionHeading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="pt-2">
      <h2 className="text-base font-semibold tracking-tight text-slate-900 dark:text-white">{title}</h2>
      {subtitle && <p className="text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
    </div>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex h-full min-h-32 items-center justify-center rounded-2xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-400 dark:border-slate-800">
      {message}
    </div>
  );
}

export function SkeletonRows({ rows = 4, height = "h-10" }: { rows?: number; height?: string }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className={`${height} animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800`} />
      ))}
    </div>
  );
}

/* =========================================================
   STAT CARD
========================================================= */

const TONES = {
  blue: "bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-300",
  orange: "bg-orange-50 text-orange-600 dark:bg-orange-500/10 dark:text-orange-300",
  green: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300",
  amber: "bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300",
  red: "bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-300",
  rose: "bg-rose-50 text-[#8B1E3F] dark:bg-rose-500/10 dark:text-rose-300",
  violet: "bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-300",
  teal: "bg-teal-50 text-teal-600 dark:bg-teal-500/10 dark:text-teal-300",
  slate: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
} as const;

export type StatTone = keyof typeof TONES;

export function StatCard({
  icon: Icon,
  tone,
  label,
  value,
  loading,
  href,
  change,
  note,
}: {
  icon: LucideIcon;
  tone: StatTone;
  label: string;
  value: number | string;
  loading?: boolean;
  href?: string;
  /** New items in the selected period and the % change vs the previous period. */
  change?: { current: number; percent: number | null; periodLabel: string };
  note?: string;
}) {
  const body = (
    <>
      <div className="flex items-start justify-between">
        <span className={`flex h-10 w-10 items-center justify-center rounded-2xl ${TONES[tone]}`}>
          <Icon className="h-5 w-5" />
        </span>
        {href && (
          <ArrowUpRight className="h-4 w-4 text-slate-300 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#8B1E3F] dark:text-slate-600" />
        )}
      </div>
      <p className="mt-3 text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
      {loading ? (
        <div className="mt-2 h-8 w-20 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
      ) : (
        <p className="mt-0.5 text-2xl font-bold tabular-nums tracking-tight text-slate-900 dark:text-white">
          {typeof value === "number" ? formatNumber(value) : value}
        </p>
      )}
      <div className="mt-2 min-h-5 text-xs text-slate-500 dark:text-slate-400">
        {!loading && change ? (
          <span className="flex flex-wrap items-center gap-1.5">
            <span>
              <span className="font-semibold text-slate-700 dark:text-slate-200">+{formatNumber(change.current)}</span>{" "}
              {change.periodLabel}
            </span>
            {change.percent !== null && (
              <span
                className={`rounded-md px-1.5 py-0.5 font-semibold ${
                  change.percent > 0
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
                    : change.percent < 0
                      ? "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300"
                      : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                }`}
                title="Compared with the previous period of the same length"
              >
                {change.percent > 0 ? "▲" : change.percent < 0 ? "▼" : "•"} {Math.abs(change.percent)}%
              </span>
            )}
          </span>
        ) : (
          !loading && note
        )}
      </div>
    </>
  );

  const className =
    "group block rounded-3xl border border-slate-200/70 bg-white p-4 shadow-sm transition dark:border-slate-800 dark:bg-slate-900 sm:p-5";

  return href ? (
    <Link
      href={href}
      className={`${className} hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md dark:hover:border-slate-700`}
    >
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

/* =========================================================
   CONTROLS
========================================================= */

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  size = "sm",
}: {
  value: T;
  options: { value: T; label: string; icon?: LucideIcon }[];
  onChange: (value: T) => void;
  size?: "sm" | "xs";
}) {
  return (
    <div className="inline-flex flex-wrap rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={`inline-flex items-center gap-1.5 rounded-lg font-medium transition ${
            size === "xs" ? "px-2.5 py-1 text-xs" : "px-3 py-1.5 text-sm"
          } ${
            value === option.value
              ? "bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white"
              : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
          }`}
        >
          {option.icon && <option.icon className="h-3.5 w-3.5" />}
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function DateRangeFilter({
  preset,
  onPreset,
  from,
  to,
  onFrom,
  onTo,
}: {
  preset: RangePreset;
  onPreset: (preset: RangePreset) => void;
  from: string;
  to: string;
  onFrom: (value: string) => void;
  onTo: (value: string) => void;
}) {
  const inputClass =
    "rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-700 outline-none focus:border-[#8B1E3F] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <CalendarRange className="h-4 w-4 text-slate-400" />
      <Segmented value={preset} options={RANGE_PRESETS} onChange={onPreset} size="xs" />
      {preset === "custom" && (
        <div className="flex items-center gap-2">
          <input type="date" aria-label="From date" value={from} max={to || undefined} onChange={(e) => onFrom(e.target.value)} className={inputClass} />
          <span className="text-xs text-slate-400">to</span>
          <input type="date" aria-label="To date" value={to} min={from || undefined} onChange={(e) => onTo(e.target.value)} className={inputClass} />
        </div>
      )}
    </div>
  );
}

function ViewToggle({ table, onToggle }: { table: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
    >
      {table ? <BarChart3 className="h-3.5 w-3.5" /> : <Table2 className="h-3.5 w-3.5" />}
      {table ? "Chart" : "Table"}
    </button>
  );
}

export function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      {items.map((item) => (
        <span key={item.label} className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: item.color }} />
          {item.label}
        </span>
      ))}
    </div>
  );
}

/* =========================================================
   SERIES DATA
========================================================= */

export interface ChartSeries {
  key: string;
  label: string;
  color: string;
  values: number[];
}

function DataTable({
  labels,
  series,
  firstColumn,
}: {
  labels: string[];
  series: ChartSeries[];
  firstColumn: string;
}) {
  return (
    <div className="max-h-72 overflow-auto rounded-2xl border border-slate-200 dark:border-slate-800">
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-slate-50 text-left text-xs uppercase text-slate-500 dark:bg-slate-800 dark:text-slate-400">
          <tr>
            <th className="px-4 py-2.5 font-semibold">{firstColumn}</th>
            {series.map((item) => (
              <th key={item.key} className="px-4 py-2.5 text-right font-semibold">{item.label}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {labels.map((label, index) => (
            <tr key={`${label}-${index}`} className="text-slate-700 dark:text-slate-200">
              <td className="px-4 py-2">{label}</td>
              {series.map((item) => (
                <td key={item.key} className="px-4 py-2 text-right tabular-nums">{formatNumber(item.values[index] ?? 0)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const niceMax = (value: number) => {
  if (value <= 4) return 4;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s * 4 >= value) ?? magnitude * 10;
  return step * 4;
};

function useElementWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/* =========================================================
   LINE CHART: 2px lines, crosshair + tooltip, table view
========================================================= */

export function LineChart({
  labels,
  fullLabels,
  series,
  height = 240,
  firstColumn = "Period",
  footer,
}: {
  labels: string[];
  fullLabels?: string[];
  series: ChartSeries[];
  height?: number;
  firstColumn?: string;
  footer?: (index: number) => React.ReactNode;
}) {
  const [table, setTable] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const titles = fullLabels ?? labels;

  const padding = { top: 12, right: 12, bottom: 26, left: 36 };
  const plotWidth = Math.max(0, width - padding.left - padding.right);
  const plotHeight = height - padding.top - padding.bottom;
  const count = labels.length;
  const max = niceMax(Math.max(0, ...series.flatMap((item) => item.values)));
  const x = (index: number) => padding.left + (count <= 1 ? plotWidth / 2 : (index / (count - 1)) * plotWidth);
  const y = (value: number) => padding.top + plotHeight - (value / max) * plotHeight;
  const ticks = [0, 1, 2, 3, 4].map((i) => (max / 4) * i);
  const labelEvery = Math.max(1, Math.ceil(count / Math.max(2, Math.floor(plotWidth / 64))));

  const onMove = (event: React.PointerEvent<SVGRectElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const relative = event.clientX - rect.left;
    const index = count <= 1 ? 0 : Math.round((relative / rect.width) * (count - 1));
    setHover(Math.min(count - 1, Math.max(0, index)));
  };

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        {series.length > 1 ? <Legend items={series} /> : <span />}
        <ViewToggle table={table} onToggle={() => setTable((value) => !value)} />
      </div>
      {table ? (
        <DataTable labels={titles} series={series} firstColumn={firstColumn} />
      ) : (
        <div ref={ref} className="relative" style={{ height }}>
          {width > 0 && (
            <svg width={width} height={height} className="overflow-visible" role="img" aria-label={series.map((s) => s.label).join(" and ")}>
              {ticks.map((tick) => (
                <g key={tick}>
                  <line x1={padding.left} x2={width - padding.right} y1={y(tick)} y2={y(tick)} className="stroke-slate-100 dark:stroke-slate-800" />
                  <text x={padding.left - 8} y={y(tick)} dy="0.32em" textAnchor="end" className="fill-slate-400 text-[11px] tabular-nums">
                    {formatNumber(tick)}
                  </text>
                </g>
              ))}
              {labels.map((label, index) =>
                index % labelEvery === 0 || index === count - 1 ? (
                  <text key={`${label}-${index}`} x={x(index)} y={height - 6} textAnchor="middle" className="fill-slate-400 text-[11px]">
                    {label}
                  </text>
                ) : null,
              )}
              {hover !== null && (
                <line x1={x(hover)} x2={x(hover)} y1={padding.top} y2={padding.top + plotHeight} className="stroke-slate-300 dark:stroke-slate-600" strokeDasharray="3 3" />
              )}
              {series.map((item) => (
                <g key={item.key}>
                  {count > 1 && (
                    <polyline
                      fill="none"
                      stroke={item.color}
                      strokeWidth={2}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      points={item.values.map((value, index) => `${x(index)},${y(value)}`).join(" ")}
                    />
                  )}
                  {(count <= 1 ? [0] : hover !== null ? [hover] : []).map((index) => (
                    <circle
                      key={index}
                      cx={x(index)}
                      cy={y(item.values[index] ?? 0)}
                      r={4}
                      fill={item.color}
                      className="stroke-white dark:stroke-slate-900"
                      strokeWidth={2}
                    />
                  ))}
                </g>
              ))}
              <rect
                x={padding.left}
                y={padding.top}
                width={plotWidth}
                height={plotHeight}
                fill="transparent"
                onPointerMove={onMove}
                onPointerLeave={() => setHover(null)}
              />
            </svg>
          )}
          {hover !== null && width > 0 && (
            <div
              className="pointer-events-none absolute top-0 z-10 w-48 rounded-xl border border-slate-200 bg-white p-3 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-800"
              style={{
                left: Math.min(Math.max(0, x(hover) + 12), width - 192),
              }}
            >
              <p className="mb-1.5 font-semibold text-slate-900 dark:text-white">{titles[hover]}</p>
              {series.map((item) => (
                <p key={item.key} className="flex items-center justify-between gap-2 text-slate-600 dark:text-slate-300">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-sm" style={{ background: item.color }} />
                    {item.label}
                  </span>
                  <span className="font-semibold tabular-nums text-slate-900 dark:text-white">
                    {formatNumber(item.values[hover] ?? 0)}
                  </span>
                </p>
              ))}
              {footer?.(hover)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* =========================================================
   GROUPED BARS: 4px rounded ends, 2px gaps, hover tooltip
========================================================= */

export function GroupedBars({
  labels,
  fullLabels,
  series,
  height = 240,
  firstColumn = "Category",
}: {
  labels: string[];
  fullLabels?: string[];
  series: ChartSeries[];
  height?: number;
  firstColumn?: string;
}) {
  const [table, setTable] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const titles = fullLabels ?? labels;
  const max = niceMax(Math.max(0, ...series.flatMap((item) => item.values)));
  const ticks = [0, 1, 2, 3, 4].map((i) => (max / 4) * i);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        {series.length > 1 ? <Legend items={series} /> : <span />}
        <ViewToggle table={table} onToggle={() => setTable((value) => !value)} />
      </div>
      {table ? (
        <DataTable labels={titles} series={series} firstColumn={firstColumn} />
      ) : (
        <div className="flex gap-3" style={{ height }}>
          <div className="flex h-[calc(100%-1.5rem)] flex-col-reverse justify-between text-right text-[11px] tabular-nums text-slate-400">
            {ticks.map((tick) => (
              <span key={tick} className="-translate-y-1/2 leading-none first:translate-y-1/2">
                {formatNumber(tick)}
              </span>
            ))}
          </div>
          <div className="relative flex-1">
            <div className="absolute inset-x-0 top-0 flex h-[calc(100%-1.5rem)] flex-col justify-between">
              {ticks.map((tick) => (
                <div key={tick} className="border-t border-slate-100 dark:border-slate-800" />
              ))}
            </div>
            <div className="relative grid h-full" style={{ gridTemplateColumns: `repeat(${labels.length}, minmax(0, 1fr))` }}>
              {labels.map((label, index) => (
                <div
                  key={`${label}-${index}`}
                  className="relative flex flex-col"
                  onMouseEnter={() => setHover(index)}
                  onMouseLeave={() => setHover(null)}
                >
                  <div
                    className={`mx-0.5 flex flex-1 items-end justify-center gap-0.5 rounded-lg transition ${
                      hover === index ? "bg-slate-100/70 dark:bg-slate-800/60" : ""
                    }`}
                  >
                    {series.map((item) => (
                      <div
                        key={item.key}
                        className="w-full max-w-6 rounded-t-[4px] transition-all duration-500"
                        style={{
                          height: `${((item.values[index] ?? 0) / max) * 100}%`,
                          minHeight: item.values[index] ? 3 : 0,
                          background: item.color,
                        }}
                      />
                    ))}
                  </div>
                  <span className="mt-2 h-4 truncate text-center text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {label}
                  </span>
                  {hover === index && (
                    <div
                      className={`pointer-events-none absolute bottom-[calc(100%-1rem)] z-10 w-44 rounded-xl border border-slate-200 bg-white p-3 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-800 ${
                        index > labels.length / 2 ? "right-0" : "left-0"
                      }`}
                    >
                      <p className="mb-1.5 font-semibold text-slate-900 dark:text-white">{titles[index]}</p>
                      {series.map((item) => (
                        <p key={item.key} className="flex items-center justify-between gap-2 text-slate-600 dark:text-slate-300">
                          <span className="flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-sm" style={{ background: item.color }} />
                            {item.label}
                          </span>
                          <span className="font-semibold tabular-nums text-slate-900 dark:text-white">
                            {formatNumber(item.values[index] ?? 0)}
                          </span>
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* =========================================================
   SPLIT BAR: parts of a whole with labelled values
========================================================= */

export function SplitBar({
  parts,
}: {
  parts: { label: string; value: number; color: string; icon?: LucideIcon }[];
}) {
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  if (!total) return <EmptyState message="No data yet." />;
  return (
    <div className="space-y-3">
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        {parts
          .filter((part) => part.value > 0)
          .map((part) => (
            <div
              key={part.label}
              title={`${part.label}: ${formatNumber(part.value)} (${Math.round((part.value / total) * 100)}%)`}
              style={{ width: `${(part.value / total) * 100}%`, background: part.color }}
            />
          ))}
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        {parts.map((part) => (
          <div key={part.label} className="flex items-center gap-2 text-sm">
            {part.icon ? (
              <part.icon className="h-4 w-4" style={{ color: part.color }} />
            ) : (
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: part.color }} />
            )}
            <span className="text-slate-600 dark:text-slate-300">{part.label}</span>
            <span className="font-semibold tabular-nums text-slate-900 dark:text-white">{formatNumber(part.value)}</span>
            <span className="text-xs tabular-nums text-slate-400">{Math.round((part.value / total) * 100)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* =========================================================
   STATUS LIST: status color + icon + label + count
========================================================= */

export function StatusList({
  items,
}: {
  items: { label: string; value: number; color: string; icon: LucideIcon; href?: string }[];
}) {
  const total = items.reduce((sum, item) => sum + item.value, 0);
  if (!total) return <EmptyState message="No records yet." />;
  return (
    <div className="space-y-4">
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-full">
        {items
          .filter((item) => item.value > 0)
          .map((item) => (
            <div key={item.label} title={`${item.label}: ${item.value}`} style={{ width: `${(item.value / total) * 100}%`, background: item.color }} />
          ))}
      </div>
      <ul className="space-y-0.5">
        {items.map((item) => {
          const content = (
            <>
              <item.icon className="h-4 w-4 shrink-0" style={{ color: item.color }} />
              <span className="flex-1 text-sm text-slate-700 dark:text-slate-200">{item.label}</span>
              <span className="text-sm font-semibold tabular-nums text-slate-900 dark:text-white">{formatNumber(item.value)}</span>
              <span className="w-10 text-right text-xs tabular-nums text-slate-400">{Math.round((item.value / total) * 100)}%</span>
            </>
          );
          return (
            <li key={item.label}>
              {item.href ? (
                <Link href={item.href} className="flex items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-slate-50 dark:hover:bg-slate-800">
                  {content}
                </Link>
              ) : (
                <div className="flex items-center gap-3 px-2 py-2">{content}</div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
