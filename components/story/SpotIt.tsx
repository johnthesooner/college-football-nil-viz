"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, RotateCcw, X } from "lucide-react";
import { ChartLegend } from "@/components/charts/ChartLegend";
import { CHART, HIGHLIGHT } from "@/components/charts/palette";
import { ShareButton } from "@/components/ui/ShareButton";
import { COST_YEARS } from "@/lib/data/costLines";
import { MONEY_KIND } from "@/lib/data/finances";
import { schoolSlug } from "@/lib/explore/view";
import { niceAxis } from "@/lib/explore/scale";
import { shareScore } from "@/lib/share";
import { describeScore, OTHER_RECORDS, type Entry } from "@/lib/story/rounds";
import type { NilMoney } from "@/lib/types";
import { cn, formatCompactCurrency, formatMillions } from "@/lib/utils";

const LETTERS = ["A", "B", "C"];
const LINES = [
  { key: "facilities", label: "Facilities, debt and overhead", color: HIGHLIGHT[0] },
  { key: "other", label: "Other costs, including fundraising and marketing", color: HIGHLIGHT[1] },
] as const;

interface Props {
  rounds: Entry[][];
  money: ({ school: string } & NilMoney)[];
}

/** Three rounds of "which of these schools has documented NIL money?", from the cost charts alone. */
export function SpotIt({ rounds, money }: Props) {
  /** The card picked in each round so far. */
  const [picks, setPicks] = useState<number[]>([]);
  const [round, setRound] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const next = useRef<HTMLButtonElement>(null);

  const results = picks.map((p, i) => rounds[i][p].documented);
  const right = results.filter(Boolean).length;
  const done = round === rounds.length;

  // The pressed button goes away each time, so move the keyboard to what comes next.
  function choose(card: number) {
    setPicks([...picks, card]);
    requestAnimationFrame(() => next.current?.focus({ preventScroll: true }));
  }

  function go(to: number) {
    setRound(to);
    if (to === 0) setPicks([]);
    requestAnimationFrame(() => heading.current?.focus());
  }

  if (done) {
    return (
      <div className="rounded-md border border-border bg-surface p-6 sm:p-10">
        <h3 ref={heading} tabIndex={-1} className="font-display text-6xl font-bold leading-none text-text-primary outline-none sm:text-7xl">
          {right} of {rounds.length}
        </h3>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-text-secondary">{describeScore(right)}</p>
        <p className="mt-2 max-w-2xl text-base leading-relaxed text-text-secondary">
          Charts like these can raise the question. In all three rounds, it took invoices, meeting papers or the
          school&apos;s own words to answer it.
        </p>
        <div className="mt-6">
          <ShareButton share={shareScore(results)} label="Share your score" />
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link href="/#evidence" className="text-sm font-semibold text-accent underline-offset-4 hover:underline">
            See the evidence
          </Link>
          <button
            type="button"
            onClick={() => go(0)}
            className="inline-flex items-center gap-2 text-sm font-semibold text-text-secondary underline-offset-4 hover:underline"
          >
            <RotateCcw className="h-4 w-4" aria-hidden />
            Play again
          </button>
        </div>
      </div>
    );
  }

  const entries = rounds[round];
  const pick = picks[round];
  const revealed = pick !== undefined;
  // One scale for all three charts, so their heights compare.
  const axis = niceAxis(entries.flatMap((e) => [...e.facilities, ...e.other]), { count: 4 });
  const answer = entries.find((e) => e.documented)!.school;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3 ref={heading} tabIndex={-1} className="text-lg font-semibold text-text-primary outline-none">
          Round {round + 1} of {rounds.length}: which school has the documented NIL money?
        </h3>
        <p className="text-sm tabular-nums text-text-secondary">
          Right so far: {right} of {picks.length}
        </p>
      </div>
      <ChartLegend items={LINES.map((l) => ({ color: l.color, label: l.label, line: "solid" as const }))} />
      <ul className="grid gap-4 md:grid-cols-3">
        {entries.map((e, i) => {
          const amount = money.find((m) => m.school === e.school);
          const other = OTHER_RECORDS[e.school];
          return (
            <li
              key={`${round}-${i}`}
              className={cn(
                "flex flex-col rounded-md border-2 bg-surface",
                !revealed ? "border-border" : e.documented ? "border-accent" : "border-border",
              )}
            >
              <div className="p-4 pb-0">
                <p className="flex h-8 items-center justify-between gap-2">
                  <span className="font-display text-2xl font-bold leading-none text-text-primary">
                    {revealed ? e.school : `School ${LETTERS[i]}`}
                  </span>
                  {pick === i && (
                    <span className="inline-flex items-center gap-1 text-sm font-semibold text-text-primary">
                      {e.documented ? (
                        <Check className="h-4 w-4 text-success" aria-hidden />
                      ) : (
                        <X className="h-4 w-4 text-danger" aria-hidden />
                      )}
                      Your pick
                    </span>
                  )}
                </p>
                <MiniChart entry={e} max={axis.max} ticks={axis.ticks} name={revealed ? e.school : `School ${LETTERS[i]}`} />
              </div>
              {revealed ? (
                <div className="border-t border-border p-4 text-sm leading-relaxed text-text-secondary">
                  <p className={cn("font-semibold", e.documented ? "text-accent" : "text-text-primary")}>
                    {amount
                      ? `Documented: ${amount.kind === "cost_rise" ? "+" : ""}${formatMillions(amount.amount)}`
                      : other.verdict}
                  </p>
                  <p className="mt-1">{amount ? `${MONEY_KIND[amount.kind]}. ${amount.note}` : other.text}</p>
                  <Link
                    href={`/schools/${schoolSlug(e.school)}`}
                    className="mt-2 inline-block font-medium text-accent underline-offset-2 hover:underline"
                  >
                    {e.school}&apos;s record and sources
                  </Link>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => choose(i)}
                  className="m-4 mt-3 rounded bg-accent px-4 py-2.5 text-sm font-bold text-background transition-colors hover:bg-accent/85"
                >
                  It&apos;s School {LETTERS[i]}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <div className="mt-4 flex min-h-11 flex-wrap items-center justify-between gap-4">
        <p aria-live="polite" className="max-w-2xl text-sm leading-relaxed text-text-secondary">
          {revealed
            ? `${entries[pick].documented ? "Right." : "Not that one."} It's ${answer}. For the other two, we found no document that puts NIL money in these costs. That doesn't prove there was none.`
            : "Fiscal years 2019 to 2025. All three charts use the same scale."}
        </p>
        {revealed && (
          <button
            ref={next}
            type="button"
            onClick={() => go(round + 1)}
            className="inline-flex items-center gap-2 rounded bg-accent px-4 py-2.5 text-sm font-bold text-background transition-colors hover:bg-accent/85"
          >
            {round + 1 < rounds.length ? "Next round" : "See your score"}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </button>
        )}
      </div>
    </div>
  );
}

const W = 320;
const H = 190;
const PAD = { top: 14, right: 56, bottom: 24, left: 40 };

function MiniChart({ entry, max, ticks, name }: { entry: Entry; max: number; ticks: number[]; name: string }) {
  const last = COST_YEARS.length - 1;
  const x = (i: number) => PAD.left + (i / last) * (W - PAD.left - PAD.right);
  const y = (v: number) => H - PAD.bottom - (v / max) * (H - PAD.top - PAD.bottom);
  // Keep the two end labels apart when the lines finish close together.
  const [a, b] = [y(entry.facilities[last]), y(entry.other[last])];
  const push = Math.max(0, 14 - Math.abs(a - b)) / 2;
  const labels = { facilities: a <= b ? a - push : a + push, other: a <= b ? b + push : b - push };
  const summary = LINES.map(
    (l) => `${l.label} went from ${formatMillions(entry[l.key][0])} to ${formatMillions(entry[l.key][last])}`,
  ).join(". ");

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${name}, ${COST_YEARS[0]} to ${COST_YEARS[last]}. ${summary}.`} className="mt-2 w-full">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke={CHART.grid} />
          <text x={PAD.left - 6} y={y(t) + 4} textAnchor="end" fontSize={11} fill={CHART.textSecondary}>
            {formatCompactCurrency(t)}
          </text>
        </g>
      ))}
      {[0, last].map((i) => (
        <text key={i} x={x(i)} y={H - 6} textAnchor="middle" fontSize={11} fill={CHART.textSecondary}>
          {COST_YEARS[i]}
        </text>
      ))}
      {LINES.map((l) => (
        <g key={l.key}>
          <polyline
            points={entry[l.key].map((v, i) => `${x(i)},${y(v)}`).join(" ")}
            fill="none"
            stroke={l.color}
            strokeWidth={2.5}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {entry[l.key].map((v, i) => (
            <circle key={i} cx={x(i)} cy={y(v)} r={i === last ? 4 : 2.5} fill={l.color}>
              <title>{`${l.label}, ${COST_YEARS[i]}: ${formatMillions(v)}`}</title>
            </circle>
          ))}
          <text x={x(last) + 8} y={labels[l.key] + 4} fontSize={12} fontWeight={600} fill={CHART.textPrimary}>
            {`$${Math.round(entry[l.key][last] / 1e6)}M`}
          </text>
        </g>
      ))}
    </svg>
  );
}
