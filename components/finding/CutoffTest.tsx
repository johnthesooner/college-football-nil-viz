"use client";

import { useState } from "react";
import { Check, RotateCcw, X } from "lucide-react";
import { getLatestJumpers, JUMP_TEST_ROWS, JUMP_YEARS, PRESET_ROW } from "@/lib/data/costLines";
import { cn, joinWords } from "@/lib/utils";

const percent = (cutoff: number) => `${Number((cutoff * 100).toFixed(1))}%`;

/** Move the cutoff and see whether the pattern still holds. The 5% rule was set first. */
export function CutoffTest({ tested, ratioNeeded }: { tested: number; ratioNeeded: number }) {
  const [index, setIndex] = useState(PRESET_ROW);
  const row = JUMP_TEST_ROWS[index];
  const preset = index === PRESET_ROW;
  const latest = JUMP_YEARS.length - 1;
  const names = getLatestJumpers(row.cutoff);
  const holds = JUMP_TEST_ROWS.filter((r) => r.pattern_holds).length;

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div>
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor="cutoff" className="text-sm font-semibold text-text-primary">
            A rise counts as a jump at <span className="tabular-nums text-accent">{percent(row.cutoff)}</span>{" "}
            of last year&apos;s spending
          </label>
          <button
            type="button"
            onClick={() => setIndex(PRESET_ROW)}
            disabled={preset}
            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border px-2 py-1 text-xs font-medium text-text-secondary transition-colors enabled:hover:bg-surface-2 disabled:opacity-40"
          >
            <RotateCcw className="h-3 w-3" aria-hidden />
            Back to 5%
          </button>
        </div>
        <input
          id="cutoff"
          type="range"
          min={0}
          max={JUMP_TEST_ROWS.length - 1}
          step={1}
          value={index}
          aria-valuetext={`${percent(row.cutoff)}, ${row.pattern_holds ? "pattern holds" : "pattern does not hold"}`}
          onChange={(e) => setIndex(Number(e.target.value))}
          className="mt-3 block w-full cursor-pointer accent-accent"
        />
        {/* Padding matches half a slider thumb, so each cell sits under its stop. */}
        <div className="mt-2 flex gap-px" aria-hidden>
          {JUMP_TEST_ROWS.map((r, i) => (
            <span
              key={r.cutoff}
              className={cn(
                "h-3 flex-1 rounded-sm",
                r.pattern_holds ? "bg-success" : "bg-border",
                i === index && "ring-2 ring-text-primary",
              )}
            />
          ))}
        </div>
        <div className="relative mt-1 h-4 text-xs text-muted" aria-hidden>
          <span className="absolute left-0">2%</span>
          <span
            className="absolute -translate-x-1/2 whitespace-nowrap text-accent"
            style={{ left: `${((PRESET_ROW + 0.5) / JUMP_TEST_ROWS.length) * 100}%` }}
          >
            5%, set in advance
          </span>
          <span className="absolute right-0">12%</span>
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-secondary">
          <li className="inline-flex items-center gap-1.5">
            <span aria-hidden className="h-2.5 w-2.5 rounded-sm bg-success" />
            Pattern holds ({holds} of {JUMP_TEST_ROWS.length} cutoffs)
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span aria-hidden className="h-2.5 w-2.5 rounded-sm bg-border" />
            Does not hold
          </li>
        </ul>
      </div>

      <div aria-live="polite">
        <p
          className={cn(
            "flex items-center gap-2 text-sm font-semibold",
            row.pattern_holds ? "text-success" : "text-text-primary",
          )}
        >
          {row.pattern_holds ? <Check className="h-4 w-4" aria-hidden /> : <X className="h-4 w-4" aria-hidden />}
          {row.pattern_holds ? "The pattern holds" : "The pattern does not hold"}
          {!preset && <span className="font-normal text-muted">(not the rule we set)</span>}
        </p>
        <p className="mt-1 text-sm leading-relaxed text-text-secondary">
          {row.ratio === null
            ? "No school jumped in the two years before, so there is nothing to compare 2025 with."
            : `Jumps were ${Number(row.ratio.toFixed(1))} times as common in 2025 as in the two years before. The rule asks for at least ${ratioNeeded}.`}
        </p>
        <table className="mt-4 w-full text-sm">
          <caption className="mb-2 text-left text-xs text-muted">
            Schools with a jump, out of {tested}, by fiscal year
          </caption>
          <thead>
            <tr>
              {JUMP_YEARS.map((y) => (
                <th key={y} scope="col" className="pb-1 text-center text-xs font-medium text-muted">
                  {y}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              {row.jumps.map((n, i) => (
                <td key={JUMP_YEARS[i]} className="px-1 align-bottom">
                  <span className="flex flex-col items-center gap-1">
                    <span className="tabular-nums text-text-primary">{n}</span>
                    <span
                      aria-hidden
                      className={cn("w-full max-w-10 rounded-t", i === latest ? "bg-accent" : "bg-muted/50")}
                      style={{ height: n * 8 + 1 }}
                    />
                  </span>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
        <p className="mt-3 text-xs leading-relaxed text-muted">
          {names.length > 0 ? `In 2025: ${joinWords(names)}. ` : "None in 2025. "}
          2021 and 2022 were left out of the rule because COVID cut spending and then restored it.
        </p>
      </div>
    </div>
  );
}
