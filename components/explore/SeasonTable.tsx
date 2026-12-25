"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { HIGHLIGHT } from "@/components/charts/palette";
import { formatTableChange, formatValue, getChange, type ViewData } from "@/lib/explore/compute";
import { FIRST_SEASON, SEASONS } from "@/lib/explore/data";
import type { View } from "@/lib/explore/view";
import { cn } from "@/lib/utils";

type Column = "school" | "change" | number;
interface Sort {
  column: Column;
  descending: boolean;
}

/** Every number behind the charts. Click a heading to sort. */
export function SeasonTable({ view, data }: { view: View; data: ViewData }) {
  // Until a heading is clicked, the table follows the season picked above.
  const [clicked, setClicked] = useState<Sort | null>(null);
  const sort: Sort = clicked ?? { column: SEASONS.indexOf(view.season), descending: true };
  const showChange = view.measure !== "growth";

  const rows = data.series
    .map((s) => ({ ...s, change: getChange(s, view.measure) }))
    .sort((a, b) => {
      if (sort.column === "school") {
        return a.school.localeCompare(b.school) * (sort.descending ? -1 : 1);
      }
      const pick = (r: typeof a) => (sort.column === "change" ? r.change : r.values[sort.column as number]);
      const [x, y] = [pick(a), pick(b)];
      if (x === null || y === null) return Number(x === null) - Number(y === null); // blanks last
      return (sort.descending ? y - x : x - y) || a.school.localeCompare(b.school);
    });

  function sortBy(column: Column) {
    setClicked(
      sort.column === column
        ? { column, descending: !sort.descending }
        : { column, descending: column !== "school" },
    );
  }

  const heading = (column: Column, label: string, className?: string) => {
    const active = sort.column === column;
    const Arrow = sort.descending ? ArrowDown : ArrowUp;
    return (
      <th
        key={label}
        scope="col"
        aria-sort={active ? (sort.descending ? "descending" : "ascending") : "none"}
        className={cn("whitespace-nowrap px-3 py-2 font-medium", className)}
      >
        <button
          type="button"
          onClick={() => sortBy(column)}
          className={cn("inline-flex items-center gap-1 hover:text-text-primary", active && "text-accent")}
        >
          {label}
          <Arrow className={cn("h-3 w-3", !active && "opacity-0")} aria-hidden />
        </button>
      </th>
    );
  };

  return (
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="All seasons, by school">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-xs text-muted">
            {heading("school", "School", "sticky left-0 bg-surface text-left")}
            {SEASONS.map((s, i) => heading(i, s, "text-right"))}
            {showChange && heading("change", `Since ${FIRST_SEASON}`, "text-right")}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const slot = view.schools.indexOf(r.school);
            return (
              <tr key={r.school} className="border-b border-border/50 last:border-0">
                <th
                  scope="row"
                  className="sticky left-0 whitespace-nowrap bg-surface px-3 py-2 text-left font-medium text-text-primary"
                >
                  <span className="inline-flex items-center gap-2">
                    <span
                      aria-hidden
                      className="inline-block h-2 w-2 rounded-full"
                      style={{ background: slot >= 0 ? HIGHLIGHT[slot] : "transparent" }}
                    />
                    {r.school}
                  </span>
                </th>
                {r.values.map((v, i) => (
                  <td
                    key={SEASONS[i]}
                    className={cn(
                      "px-3 py-2 text-right tabular-nums",
                      SEASONS[i] === view.season ? "text-text-primary" : "text-text-secondary",
                    )}
                  >
                    {formatValue(v, view.measure)}
                  </td>
                ))}
                {showChange && (
                  <td className="px-3 py-2 text-right tabular-nums text-text-secondary">
                    {formatTableChange(r.change, view.measure)}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr className="border-t border-border text-text-secondary">
            <th scope="row" className="sticky left-0 whitespace-nowrap bg-surface py-2 pl-7 pr-3 text-left font-medium">
              Median
            </th>
            {data.median.map((v, i) => (
              <td key={SEASONS[i]} className="px-3 py-2 text-right tabular-nums">
                {formatValue(v, view.measure)}
              </td>
            ))}
            {showChange && (
              <td className="px-3 py-2 text-right tabular-nums">
                {formatTableChange(getChange({ school: "", values: data.median }, view.measure), view.measure)}
              </td>
            )}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
