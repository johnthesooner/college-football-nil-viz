"use client";

import { CartesianGrid, Line, LineChart, Tooltip, XAxis, YAxis } from "recharts";
import { AutoSizer } from "@/components/charts/AutoSizer";
import { ChartLegend } from "@/components/charts/ChartLegend";
import { CHART, HIGHLIGHT } from "@/components/charts/palette";
import { Sources } from "@/components/ui/Sources";
import { COST_YEARS, getEarlierJumps, type SchoolCostLines } from "@/lib/data/costLines";
import { getRise } from "@/lib/data/finances";
import { formatDollars } from "@/lib/explore/compute";
import { niceAxis } from "@/lib/explore/scale";
import type { ConfidenceLevel, SchoolFinance } from "@/lib/types";
import { formatCompactCurrency } from "@/lib/utils";

/** How sure we are that a rise is NIL money. It rates the link, not the amount. */
export const LINK: Record<ConfidenceLevel, { label: string; color: string }> = {
  confirmed: { label: "Documents tie it to NIL", color: CHART.success },
  reported: { label: "School ties it to NIL", color: CHART.info },
  estimated: { label: "Our inference", color: CHART.warning },
  unknown: { label: "Not explained", color: CHART.neutral },
};

const SERIES = [
  { key: "facilities", label: "Facilities, debt and overhead", color: HIGHLIGHT[0] },
  { key: "other", label: "Other costs, including fundraising and marketing", color: HIGHLIGHT[1] },
  { key: "athlete_pay", label: "Athlete-pay line (new in 2025)", color: HIGHLIGHT[2] },
] as const;

/** What one school's NCAA report shows, what the records say about it, and its cost lines by year. */
export function SchoolRecord({
  school,
  lines,
  showAmounts = true,
}: {
  school: SchoolFinance;
  lines: SchoolCostLines | null;
  /** Off where the page already shows the two amounts. */
  showAmounts?: boolean;
}) {
  const rise = getRise(school);
  const earlier = getEarlierJumps(school.school);
  return (
    <div>
      {(showAmounts || school.nil_link) && (
        <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          {showAmounts && (
            <>
              <Fact label="Athlete-pay line">
                {school.athlete_pay_line === 0 ? "$0" : formatDollars(school.athlete_pay_line)}
              </Fact>
              <Fact label="Cost line that jumped in 2025">
                {rise === null ? "None" : `${school.general_line}, +${formatDollars(rise)}`}
              </Fact>
              <Fact label="Earlier jumps">{earlier.length > 0 ? earlier.join(", ") : "None since 2020"}</Fact>
            </>
          )}
          {school.nil_link && (
            <Fact label="Is the 2025 jump NIL money?">
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden
                  className="h-2.5 w-2.5 rounded-sm"
                  style={{ background: LINK[school.nil_link].color }}
                />
                {LINK[school.nil_link].label}
              </span>
            </Fact>
          )}
        </dl>
      )}
      <p className="mt-3 text-sm leading-relaxed text-text-secondary first:mt-0">{school.notes}</p>
      <p className="mt-2">
        <Sources items={school.sources} inline />
      </p>
      {lines && (
        <div className="mt-5">
          <ChartLegend items={SERIES.map((s) => ({ color: s.color, label: s.label, line: "solid" as const }))} />
          <CostLinesChart lines={lines} />
          <p className="mt-2 text-xs leading-relaxed text-muted">
            Fiscal years. The chart shows broad cost groups, so a rise in a single line can look smaller here.
          </p>
        </div>
      )}
    </div>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 font-medium text-text-primary">{children}</dd>
    </div>
  );
}

function CostLinesChart({ lines }: { lines: SchoolCostLines }) {
  const rows = COST_YEARS.map((year, i) => ({
    year: String(year),
    facilities: lines.facilities[i],
    other: lines.other[i],
    athlete_pay: lines.athlete_pay[i],
  }));
  const axis = niceAxis([...lines.facilities, ...lines.other], { count: 4 });
  return (
    <AutoSizer height={240}>
      {({ width, height }) => (
        <LineChart width={width} height={height} data={rows} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
          <CartesianGrid stroke={CHART.grid} vertical={false} />
          <XAxis
            dataKey="year"
            tick={{ fill: CHART.textSecondary, fontSize: 12 }}
            tickLine={false}
            tickMargin={8}
            axisLine={{ stroke: CHART.border }}
          />
          <YAxis
            domain={[axis.min, axis.max]}
            ticks={axis.ticks}
            tickFormatter={formatCompactCurrency}
            tick={{ fill: CHART.textSecondary, fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            width={52}
          />
          <Tooltip content={<CostTooltip />} cursor={{ stroke: CHART.neutral, strokeDasharray: "3 3" }} />
          {SERIES.map((s) => (
            <Line
              key={s.key}
              type="linear"
              dataKey={s.key}
              stroke={s.color}
              strokeWidth={2}
              dot={{ r: s.key === "athlete_pay" ? 4 : 3, fill: s.color, strokeWidth: 0 }}
              activeDot={{ r: 5, fill: s.color, stroke: CHART.surface, strokeWidth: 2 }}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      )}
    </AutoSizer>
  );
}

function CostTooltip({
  active,
  label,
  payload,
}: {
  active?: boolean;
  label?: string | number;
  payload?: { payload: Record<string, number | string | null> }[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0].payload;
  return (
    <div className="rounded-lg border border-border bg-surface-2 px-3 py-2 shadow-lg">
      <p className="text-sm font-semibold text-text-primary">Fiscal {label}</p>
      {SERIES.map((s) => {
        const value = row[s.key];
        if (typeof value !== "number") return null;
        return (
          <p key={s.key} className="flex items-center gap-1.5 text-sm text-text-secondary">
            <span aria-hidden className="inline-block w-3 border-t-2" style={{ borderColor: s.color }} />
            <span className="font-bold tabular-nums text-text-primary">{formatDollars(value)}</span>
            {s.label.split(",")[0].replace(/ \(.*/, "")}
          </p>
        );
      })}
    </div>
  );
}
