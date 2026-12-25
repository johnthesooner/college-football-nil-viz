"use client";

import { useState } from "react";
import { CartesianGrid, ReferenceLine, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from "recharts";
import { AutoSizer } from "@/components/charts/AutoSizer";
import { ChartLegend } from "@/components/charts/ChartLegend";
import { CHART, HIGHLIGHT } from "@/components/charts/palette";
import { Select } from "@/components/filters/Select";
import { BUDGET_TEAMS, TESTED_SPORTS, type BudgetTeam } from "@/lib/data/budgetTest";
import { formatChange, ordinal } from "@/lib/explore/compute";
import { getSportLabel } from "@/lib/explore/view";
import { joinWords, lowerFirst } from "@/lib/utils";

const ALL = "all";
const SCHOOLS = [...new Set(BUDGET_TEAMS.map((t) => t.school))].sort((a, b) => a.localeCompare(b));

/** One dot per team: how fast its budget grew against how much its finish improved, both ranked in its sport. */
export function TeamScatter() {
  const [sport, setSport] = useState(ALL);
  const [school, setSchool] = useState(ALL);

  const inSport = BUDGET_TEAMS.filter((t) => sport === ALL || t.sport === sport);
  const picked = inSport.filter((t) => t.school === school);
  const others = inSport.filter((t) => t.school !== school && !t.is_oklahoma);
  const tested = inSport.filter((t) => !t.is_oklahoma);
  const table = [...others, ...picked].sort((a, b) => b.budget_rank - a.budget_rank || a.school.localeCompare(b.school));

  return (
    <div>
      <div className="mb-4 grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-xs font-medium text-muted">
          Sport
          <Select
            value={sport}
            onChange={setSport}
            options={[
              { value: ALL, label: "All 16 sports" },
              ...TESTED_SPORTS.map((s) => ({ value: s.key, label: s.label })),
            ]}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-xs font-medium text-muted">
          Highlight a school
          <Select
            value={school}
            onChange={setSchool}
            options={[
              { value: ALL, label: "None" },
              ...SCHOOLS.map((s) => ({
                value: s,
                label: s === "Oklahoma" ? "Oklahoma (not in the main test)" : s,
              })),
            ]}
          />
        </label>
      </div>

      <ChartLegend
        items={[
          { color: CHART.neutral, label: school === ALL ? "One team" : "Other teams" },
          ...(school === ALL ? [] : [{ color: HIGHLIGHT[1], label: school }]),
        ]}
      />
      <AutoSizer height={400}>
        {({ width, height }) => (
          <ScatterChart width={width} height={height} margin={{ top: 8, right: 16, bottom: 24, left: 8 }}>
            <CartesianGrid stroke={CHART.grid} />
            <XAxis
              type="number"
              dataKey="budget_rank"
              domain={[-0.03, 1.03]}
              ticks={[0, 0.5, 1]}
              tickFormatter={(v: number) => (v === 0 ? "Slowest" : v === 1 ? "Fastest" : "Middle")}
              tick={{ fill: CHART.textSecondary, fontSize: 12 }}
              tickLine={false}
              axisLine={{ stroke: CHART.border }}
              label={{ value: "Budget growth in its sport", position: "bottom", fill: CHART.muted, fontSize: 12 }}
            />
            <YAxis
              type="number"
              dataKey="finish_rank"
              domain={[-0.03, 1.03]}
              ticks={[0, 0.5, 1]}
              tickFormatter={(v: number) => (v === 0 ? "Fell most" : v === 1 ? "Rose most" : "Middle")}
              tick={{ fill: CHART.textSecondary, fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              width={72}
            />
            <ReferenceLine x={0.5} stroke={CHART.border} />
            <ReferenceLine y={0.5} stroke={CHART.border} />
            <Tooltip content={<TeamTooltip />} cursor={false} />
            <Scatter
              data={others}
              fill={CHART.muted}
              fillOpacity={school === ALL ? 0.6 : 0.3}
              stroke={CHART.surface}
              isAnimationActive={false}
            />
            <Scatter data={picked} fill={HIGHLIGHT[1]} stroke={CHART.surface} strokeWidth={1.5} isAnimationActive={false} />
          </ScatterChart>
        )}
      </AutoSizer>

      <p className="mt-3 text-sm leading-relaxed text-text-secondary" aria-live="polite">
        {summarize(tested, picked, sport, school)}
      </p>

      <details className="mt-3 text-sm text-text-secondary">
        <summary className="cursor-pointer font-medium text-accent">Show these teams in a table</summary>
        <div className="mt-2 max-h-96 overflow-auto" tabIndex={0} role="region" aria-label="Teams in the chart">
          <table className="w-full min-w-[34rem] text-left text-sm">
            <thead className="sticky top-0 bg-surface">
              <tr className="border-b border-border text-xs text-muted">
                <th scope="col" className="py-2 pr-4 font-medium">School</th>
                <th scope="col" className="py-2 pr-4 font-medium">Team</th>
                <th scope="col" className="py-2 pr-4 text-right font-medium">Budget growth</th>
                <th scope="col" className="py-2 pr-4 text-right font-medium">Change in points</th>
              </tr>
            </thead>
            <tbody>
              {table.map((t) => (
                <tr key={`${t.school}-${t.sport}`} className="border-b border-border/60 last:border-0">
                  <th scope="row" className="py-1.5 pr-4 font-medium text-text-primary">{t.school}</th>
                  <td className="py-1.5 pr-4">{getSportLabel(t.sport)}</td>
                  <td className="py-1.5 pr-4 text-right tabular-nums">{formatChange(t.budget_growth)}</td>
                  <td className="py-1.5 pr-4 text-right tabular-nums">{formatPoints(t.points_change)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

function formatPoints(change: number): string {
  return `${change > 0 ? "+" : ""}${change.toFixed(1)}`;
}

function summarize(tested: BudgetTeam[], picked: BudgetTeam[], sport: string, school: string): string {
  const fast = tested.filter((t) => t.budget_rank > 0.5);
  const slow = tested.filter((t) => t.budget_rank < 0.5);
  const improved = (teams: BudgetTeam[]) => teams.filter((t) => t.finish_rank > 0.5).length;
  const base = `${improved(fast)} of ${fast.length} teams with faster-growing budgets beat their sport's middle for change in finish, against ${improved(slow)} of ${slow.length} with slower ones.`;
  if (sport !== ALL) return `${base} One sport has too few teams to judge on its own.`;
  if (school === ALL) return base;
  const best = [...picked].sort((a, b) => b.points_change - a.points_change)[0];
  const above = picked.filter((t) => t.budget_rank > 0.5).length;
  return `${school}: ${above} of ${picked.length} teams had faster-growing budgets than their sport's middle. Its biggest gain was in ${joinWords([lowerFirst(getSportLabel(best.sport))])} (${formatPoints(best.points_change)} points).`;
}

function TeamTooltip({ active, payload }: { active?: boolean; payload?: { payload: BudgetTeam }[] }) {
  if (!active || !payload || payload.length === 0) return null;
  const t = payload[0].payload;
  const size = BUDGET_TEAMS.filter((x) => x.sport === t.sport && (!x.is_oklahoma || t.is_oklahoma));
  const place = 1 + size.filter((x) => x.budget_growth > t.budget_growth).length;
  return (
    <div className="rounded-lg border border-border bg-surface-2 px-3 py-2 shadow-lg">
      <p className="text-sm font-semibold text-text-primary">
        {t.school}, {lowerFirst(getSportLabel(t.sport))}
      </p>
      <p className="text-sm text-text-secondary">
        Budget <span className="font-bold text-text-primary">{formatChange(t.budget_growth)}</span>, {ordinal(place)} of{" "}
        {size.length}
      </p>
      <p className="text-sm text-text-secondary">
        Finish <span className="font-bold text-text-primary">{formatPoints(t.points_change)}</span> points
      </p>
    </div>
  );
}
