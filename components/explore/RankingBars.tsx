"use client";

import { CHART, HIGHLIGHT } from "@/components/charts/palette";
import { formatValue, type RankedSchool } from "@/lib/explore/compute";
import { cn } from "@/lib/utils";
import { MAX_SCHOOLS, type View } from "@/lib/explore/view";

interface RankingBarsProps {
  view: View;
  ranked: RankedSchool[];
  median: number | null;
  onToggle?: (school: string) => void;
}

/** One bar per school for the season, highest first. Each row is a button that highlights the school. */
export function RankingBars({ view, ranked, median, onToggle }: RankingBarsProps) {
  const low = Math.min(0, ...ranked.map((r) => r.value));
  const high = Math.max(0, ...ranked.map((r) => r.value));
  const span = high - low || 1;
  const at = (v: number) => ((v - low) / span) * 100;
  const full = view.schools.filter(Boolean).length >= MAX_SCHOOLS;

  return (
    <div>
      <p className="mb-2 flex items-center gap-1.5 text-xs text-text-secondary">
        <span
          aria-hidden
          className="inline-block h-3 w-0.5"
          style={{ background: CHART.textSecondary }}
        />
        Conference median{median !== null && `: ${formatValue(median, view.measure)}`}
      </p>
      <ol className="flex flex-col">
        {ranked.map((r) => {
          const slot = view.schools.indexOf(r.school);
          const picked = slot >= 0;
          return (
            <li key={r.school}>
              <button
                type="button"
                aria-pressed={picked}
                disabled={!picked && full}
                onClick={() => onToggle?.(r.school)}
                className="group grid w-full grid-cols-[1.25rem_6.75rem_1fr_3.5rem] items-center gap-2 rounded px-1 text-left enabled:hover:bg-surface-2 disabled:cursor-not-allowed"
              >
                <span className="text-right text-xs tabular-nums text-muted">{r.rank}</span>
                <span
                  className={cn(
                    "truncate text-xs",
                    picked ? "font-semibold text-text-primary" : "text-text-secondary",
                  )}
                >
                  {r.school}
                </span>
                <span className="relative block h-6" aria-hidden>
                  <span
                    className={cn("absolute inset-y-1", r.value < 0 ? "rounded-l" : "rounded-r")}
                    style={{
                      left: `${at(Math.min(0, r.value))}%`,
                      width: `${(Math.abs(r.value) / span) * 100}%`,
                      minWidth: r.value === 0 ? 0 : 2,
                      background: picked ? HIGHLIGHT[slot] : CHART.neutral,
                    }}
                  />
                  {median !== null && (
                    <span
                      className="absolute inset-y-0 w-0.5"
                      style={{ left: `${at(median)}%`, background: CHART.textSecondary }}
                    />
                  )}
                </span>
                <span
                  className={cn(
                    "text-right text-xs tabular-nums",
                    picked ? "font-semibold text-text-primary" : "text-text-secondary",
                  )}
                >
                  {formatValue(r.value, view.measure)}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
