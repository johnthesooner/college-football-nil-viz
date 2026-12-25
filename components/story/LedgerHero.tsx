"use client";

import { useState } from "react";
import { ExternalLink, Undo2 } from "lucide-react";
import { MONEY_KIND } from "@/lib/data/finances";
import type { NilMoney } from "@/lib/types";
import { cn, formatMillions } from "@/lib/utils";

/** The $0 line. Picking a school turns it over to what the documents show. */
export function LedgerHero({ money }: { money: ({ school: string } & NilMoney)[] }) {
  const [picked, setPicked] = useState<string | null>(null);
  const shown = money.find((m) => m.school === picked) ?? null;

  return (
    <div className="ledger-paper overflow-hidden rounded-md shadow-2xl shadow-black/50">
      <div className="flex h-10 items-center justify-between gap-3 px-5 text-sm font-medium text-ink-soft sm:px-7">
        <span>Report to the NCAA, fiscal 2025</span>
        {shown ? (
          <button
            type="button"
            onClick={() => setPicked(null)}
            className="inline-flex shrink-0 items-center gap-1 font-semibold text-ink underline underline-offset-2"
          >
            <Undo2 className="h-3.5 w-3.5" aria-hidden />
            Turn back
          </button>
        ) : (
          <span className="hidden sm:inline">Amount</span>
        )}
      </div>
      <div aria-live="polite" className="min-h-60 px-5 sm:min-h-80 sm:px-7">
        {shown ? (
          <div key={shown.school} className="motion-safe:animate-turn">
            <p className="flex h-10 items-center justify-between text-sm font-semibold">
              <span>{shown.school}: athlete-pay line</span>
              <span className="font-display text-2xl font-bold tabular-nums">$0</span>
            </p>
            <p className="flex h-10 items-center text-sm font-semibold text-paper-red">What the documents show</p>
            <p className="flex h-30 items-center font-display text-8xl font-bold tabular-nums leading-none sm:text-9xl">
              {shown.kind === "cost_rise" && "+"}
              {formatMillions(shown.amount)}
            </p>
            <p className="-mx-5 bg-paper px-5 pb-3 pt-1 text-sm leading-6 sm:-mx-7 sm:px-7">
              <strong>{MONEY_KIND[shown.kind]}.</strong> {shown.note}{" "}
              <a
                href={shown.source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold underline underline-offset-2"
              >
                {shown.source.name}
                <ExternalLink className="h-3 w-3" aria-hidden />
              </a>
            </p>
          </div>
        ) : (
          <div key="zero" className="motion-safe:animate-turn">
            <p className="flex h-10 items-center text-sm font-semibold">Athlete-pay line</p>
            <p className="flex h-40 items-center justify-end font-display text-[9.5rem] sm:h-60 font-bold leading-none tabular-nums sm:text-[15rem]">
              $0
            </p>
            <p className="flex h-10 items-center text-sm font-medium">At Missouri, Oklahoma and Mississippi State</p>
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t-4 border-double border-paper-red bg-paper px-5 py-4 sm:px-7">
        <span className="w-full text-sm font-semibold sm:w-auto sm:pr-1">Turn the line over:</span>
        {money.map((m) => (
          <button
            key={m.school}
            type="button"
            aria-pressed={m.school === picked}
            onClick={() => setPicked(m.school === picked ? null : m.school)}
            className={cn(
              "rounded border border-ink px-3 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
              m.school === picked ? "bg-ink text-paper" : "hover:bg-ink/10",
            )}
          >
            {m.school}
          </button>
        ))}
      </div>
    </div>
  );
}
