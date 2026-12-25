"use client";

import { CartesianGrid, Line, LineChart, ReferenceLine, Tooltip, XAxis, YAxis } from "recharts";
import { AutoSizer } from "@/components/charts/AutoSizer";
import { ChartLegend } from "@/components/charts/ChartLegend";
import { CHART, HIGHLIGHT } from "@/components/charts/palette";
import { niceAxis } from "@/lib/explore/scale";
import { TRENDS, TREND_SEASONS } from "@/lib/trends/data";
import type { TrendData } from "@/lib/trends/compute";
import { formatCompactCurrency, formatMillions } from "@/lib/utils";

const NAMES = { sec: "SEC average", others: "Other top-division average" } as const;

/** The SEC average against the other schools' average, with numbered events. */
export function LongTrendChart({ data, school, title }: { data: TrendData; school: string | null; title: string }) {
  const rows = TREND_SEASONS.map((season, i) => ({
    season,
    sec: data.sec[i],
    others: data.others?.[i] ?? null,
    school: data.school?.[i] ?? null,
  }));
  const axis = niceAxis(rows.flatMap((r) => [r.sec, r.others, r.school].filter((v): v is number => v !== null)));
  const line = { type: "linear" as const, dot: false, isAnimationActive: false };

  return (
    <div role="img" aria-label={`${title}, by school year. The table below holds every figure.`}>
      <ChartLegend
        items={[
          { label: NAMES.sec, color: HIGHLIGHT[0], line: "solid" },
          ...(data.others ? [{ label: NAMES.others, color: CHART.textSecondary, line: "dashed" as const }] : []),
          ...(school && data.school ? [{ label: school, color: HIGHLIGHT[1], line: "solid" as const }] : []),
        ]}
      />
      <AutoSizer height={400}>
        {({ width, height }) => (
          <LineChart width={width} height={height} data={rows} margin={{ top: width < 560 ? 48 : 28, right: 16, bottom: 0, left: 0 }}>
            <CartesianGrid stroke={CHART.grid} vertical={false} />
            <XAxis
              dataKey="season"
              tick={{ fill: CHART.textSecondary, fontSize: 12 }}
              tickLine={false}
              tickMargin={8}
              axisLine={{ stroke: CHART.border }}
              minTickGap={24}
            />
            <YAxis
              domain={[axis.min, axis.max]}
              ticks={axis.ticks}
              tickFormatter={formatCompactCurrency}
              tick={{ fill: CHART.textSecondary, fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              width={56}
            />
            {TRENDS.events.map((e, i) => (
              <ReferenceLine
                key={e.season}
                x={e.season}
                stroke={CHART.neutral}
                strokeDasharray="2 4"
                label={({ viewBox }: { viewBox?: { x?: number; y?: number } }) => (
                  <g transform={`translate(${viewBox?.x ?? 0}, ${(viewBox?.y ?? 0) - (width < 560 && i % 2 ? 34 : 12)})`}>
                    <circle r={9} fill={CHART.surface2} stroke={CHART.muted} />
                    <text textAnchor="middle" dy={4} fill={CHART.textPrimary} fontSize={11} fontWeight={600}>
                      {i + 1}
                    </text>
                  </g>
                )}
              />
            ))}
            <Tooltip
              content={<TrendTooltip school={school} />}
              cursor={{ stroke: CHART.neutral, strokeDasharray: "3 3" }}
            />
            {data.others && (
              <Line {...line} dataKey="others" stroke={CHART.textSecondary} strokeWidth={2} strokeDasharray="5 4" />
            )}
            <Line {...line} dataKey="sec" stroke={HIGHLIGHT[0]} strokeWidth={2.5} />
            {data.school && <Line {...line} dataKey="school" stroke={HIGHLIGHT[1]} strokeWidth={2.5} />}
          </LineChart>
        )}
      </AutoSizer>
    </div>
  );
}

interface Row {
  season: string;
  sec: number | null;
  others: number | null;
  school: number | null;
}

function TrendTooltip({ active, payload, school }: { active?: boolean; payload?: { payload: Row }[]; school: string | null }) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;
  const event = TRENDS.events.find((e) => e.season === row.season);
  const lines = [
    { name: NAMES.sec, value: row.sec, color: HIGHLIGHT[0] },
    { name: NAMES.others, value: row.others, color: CHART.textSecondary },
    ...(school ? [{ name: school, value: row.school, color: HIGHLIGHT[1] }] : []),
  ];
  return (
    <div className="rounded-lg border border-border bg-surface-2 px-3 py-2 shadow-lg">
      <p className="text-sm font-semibold text-text-primary">{row.season}</p>
      {lines
        .filter((l) => l.value !== null)
        .map((l) => (
          <p key={l.name} className="flex items-center gap-1.5 text-sm text-text-secondary">
            <span aria-hidden className="inline-block w-3 border-t-2" style={{ borderColor: l.color }} />
            <span className="font-bold tabular-nums text-text-primary">{formatMillions(l.value as number)}</span> {l.name}
          </p>
        ))}
      {event && <p className="mt-1 max-w-56 text-xs text-muted">{event.text}</p>}
    </div>
  );
}
