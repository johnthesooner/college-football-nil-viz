"use client";

import { CartesianGrid, Line, LineChart, ReferenceLine, Tooltip, XAxis, YAxis } from "recharts";
import { AutoSizer } from "@/components/charts/AutoSizer";
import { CHART, HIGHLIGHT } from "@/components/charts/palette";
import { niceAxis } from "@/lib/explore/scale";
import { EVENTS, type TitleGame } from "@/lib/trends/data";
import { getTitleGames } from "@/lib/trends/compute";

export function formatViewers(viewers: number): string {
  return `${(viewers / 1e6).toFixed(1)}M`;
}

/** One small chart per sport, each on its own scale, because a shared one would flatten three of them. */
export function ViewerCharts() {
  return (
    <div className="grid gap-x-8 gap-y-8 md:grid-cols-2 lg:grid-cols-3">
      {EVENTS.map((e) => {
        const games = getTitleGames(e.sport);
        const found = games.filter((g) => g.viewers !== null);
        const [first, last] = [found[0], found[found.length - 1]];
        return (
          <figure key={e.sport} className="min-w-0">
            <figcaption>
              <h3 className="text-sm font-semibold text-text-primary">{e.label}</h3>
              <p className="text-xs leading-relaxed text-muted">{e.event}</p>
              <p className="mt-1 text-sm text-text-secondary">
                <strong className="tabular-nums text-text-primary">{formatViewers(first.viewers as number)}</strong> in {first.year},{" "}
                <strong className="tabular-nums text-text-primary">{formatViewers(last.viewers as number)}</strong> in {last.year}
              </p>
            </figcaption>
            <ViewerChart games={games} label={`${e.label}, viewers by year. The table below holds every figure.`} />
          </figure>
        );
      })}
      <div className="self-center rounded-lg border border-border bg-background p-4 text-sm leading-relaxed text-text-secondary">
        <p>
          <strong className="text-text-primary">Each chart has its own scale.</strong> The dashed lines mark when
          Nielsen changed who it counts, in late 2020 and in 2025. Part of any rise across those lines comes from the
          counting.
        </p>
      </div>
    </div>
  );
}

function ViewerChart({ games, label }: { games: TitleGame[]; label: string }) {
  const axis = niceAxis(games.flatMap((g) => (g.viewers === null ? [] : [g.viewers])), { count: 3 });
  return (
    <div role="img" aria-label={label} className="mt-2">
      <AutoSizer height={180}>
        {({ width, height }) => (
          <LineChart width={width} height={height} data={games} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid stroke={CHART.grid} vertical={false} />
            <XAxis
              type="number"
              dataKey="year"
              domain={[2000, 2026]}
              ticks={[2000, 2005, 2010, 2015, 2020, 2025]}
              tick={{ fill: CHART.textSecondary, fontSize: 11 }}
              tickLine={false}
              axisLine={{ stroke: CHART.border }}
            />
            <YAxis
              domain={[axis.min, axis.max]}
              ticks={axis.ticks}
              tickFormatter={(v: number) => `${Number((v / 1e6).toFixed(1))}M`}
              tick={{ fill: CHART.textSecondary, fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              width={40}
            />
            <ReferenceLine x={2020.5} stroke={CHART.muted} strokeDasharray="3 3" />
            <ReferenceLine x={games[0].sport === "football-men" ? 2025.5 : 2024.5} stroke={CHART.muted} strokeDasharray="3 3" />
            <Tooltip content={<ViewerTooltip />} cursor={{ stroke: CHART.neutral, strokeDasharray: "3 3" }} />
            <Line
              type="linear"
              dataKey="viewers"
              stroke={HIGHLIGHT[0]}
              strokeWidth={2}
              dot={{ r: 2.5, fill: HIGHLIGHT[0], strokeWidth: 0 }}
              activeDot={{ r: 5, fill: HIGHLIGHT[0], stroke: CHART.surface, strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </LineChart>
        )}
      </AutoSizer>
    </div>
  );
}

function ViewerTooltip({ active, payload }: { active?: boolean; payload?: { payload: TitleGame }[] }) {
  const game = payload?.[0]?.payload;
  if (!active || !game) return null;
  return (
    <div className="max-w-64 rounded-lg border border-border bg-surface-2 px-3 py-2 shadow-lg">
      <p className="text-sm font-semibold text-text-primary">{game.year}</p>
      <p className="text-sm text-text-secondary">
        <span className="font-bold tabular-nums text-text-primary">
          {game.viewers === null ? "No figure" : formatViewers(game.viewers)}
        </span>{" "}
        {game.network}
      </p>
      <p className="mt-1 text-xs text-muted">{game.note ?? `Source: ${game.source_name}`}</p>
    </div>
  );
}
