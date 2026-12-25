"use client";

import { useState } from "react";
import { CartesianGrid, Line, LineChart, ReferenceArea, Tooltip, XAxis, YAxis } from "recharts";
import { AutoSizer } from "@/components/charts/AutoSizer";
import { ChartLegend } from "@/components/charts/ChartLegend";
import { CHART, HIGHLIGHT } from "@/components/charts/palette";
import { FilterGroup } from "@/components/filters/FilterBar";
import { Select } from "@/components/filters/Select";
import { niceAxis } from "@/lib/explore/scale";
import { HORIZONS, PAST_TESTS, SERIES } from "@/lib/forecast/data";
import { getGroupLine } from "@/lib/trends/compute";
import { TREND_SEASONS } from "@/lib/trends/data";
import { formatCompactCurrency, formatMillions } from "@/lib/utils";

const endYear = (season: string) => Number(season.slice(0, 4)) + 1;
const toSeason = (year: number) => `${year - 1}-${String(year).slice(2)}`;

/** Real figures against the ranges the method would have given beforehand. */
export function PastTestChart() {
  const [id, setId] = useState("0");
  const [horizon, setHorizon] = useState(3);
  const series = SERIES[Number(id)];
  const line = getGroupLine("SEC", series.key, series.money, true) ?? [];
  const tests = PAST_TESTS.filter((t) => t.key === series.key && t.money === series.money && t.horizon === horizon);
  const data = TREND_SEASONS.map((season, i) => ({ year: endYear(season), actual: line[i] })).filter((d) => d.actual !== null);
  const axis = niceAxis([...data.map((d) => d.actual as number), ...tests.flatMap((t) => [t.low, t.high])]);
  const inside = tests.filter((t) => t.inside).length;

  return (
    <div>
      <div className="mb-4 grid gap-4 sm:grid-cols-2 lg:max-w-2xl">
        <FilterGroup label="Figure">
          <Select ariaLabel="Figure" value={id} onChange={setId} options={SERIES.map((s, i) => ({ value: String(i), label: s.label }))} />
        </FilterGroup>
        <FilterGroup label="Forecast made">
          <Select
            ariaLabel="Forecast made"
            value={String(horizon)}
            onChange={(v) => setHorizon(Number(v))}
            options={HORIZONS.map((h) => ({ value: String(h), label: h === 1 ? "1 year before" : `${h} years before` }))}
          />
        </FilterGroup>
      </div>
      <p aria-live="polite" className="mb-3 text-sm text-text-secondary">
        Here the real figure landed inside the range{" "}
        <strong className="text-text-primary">
          {inside} of {tests.length} times
        </strong>
        .
      </p>
      <div role="img" aria-label={`${series.label}: real figures and the ranges forecast ${horizon} years before. ${inside} of ${tests.length} landed inside.`}>
        <ChartLegend
          items={[
            { label: "Real figure", color: HIGHLIGHT[0], line: "solid" },
            { label: "Range, and the figure landed inside", color: CHART.neutral },
            { label: "Range, and it missed", color: HIGHLIGHT[1] },
          ]}
        />
        <AutoSizer height={320}>
          {({ width, height }) => (
            <LineChart width={width} height={height} data={data} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
              <CartesianGrid stroke={CHART.grid} vertical={false} />
              <XAxis
                type="number"
                dataKey="year"
                domain={[data[0].year - 0.5, 2025.5]}
                ticks={[2005, 2010, 2015, 2020, 2025]}
                tickFormatter={toSeason}
                tick={{ fill: CHART.textSecondary, fontSize: 12 }}
                tickLine={false}
                axisLine={{ stroke: CHART.border }}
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
              {tests.map((t) => (
                <ReferenceArea
                  key={t.origin}
                  x1={t.origin + horizon - 0.3}
                  x2={t.origin + horizon + 0.3}
                  y1={t.low}
                  y2={t.high}
                  fill={t.inside ? CHART.neutral : HIGHLIGHT[1]}
                  fillOpacity={t.inside ? 0.45 : 0.6}
                  stroke="none"
                />
              ))}
              <Tooltip
                cursor={{ stroke: CHART.neutral, strokeDasharray: "3 3" }}
                content={({ active, payload }) => {
                  const row = payload?.[0]?.payload as { year: number; actual: number } | undefined;
                  if (!active || !row) return null;
                  const test = tests.find((t) => t.origin + horizon === row.year);
                  return (
                    <div className="rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm text-text-secondary shadow-lg">
                      <p className="font-semibold text-text-primary">{toSeason(row.year)}</p>
                      <p>
                        <span className="font-bold tabular-nums text-text-primary">{formatMillions(row.actual)}</span> real figure
                      </p>
                      {test && (
                        <p className="tabular-nums">
                          {formatMillions(test.low)} to {formatMillions(test.high)} range{test.inside ? "" : ", missed"}
                        </p>
                      )}
                    </div>
                  );
                }}
              />
              <Line
                type="linear"
                dataKey="actual"
                stroke={HIGHLIGHT[0]}
                strokeWidth={2.5}
                dot={{ r: 3, fill: HIGHLIGHT[0], strokeWidth: 0 }}
                isAnimationActive={false}
              />
            </LineChart>
          )}
        </AutoSizer>
      </div>
    </div>
  );
}
