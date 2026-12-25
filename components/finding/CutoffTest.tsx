"use client";

import { useState } from "react";
import { Check, RotateCcw, X } from "lucide-react";
import { SourceLink } from "@/components/ui/SourceLink";
import {
  getLatestJumpers,
  JUMP_RATIO_NEEDED,
  JUMP_RULE,
  JUMP_SIDE_CHECKS,
  JUMP_TEST_ROWS,
  JUMP_YEARS,
  PRESET_ROW,
  type JumpSideCheck,
} from "@/lib/data/costLines";
import { SITE } from "@/lib/site";
import { cn, joinWords } from "@/lib/utils";

const percent = (cutoff: number) => `${Number((cutoff * 100).toFixed(1))}%`;

const CHECK_LABEL: Record<JumpSideCheck["check_name"], string> = {
  cutoff_3_percent: "At least 3% of spending",
  cutoff_8_percent: "At least 8% of spending",
  flat_10_million: "At least $10 million",
  without_facilities: "5%, leaving out facilities and debt",
};

/** Move the cutoff and see whether the pattern still holds. The 5% rule was set first. */
export function CutoffTest() {
  const tested = 10;
  const [index, setIndex] = useState(PRESET_ROW);
  const row = JUMP_TEST_ROWS[index];
  const preset = index === PRESET_ROW;
  const latest = JUMP_YEARS.length - 1;
  const names = getLatestJumpers(row.cutoff);
  const holds = JUMP_TEST_ROWS.filter((r) => r.pattern_holds).length;

  return (
    <>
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
            5%, our rule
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
            : `Jumps were ${Number(row.ratio.toFixed(1))} times as common in 2025 as in the two years before. The rule asks for at least ${JUMP_RATIO_NEEDED}.`}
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
    <SideChecks />
    </>
  );
}

/** Every other definition of a jump, whichever way it points, and what changed along the way. */
function SideChecks() {
  const rows = [
    { label: "At least 5% of spending (our rule)", planned: true, ...JUMP_RULE },
    ...JUMP_SIDE_CHECKS.map((c) => ({ label: CHECK_LABEL[c.check_name], planned: c.named_in_the_rules, ...c })),
  ];
  return (
    <details className="mt-6 border-t border-border pt-4 text-sm text-text-secondary">
      <summary className="cursor-pointer font-medium text-accent">Show every version of the test, and what we changed</summary>
      <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-label="Every version of the test">
        <table className="w-full min-w-[34rem] text-left text-sm">
          <thead>
            <tr className="border-b border-border text-xs text-muted">
              <th scope="col" className="py-2 pr-4 font-medium">What counts as a jump</th>
              <th scope="col" className="py-2 pr-4 text-right font-medium">Times as common in 2025</th>
              <th scope="col" className="py-2 pr-4 font-medium">Pattern holds</th>
              <th scope="col" className="py-2 font-medium">Chosen</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label} className="border-b border-border/60 last:border-0">
                <th scope="row" className="py-2 pr-4 font-medium text-text-primary">{r.label}</th>
                <td className="py-2 pr-4 text-right tabular-nums">{r.ratio?.toFixed(1)}</td>
                <td className="py-2 pr-4">{r.pattern_holds ? "Yes" : "No"}</td>
                <td className="py-2">{r.planned ? "Before the result" : "After the result"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed">
        <li>
          Our rule first named single cost lines, such as fundraising and marketing. We switched to broader groups
          before reading the ten schools, because no source we could use had single lines for all of them.
        </li>
        <li>
          For a 2025 jump to count, debt and equipment had to be ruled out. Earlier years had no such rule. That was
          uneven, so the last row leaves facilities and debt out of every year.
        </li>
        <li>
          We kept these rules in a private file until after the result, so you have only our word that they came first.
        </li>
      </ul>
      <p className="mt-3">
        <SourceLink url={`${SITE.repo}/blob/main/analytics/protocol/cost-line-jumps.md`} name="Read the rules and every change" />
      </p>
    </details>
  );
}
