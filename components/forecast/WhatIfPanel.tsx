"use client";

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { CartesianGrid, Line, LineChart, Tooltip, XAxis, YAxis } from "recharts";
import { AutoSizer } from "@/components/charts/AutoSizer";
import { ChartFrame } from "@/components/charts/ChartFrame";
import { ChartLegend } from "@/components/charts/ChartLegend";
import { CHART, HIGHLIGHT } from "@/components/charts/palette";
import { CopyButton } from "@/components/ui/CopyButton";
import { niceAxis } from "@/lib/explore/scale";
import {
  DEFAULTS,
  parseAssumptions,
  PAST_GROWTH,
  project,
  serializeAssumptions,
  type Assumptions,
  type PayRule,
  type WhatIfYear,
} from "@/lib/forecast/whatIf";
import { cn, formatCompactCurrency, formatMillions } from "@/lib/utils";

const PRESETS: { label: string; change: Partial<Assumptions> }[] = [
  { label: "Half the past pace", change: {} },
  { label: "The past pace continues", change: { spendingGrowth: round(PAST_GROWTH.spending), revenueGrowth: round(PAST_GROWTH.revenue) } },
  { label: "Pay comes out of other budgets", change: { offset: 1 } },
  { label: "The new pay law takes effect", change: { pay: "law" } },
];

const PAY_RULES: { value: PayRule; label: string }[] = [
  { value: "none", label: "No direct pay" },
  { value: "cap", label: "Today's cap" },
  { value: "law", label: "New law, about $49M" },
];

function round(growth: number): number {
  return Math.round(growth * 1000) / 1000;
}
const percent = (v: number) => `${(v * 100).toFixed(1)}%`;

/** Arithmetic on the reader's own assumptions. The address holds them, so a view can be shared. */
export function WhatIfPanel() {
  const query = useSearchParams().toString();
  const a = useMemo(() => parseAssumptions(new URLSearchParams(query)), [query]);
  const years = useMemo(() => project(a), [a]);
  const last = years[years.length - 1];
  const firstGap = years.find((y) => y.gap < 0);

  function set(next: Assumptions) {
    const search = serializeAssumptions(next);
    window.history.replaceState(null, "", `${search ? `?${search}` : window.location.pathname}`);
  }
  const update = (change: Partial<Assumptions>) => set({ ...a, ...change });

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-2" role="group" aria-label="Starting points">
        {PRESETS.map((p) => {
          const next = { ...DEFAULTS, ...p.change };
          const active = serializeAssumptions(next) === serializeAssumptions(a);
          return (
            <button
              key={p.label}
              type="button"
              aria-pressed={active}
              onClick={() => set(next)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                active
                  ? "border-accent/50 bg-accent/15 text-accent"
                  : "border-border text-text-secondary hover:border-muted hover:text-text-primary",
              )}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      <div className="grid gap-8 lg:grid-cols-5">
        <div className="space-y-5 lg:col-span-2">
          <Slider label="Other spending grows each year" value={a.spendingGrowth} min={-0.02} max={0.08} step={0.001} show={percent} note={`After inflation. It was ${percent(PAST_GROWTH.spending)} a year since 2003-04.`} onChange={(spendingGrowth) => update({ spendingGrowth })} />
          <Slider label="Revenue grows each year" value={a.revenueGrowth} min={-0.02} max={0.08} step={0.001} show={percent} note={`After inflation. It was ${percent(PAST_GROWTH.revenue)} a year since 2003-04.`} onChange={(revenueGrowth) => update({ revenueGrowth })} />
          <fieldset>
            <legend className="text-sm font-medium text-text-primary">Direct pay to athletes</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {PAY_RULES.map((r) => (
                <label key={r.value} className={cn("cursor-pointer rounded-md border px-3 py-1.5 text-xs font-medium focus-within:ring-2 focus-within:ring-accent", a.pay === r.value ? "border-accent/50 bg-accent/15 text-accent" : "border-border text-text-secondary hover:border-muted")}>
                  <input type="radio" name="pay" className="sr-only" checked={a.pay === r.value} onChange={() => update({ pay: r.value })} />
                  {r.label}
                </label>
              ))}
            </div>
          </fieldset>
          <Slider label="Share of the pay limit a school uses" value={a.payShare} min={0} max={1} step={0.05} show={(v) => `${Math.round(v * 100)}%`} disabled={a.pay === "none"} onChange={(payShare) => update({ payShare })} />
          <Slider label="Share of pay taken from other budgets" value={a.offset} min={0} max={1} step={0.05} show={(v) => `${Math.round(v * 100)}%`} disabled={a.pay === "none"} onChange={(offset) => update({ offset })} />
          <Slider label="Inflation each year" value={a.inflation} min={0} max={0.06} step={0.001} show={percent} note="It averaged 2.5% since 2000-01. It matters here because pay limits are set in dollars." onChange={(inflation) => update({ inflation })} />
          <Slider label="New TV money per school in 2034-35" value={a.newTv} min={0} max={100_000_000} step={5_000_000} show={(v) => formatCompactCurrency(v)} note="The SEC's deal with ESPN runs through 2033-34, so a new one could start the next season." onChange={(newTv) => update({ newTv })} />
        </div>

        <div className="order-first min-w-0 lg:order-none lg:col-span-3">
          <p aria-live="polite" className="mb-4 text-lg leading-relaxed text-text-primary">
            With these assumptions, the average SEC department spends {formatMillions(last.spending)} in {last.season} and takes in{" "}
            {formatMillions(last.revenue)}.{" "}
            {firstGap ? `Spending first passes revenue in ${firstGap.season}.` : "Revenue covers spending in every year."}
          </p>
          <ChartFrame label="the what-if chart" height={350}>
            <WhatIfChart years={years} />
          </ChartFrame>
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer font-medium text-text-primary">See every season as a table</summary>
            <div className="relative mt-3 overflow-x-auto" tabIndex={0} role="region" aria-label="Every season in this what-if">
              <table className="w-full min-w-md text-right tabular-nums text-text-secondary">
                <thead className="text-xs text-muted">
                  <tr>
                    <th scope="col" className="py-1.5 text-left font-medium">Season</th>
                    {["Spending", "Of which athlete pay", "Revenue", "Left over"].map((h) => (
                      <th key={h} scope="col" className="py-1.5 pl-3 font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {years.map((y) => (
                    <tr key={y.year} className="border-t border-border/60">
                      <th scope="row" className="py-1.5 text-left font-normal">{y.season}</th>
                      {[y.spending, y.pay, y.revenue, y.gap].map((v, i) => (
                        <td key={i} className="py-1.5 pl-3">{v < 0 ? `-${formatMillions(-v)}` : formatMillions(v)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
          <div className="mt-4">
            <CopyButton label="Copy link to these assumptions" getText={() => window.location.href} />
          </div>
        </div>
      </div>
    </div>
  );
}

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  show: (value: number) => string;
  note?: string;
  disabled?: boolean;
  onChange: (value: number) => void;
}

function Slider({ label, value, min, max, step, show, note, disabled, onChange }: SliderProps) {
  return (
    <label className={cn("block text-sm", disabled && "text-muted")}>
      <span className="flex items-baseline justify-between gap-3">
        <span className={cn("font-medium", !disabled && "text-text-primary")}>{label}</span>
        <span className={cn("font-semibold tabular-nums", !disabled && "text-accent")}>{show(value)}</span>
      </span>
      <input
        type="range"
        className="mt-1 h-6 w-full accent-accent"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-valuetext={show(value)}
        onChange={(e) => onChange(Number(Number(e.target.value).toFixed(4)))}
      />
      {note && <span className="block text-xs leading-relaxed text-muted">{note}</span>}
    </label>
  );
}

function WhatIfChart({ years }: { years: WhatIfYear[] }) {
  const axis = niceAxis(years.flatMap((y) => [y.spending, y.revenue]));
  const line = { type: "linear" as const, dot: false, strokeWidth: 2.5, isAnimationActive: false };
  return (
    <div role="img" aria-label="Spending and revenue under these assumptions, by season. The table below holds every figure.">
      <ChartLegend
        items={[
          { label: "Spending", color: HIGHLIGHT[1], line: "solid" },
          { label: "Revenue", color: HIGHLIGHT[0], line: "solid" },
        ]}
      />
      <AutoSizer height={320}>
        {({ width, height }) => (
          <LineChart width={width} height={height} data={years} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
            <CartesianGrid stroke={CHART.grid} vertical={false} />
            <XAxis dataKey="season" tick={{ fill: CHART.textSecondary, fontSize: 12 }} tickLine={false} tickMargin={8} axisLine={{ stroke: CHART.border }} minTickGap={24} />
            <YAxis domain={[axis.min, axis.max]} ticks={axis.ticks} tickFormatter={formatCompactCurrency} tick={{ fill: CHART.textSecondary, fontSize: 12 }} tickLine={false} axisLine={false} width={56} />
            <Tooltip
              cursor={{ stroke: CHART.neutral, strokeDasharray: "3 3" }}
              content={({ active, payload }) => {
                const y = payload?.[0]?.payload as WhatIfYear | undefined;
                if (!active || !y) return null;
                return (
                  <div className="rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm text-text-secondary shadow-lg">
                    <p className="font-semibold text-text-primary">{y.season}</p>
                    <p><span className="font-bold tabular-nums text-text-primary">{formatMillions(y.spending)}</span> spending</p>
                    <p><span className="font-bold tabular-nums text-text-primary">{formatMillions(y.revenue)}</span> revenue</p>
                    {y.pay > 0 && <p className="tabular-nums">{formatMillions(y.pay)} athlete pay</p>}
                  </div>
                );
              }}
            />
            <Line {...line} dataKey="revenue" stroke={HIGHLIGHT[0]} />
            <Line {...line} dataKey="spending" stroke={HIGHLIGHT[1]} />
          </LineChart>
        )}
      </AutoSizer>
    </div>
  );
}
