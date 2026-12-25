"use client";

import { CartesianGrid, Line, LineChart, ReferenceLine, Tooltip, XAxis, YAxis } from "recharts";
import { AutoSizer } from "@/components/charts/AutoSizer";
import { CHART, CONTEXT, HIGHLIGHT } from "@/components/charts/palette";
import { formatValue, type ViewData } from "@/lib/explore/compute";
import { SEASONS } from "@/lib/explore/data";
import { niceAxis, spreadLabels } from "@/lib/explore/scale";
import { getMeasure, type View } from "@/lib/explore/view";
import { formatCompactCurrency, formatNumber } from "@/lib/utils";

const MARGIN = { top: 12, bottom: 0, left: 0 };
const X_AXIS_HEIGHT = 30;
/** Room for school names at the line ends. Narrow charts rely on the legend instead. */
const LABEL_ROOM = 112;

interface Highlighted {
  school: string;
  color: string;
  values: (number | null)[];
}

interface TrendChartProps {
  view: View;
  data: ViewData;
  onSeason?: (season: string) => void;
  height?: number;
}

/** Every school over time: the picked ones in color, the rest in gray, the median dashed. */
export function TrendChart({ view, data, onSeason, height = 420 }: TrendChartProps) {
  const highlighted: Highlighted[] = view.schools.flatMap((school, i) => {
    const series = data.series.find((s) => s.school === school);
    return series ? [{ school: series.school, color: HIGHLIGHT[i], values: series.values }] : [];
  });
  const others = data.series.filter((s) => !view.schools.includes(s.school));
  const unit = getMeasure(view.measure).unit;
  const axis = niceAxis(
    data.series.flatMap((s) => s.values.filter((v): v is number => v !== null)),
    { zero: unit !== "percent" || view.measure === "growth" },
  );
  const rows = SEASONS.map((season, i) => ({
    season,
    median: data.median[i],
    ...Object.fromEntries(data.series.map((s) => [s.school, s.values[i]])),
  }));

  return (
    <div>
      <Legend highlighted={highlighted} hasOthers={others.length > 0} />
      <AutoSizer height={height}>
        {({ width, height: h }) => {
          const named = width >= 560 && highlighted.length > 0;
          const plot = h - MARGIN.top - MARGIN.bottom - X_AXIS_HEIGHT;
          const y = (v: number) => MARGIN.top + (1 - (v - axis.min) / (axis.max - axis.min || 1)) * plot;
          const last = SEASONS.length - 1;
          const ends = highlighted.filter((s) => s.values[last] !== null);
          const placed = spreadLabels(ends.map((s) => y(s.values[last] as number)), 15, 8, h - X_AXIS_HEIGHT);
          return (
            <LineChart
              width={width}
              height={h}
              data={rows}
              margin={{ ...MARGIN, right: named ? LABEL_ROOM : 16 }}
              onClick={(e) => {
                const season = e?.activeLabel;
                if (typeof season === "string") onSeason?.(season);
              }}
              style={{ cursor: onSeason ? "pointer" : undefined }}
            >
              <CartesianGrid stroke={CHART.grid} vertical={false} />
              <XAxis
                dataKey="season"
                height={X_AXIS_HEIGHT}
                tick={{ fill: CHART.textSecondary, fontSize: 12 }}
                tickLine={false}
                tickMargin={8}
                axisLine={{ stroke: CHART.border }}
                minTickGap={8}
              />
              <YAxis
                domain={[axis.min, axis.max]}
                ticks={axis.ticks}
                tickFormatter={(v: number) => formatTick(v, view)}
                tick={{ fill: CHART.textSecondary, fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                width={56}
              />
              <ReferenceLine x={view.season} stroke={CHART.border} strokeWidth={1.5} />
              <Tooltip
                content={<TrendTooltip view={view} highlighted={highlighted} />}
                cursor={{ stroke: CHART.neutral, strokeDasharray: "3 3" }}
              />
              {others.map((s) => (
                <Line
                  key={s.school}
                  type="linear"
                  dataKey={s.school}
                  stroke={CONTEXT}
                  strokeWidth={1.25}
                  dot={false}
                  activeDot={false}
                  isAnimationActive={false}
                />
              ))}
              <Line
                type="linear"
                dataKey="median"
                stroke={CHART.textSecondary}
                strokeWidth={2}
                strokeDasharray="5 4"
                dot={false}
                activeDot={{ r: 3, fill: CHART.textSecondary, stroke: CHART.surface, strokeWidth: 2 }}
                isAnimationActive={false}
              />
              {highlighted.map((s) => {
                const end = ends.indexOf(s);
                return (
                  <Line
                    key={s.school}
                    type="linear"
                    dataKey={s.school}
                    stroke={s.color}
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: s.color, strokeWidth: 0 }}
                    activeDot={{ r: 5, fill: s.color, stroke: CHART.surface, strokeWidth: 2 }}
                    isAnimationActive={false}
                    label={
                      named && end >= 0
                        ? ({ x, index }: { x?: number | string; index?: number }) =>
                            index === last ? (
                              <text
                                key={s.school}
                                x={Number(x) + 10}
                                y={placed[end]}
                                dy={4}
                                fill={CHART.textPrimary}
                                fontSize={12}
                                fontWeight={600}
                              >
                                {s.school}
                              </text>
                            ) : (
                              <g key={`${s.school}-${index}`} />
                            )
                        : undefined
                    }
                  />
                );
              })}
            </LineChart>
          );
        }}
      </AutoSizer>
    </div>
  );
}

function formatTick(value: number, view: View): string {
  const unit = getMeasure(view.measure).unit;
  if (unit === "percent") return `${Math.round(value * 1000) / 10}%`;
  return unit === "usd" ? formatCompactCurrency(value) : formatNumber(value);
}

function Legend({ highlighted, hasOthers }: { highlighted: Highlighted[]; hasOthers: boolean }) {
  const items = [
    ...highlighted.map((s) => ({ label: s.school, color: s.color, style: "solid" as const, width: 3 })),
    { label: "Conference median", color: CHART.textSecondary, style: "dashed" as const, width: 2 },
    ...(hasOthers ? [{ label: "Other schools", color: CHART.neutral, style: "solid" as const, width: 1.5 }] : []),
  ];
  return (
    <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-secondary">
      {items.map((i) => (
        <li key={i.label} className="inline-flex items-center gap-1.5">
          <span
            aria-hidden
            className="inline-block w-4"
            style={{ borderTop: `${i.width}px ${i.style} ${i.color}` }}
          />
          {i.label}
        </li>
      ))}
    </ul>
  );
}

function TrendTooltip({
  active,
  label,
  payload,
  view,
  highlighted,
}: {
  active?: boolean;
  label?: string | number;
  payload?: { payload: Record<string, number | string | null> }[];
  view: View;
  highlighted: Highlighted[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0].payload;
  const lines = [
    ...highlighted.map((s) => ({ name: s.school, value: row[s.school], color: s.color, dashed: false })),
    { name: "Conference median", value: row.median, color: CHART.textSecondary, dashed: true },
  ];
  return (
    <div className="rounded-lg border border-border bg-surface-2 px-3 py-2 shadow-lg">
      <p className="text-sm font-semibold text-text-primary">{label}</p>
      {lines.map((l) => (
        <p key={l.name} className="flex items-center gap-1.5 text-sm text-text-secondary">
          <span
            aria-hidden
            className="inline-block w-3"
            style={{ borderTop: `2px ${l.dashed ? "dashed" : "solid"} ${l.color}` }}
          />
          <span className="font-bold tabular-nums text-text-primary">
            {typeof l.value === "number" ? formatValue(l.value, view.measure) : "No team"}
          </span>{" "}
          {l.name}
        </p>
      ))}
    </div>
  );
}
