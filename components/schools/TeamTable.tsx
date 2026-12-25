"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp } from "lucide-react";
import { ChartLegend } from "@/components/charts/ChartLegend";
import { CHART, HIGHLIGHT } from "@/components/charts/palette";
import { formatChange, formatDollars, ordinal } from "@/lib/explore/compute";
import { FIRST_SEASON, LATEST_SEASON } from "@/lib/explore/data";
import { exploreHref, type SchoolTeam } from "@/lib/schools/school";
import { cn } from "@/lib/utils";

type Column = "team" | "spending" | "ratio" | "rank" | "growth" | "finish";

const VALUE: Record<Exclude<Column, "team">, (t: SchoolTeam) => number | null> = {
  spending: (t) => t.spending.value,
  ratio: (t) => t.ratio,
  // First of 16 beats first of 2, and sorts above it.
  rank: (t) => 1 - (t.spending.rank - 0.5) / t.spending.of,
  growth: (t) => t.growth?.value ?? null,
  finish: (t) => t.points_change,
};

/** Every team at the school, with its budget set against the same team elsewhere. */
export function TeamTable({ school, teams }: { school: string; teams: SchoolTeam[] }) {
  const [sort, setSort] = useState<{ column: Column; descending: boolean }>({ column: "spending", descending: true });
  const rows = [...teams].sort((a, b) => {
    const direction = sort.descending ? -1 : 1;
    if (sort.column === "team") return direction * a.label.localeCompare(b.label);
    const [x, y] = [VALUE[sort.column](a), VALUE[sort.column](b)];
    if (x === null || y === null) return Number(x === null) - Number(y === null); // blanks last
    return direction * (x - y) || a.label.localeCompare(b.label);
  });

  const heading = (column: Column, label: string, className: string) => {
    const active = sort.column === column;
    const Arrow = sort.descending ? ArrowDown : ArrowUp;
    return (
      <th
        scope="col"
        aria-sort={active ? (sort.descending ? "descending" : "ascending") : "none"}
        className={cn("whitespace-nowrap px-3 py-2 font-medium", className)}
      >
        <button
          type="button"
          onClick={() =>
            setSort({ column, descending: active ? !sort.descending : column !== "team" })
          }
          className={cn(
            "inline-flex min-h-6 items-center gap-1 hover:text-text-primary",
            // The arrow goes on the inside, so the heading lines up with its numbers.
            className.includes("text-right") && "flex-row-reverse",
            active && "text-accent",
          )}
        >
          {label}
          <Arrow className={cn("h-3 w-3", !active && "opacity-0")} aria-hidden />
        </button>
      </th>
    );
  };

  return (
    <>
      <ChartLegend
        items={[
          { color: HIGHLIGHT[0], label: school },
          { color: CHART.neutral, label: "Other SEC schools" },
          { color: CHART.textSecondary, label: "SEC median", line: "solid" },
        ]}
      />
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={`Every ${school} team`}>
        <table className="w-full min-w-[60rem] text-sm">
          <thead>
            <tr className="border-b border-border text-xs text-muted">
              {heading("team", "Team", "sticky left-0 z-10 bg-surface text-left")}
              {heading("spending", `Budget, ${LATEST_SEASON}`, "text-right")}
              {heading("rank", "Rank", "text-right")}
              {heading("ratio", "Against the SEC median", "pl-6 text-left")}
              {heading("growth", `Since ${FIRST_SEASON}`, "text-right")}
              {heading("finish", "Change in finish", "text-right")}
            </tr>
          </thead>
          <tbody>
            {rows.map((t) => (
              <tr key={t.sport} className="border-b border-border/50 last:border-0">
                <th
                  scope="row"
                  className="sticky left-0 z-10 max-w-32 bg-surface px-3 py-1.5 text-left font-medium sm:max-w-none"
                >
                  <Link
                    href={exploreHref(school, t.sport)}
                    className="inline-flex min-h-6 items-center text-text-primary underline decoration-border underline-offset-4 hover:text-accent"
                  >
                    {t.label}
                  </Link>
                </th>
                <td className="px-3 py-1.5 text-right tabular-nums text-text-primary">{formatDollars(t.spending.value)}</td>
                <td className="whitespace-nowrap px-3 py-1.5 text-right tabular-nums text-text-secondary">
                  {t.spending.of === 1 ? "Only one" : `${ordinal(t.spending.rank)} of ${t.spending.of}`}
                </td>
                <td className="py-1.5 pl-6 pr-3">
                  <Strip school={school} team={t} />
                </td>
                <td className="px-3 py-1.5 text-right tabular-nums text-text-secondary">
                  {t.growth ? formatChange(t.growth.value) : "New"}
                </td>
                <td className="px-3 py-1.5 text-right tabular-nums text-text-secondary">
                  {t.points_change === null ? "–" : formatPointsChange(t.points_change)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function formatPointsChange(points: number): string {
  const whole = Math.round(points);
  return `${whole > 0 ? "+" : whole < 0 ? "-" : ""}${Math.abs(whole)}`;
}

const STRIP = { width: 280, height: 24, pad: 7, most: 3.25 };
const x = (ratio: number) => STRIP.pad + (Math.min(ratio, STRIP.most) / STRIP.most) * (STRIP.width - STRIP.pad * 2);

/** One dot per school. The same scale on every row and every page, so rows can be compared. */
function Strip({ school, team }: { school: string; team: SchoolTeam }) {
  const middle = STRIP.height / 2;
  const times = `${team.ratio.toFixed(team.ratio < 0.995 ? 2 : 1)}x`;
  if (team.spending.of === 1) return <span className="text-xs text-muted">No other school has this team</span>;
  return (
    <span className="flex items-center gap-2">
      <svg width={STRIP.width} height={STRIP.height} className="shrink-0" role="img" aria-label={`${times} the SEC median`}>
        <line x1={STRIP.pad} x2={STRIP.width - STRIP.pad} y1={middle} y2={middle} stroke={CHART.grid} />
        <line x1={x(1)} x2={x(1)} y1={3} y2={STRIP.height - 3} stroke={CHART.textSecondary} />
        {[...team.field]
          .sort((a, b) => Number(a.school === school) - Number(b.school === school)) // this school on top
          .map((f) => {
            const own = f.school === school;
            return (
              <g key={f.school}>
                <circle
                  cx={x(f.ratio)}
                  cy={middle}
                  r={own ? 5.5 : 4}
                  fill={own ? HIGHLIGHT[0] : CHART.neutral}
                  fillOpacity={own ? 1 : 0.65}
                  stroke={CHART.surface}
                  strokeWidth={own ? 1.5 : 1}
                />
                <circle cx={x(f.ratio)} cy={middle} r={8} fill="transparent">
                  <title>{`${f.school}: ${formatDollars(f.ratio * team.spending.median)}`}</title>
                </circle>
              </g>
            );
          })}
      </svg>
      <span className="text-xs tabular-nums text-text-secondary">{times}</span>
    </span>
  );
}
