"use client";

import { CartesianGrid, Line, LineChart as ReLineChart, Tooltip, XAxis, YAxis } from "recharts";
import type { SpendingIndexPoint } from "@/lib/types";
import { CHART } from "@/components/charts/palette";
import { AutoSizer } from "@/components/charts/AutoSizer";
import { ChartLegend } from "@/components/charts/ChartLegend";

const INDEX_SERIES = [
  { key: "ou", label: "Oklahoma", color: CHART.accent, line: "solid" },
  { key: "sec_median", label: "Median of 14 other SEC schools", color: CHART.info, line: "solid" },
  { key: "prices", label: "Consumer prices", color: CHART.neutral, line: "dashed" },
] as const;

function IndexTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: SpendingIndexPoint }[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-lg border border-border bg-surface-2 px-3 py-2 shadow-lg">
      <p className="text-sm font-semibold text-text-primary">{p.year}</p>
      {INDEX_SERIES.map((s) => (
        <p key={s.key} className="flex items-center gap-1.5 text-sm text-text-secondary">
          <span
            aria-hidden
            className="inline-block w-3 border-t-2"
            style={{ borderColor: s.color, borderStyle: s.line }}
          />
          <span className="font-bold text-text-primary">{Math.round(p[s.key])}</span> {s.label}
        </p>
      ))}
    </div>
  );
}

/** Spending on teams that get no shared revenue, indexed so 2018-19 = 100. */
export function SpendingIndexChart({ data, height = 300 }: { data: SpendingIndexPoint[]; height?: number }) {
  return (
    <div>
      <ChartLegend items={INDEX_SERIES.map((s) => ({ color: s.color, label: s.label, line: s.line }))} />
      <AutoSizer height={height}>
        {({ width, height: h }) => (
          <ReLineChart width={width} height={h} data={data} margin={{ top: 8, right: 20, bottom: 0, left: 0 }}>
            <CartesianGrid stroke={CHART.grid} vertical={false} />
            <XAxis
              dataKey="year"
              stroke={CHART.muted}
              tick={{ fill: CHART.textSecondary, fontSize: 12 }}
              tickLine={false}
              axisLine={{ stroke: CHART.border }}
              minTickGap={8}
            />
            <YAxis
              domain={[80, 160]}
              ticks={[80, 100, 120, 140, 160]}
              stroke={CHART.muted}
              tick={{ fill: CHART.textSecondary, fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              width={36}
            />
            <Tooltip content={<IndexTooltip />} cursor={{ stroke: CHART.border }} />
            {INDEX_SERIES.map((s) => (
              <Line
                key={s.key}
                type="linear"
                dataKey={s.key}
                name={s.label}
                stroke={s.color}
                strokeWidth={2}
                strokeDasharray={s.line === "dashed" ? "5 4" : undefined}
                dot={false}
                activeDot={{ r: 4, fill: s.color, stroke: CHART.surface, strokeWidth: 2 }}
                isAnimationActive={false}
              />
            ))}
          </ReLineChart>
        )}
      </AutoSizer>
    </div>
  );
}
