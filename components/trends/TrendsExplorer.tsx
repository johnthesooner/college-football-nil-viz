"use client";

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { Download, Info } from "lucide-react";
import { ChartFrame } from "@/components/charts/ChartFrame";
import { FilterBar, FilterGroup } from "@/components/filters/FilterBar";
import { Select } from "@/components/filters/Select";
import { LongTrendChart } from "@/components/trends/LongTrendChart";
import { Card } from "@/components/ui/Card";
import { CopyButton } from "@/components/ui/CopyButton";
import { SourceLink } from "@/components/ui/SourceLink";
import { describeTrend, getMatchingShare, getTrendData, toTrendCsv } from "@/lib/trends/compute";
import { ALL_TEAMS, DEPARTMENT, TRENDS, TREND_SCHOOLS, TREND_SEASONS, type Money } from "@/lib/trends/data";
import { DEFAULT_TREND_VIEW, getTeamLabel, parseTrendView, serializeTrendView, type TrendView } from "@/lib/trends/view";
import { formatMillions, formatPercent } from "@/lib/utils";

const TEAMS = [
  { value: ALL_TEAMS, label: "All teams together" },
  { value: DEPARTMENT, label: "Whole department, with shared costs" },
  ...TRENDS.sports.map((s) => ({ value: s.key, label: s.label, group: "One sport" })),
];

/** Spending or revenue since 2000-01. The page address holds the whole view. */
export function TrendsExplorer() {
  const query = useSearchParams().toString();
  const view = useMemo(() => parseTrendView(new URLSearchParams(query)), [query]);
  const data = useMemo(() => getTrendData(view), [view]);
  const matching = getMatchingShare(view.team);
  const title = `${getTeamLabel(view.team)}: average ${view.money} ${view.team === ALL_TEAMS || view.team === DEPARTMENT ? "per school" : "per team"}`;
  const notes = getNotes(view, matching, data.school === null);

  function update(change: Partial<TrendView>) {
    const next = serializeTrendView({ ...view, ...change });
    window.history.replaceState(null, "", next ? `?${next}` : window.location.pathname);
  }

  function downloadCsv() {
    const url = URL.createObjectURL(new Blob([toTrendCsv(view, data)], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `sec-since-2000-${view.team}-${view.money}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-col gap-6">
      <FilterBar onReset={() => update(DEFAULT_TREND_VIEW)} active={serializeTrendView(view) !== ""}>
        <FilterGroup label="Team">
          <Select ariaLabel="Team" value={view.team} onChange={(team) => update({ team })} options={TEAMS} />
        </FilterGroup>
        <FilterGroup label="Measure">
          <Select
            ariaLabel="Measure"
            value={view.money}
            onChange={(money) => update({ money: money as Money })}
            options={[
              { value: "spending", label: "Spending" },
              { value: "revenue", label: "Revenue" },
            ]}
          />
        </FilterGroup>
        <FilterGroup label="Add a school">
          <Select
            ariaLabel="Add a school"
            value={view.school ?? ""}
            onChange={(school) => update({ school: school || null })}
            options={[{ value: "", label: "None" }, ...TREND_SCHOOLS.map((s) => ({ value: s, label: s }))]}
          />
        </FilterGroup>
        <FilterGroup label="Dollars">
          <label className="inline-flex cursor-pointer items-center gap-2 py-1.5 text-sm text-text-primary">
            <input
              type="checkbox"
              className="h-4 w-4 accent-accent"
              checked={view.real}
              onChange={(e) => update({ real: e.target.checked })}
            />
            Adjust for inflation
          </label>
        </FilterGroup>
      </FilterBar>

      <div aria-live="polite">
        <p className="max-w-4xl text-lg leading-relaxed text-text-primary">{describeTrend(view, data)}</p>
        {notes.map((note) => (
          <p key={note} className="mt-2 flex max-w-4xl gap-2 text-sm leading-relaxed text-text-secondary">
            <Info className="mt-1 h-3.5 w-3.5 shrink-0 text-info" aria-hidden />
            {note}
          </p>
        ))}
      </div>

      <Card
        title={title}
        subtitle={view.real ? "In 2024-25 dollars" : "Not adjusted for inflation"}
        className="min-w-0"
        action={
          <div className="flex flex-wrap justify-end gap-2">
            <CopyButton label="Copy link to this view" getText={() => window.location.href} />
            <button
              type="button"
              onClick={downloadCsv}
              className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:bg-surface-2 hover:text-text-primary"
            >
              <Download className="h-3.5 w-3.5" aria-hidden />
              Download CSV
            </button>
          </div>
        }
      >
        <ChartFrame label="the trend chart" height={430}>
          <LongTrendChart data={data} school={view.school} title={title} />
        </ChartFrame>
        <ol className="mt-4 grid gap-x-8 gap-y-1 text-sm text-text-secondary md:grid-cols-2">
          {TRENDS.events.map((e, i) => (
            <li key={e.season} className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-semibold tabular-nums text-text-primary">
                {i + 1}. {e.season}
              </span>
              {e.text}
              <SourceLink url={e.source_url} name={e.source_name} />
            </li>
          ))}
        </ol>
        <details className="mt-4 border-t border-border pt-4 text-sm">
          <summary className="cursor-pointer font-medium text-text-primary">See every season as a table</summary>
          <div className="relative mt-3 overflow-x-auto" tabIndex={0} role="region" aria-label="Every season">
            <table className="w-full min-w-md text-right tabular-nums">
              <thead className="text-xs text-muted">
                <tr>
                  <th scope="col" className="py-1.5 pr-3 text-left font-medium">Season</th>
                  <th scope="col" className="py-1.5 pl-3 font-medium">SEC average</th>
                  {data.others && <th scope="col" className="py-1.5 pl-3 font-medium">Other top-division average</th>}
                  {data.school && <th scope="col" className="py-1.5 pl-3 font-medium">{view.school}</th>}
                </tr>
              </thead>
              <tbody className="text-text-secondary">
                {TREND_SEASONS.map((season, i) => (
                  <tr key={season} className="border-t border-border/60">
                    <th scope="row" className="py-1.5 pr-3 text-left font-normal">{season}</th>
                    {[data.sec, data.others, data.school].map(
                      (line, k) => line && <td key={k} className="py-1.5 pl-3">{line[i] === null ? "No figure" : formatMillions(line[i] as number)}</td>,
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </Card>
    </div>
  );
}

function getNotes(view: TrendView, matching: number | null, noSchool: boolean): string[] {
  const notes = [];
  if (view.money === "revenue" && matching !== null && matching > 0) {
    notes.push(
      `In 2024-25, ${formatPercent(matching)} of these SEC teams reported revenue equal to spending, to the dollar. That usually means the school filled the gap with its own money, so don't read this as what the sport earns.`,
    );
  } else if (view.money === "revenue") {
    notes.push("Revenue includes money from the university and from donors, not only what the teams sold.");
  }
  if (view.team === DEPARTMENT) {
    notes.push("This adds costs and revenue that schools don't assign to any team. Usable figures start in 2003-04, and the other schools' totals aren't included here.");
  }
  if (view.school && noSchool) notes.push(`${view.school} has no figures for this choice.`);
  return notes;
}
