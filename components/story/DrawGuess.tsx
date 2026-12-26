"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { AutoSizer } from "@/components/charts/AutoSizer";
import { CHART, HIGHLIGHT } from "@/components/charts/palette";
import { ShareButton } from "@/components/ui/ShareButton";
import { shareGuess } from "@/lib/share";
import {
  climbTo,
  describeGuess,
  drawTo,
  EMPTY_GUESS,
  GUESS_MAX,
  GUESS_SEASONS,
  isComplete,
  REAL_LINE,
  type Guess,
} from "@/lib/story/guess";
import { cn, formatCompactCurrency, formatMillions } from "@/lib/utils";

const LAST = GUESS_SEASONS.length - 1;
const TICKS = [0, 50e6, 100e6, 150e6, 200e6];
const PAD = { top: 16, right: 20, bottom: 30, left: 52 };
const HEIGHT = 340;

/** The reader draws the line first, then sees the real one. */
export function DrawGuess() {
  const [guess, setGuess] = useState<Guess>(EMPTY_GUESS);
  const [revealed, setRevealed] = useState(false);
  const [hovered, setHovered] = useState<number | null>(null);
  /** The last season touched in this drag, so a quick one leaves no holes. */
  const from = useRef<number | null>(null);
  const result = useRef<HTMLParagraphElement>(null);
  const slider = useRef<HTMLInputElement>(null);
  const complete = isComplete(guess);
  const final = guess[LAST] ?? REAL_LINE[0];

  // The pressed button goes away each time, so move the keyboard to what comes next.
  function reveal() {
    setRevealed(true);
    requestAnimationFrame(() => result.current?.focus({ preventScroll: true }));
  }

  function reset() {
    setGuess(EMPTY_GUESS);
    setRevealed(false);
    setHovered(null);
    requestAnimationFrame(() => slider.current?.focus({ preventScroll: true }));
  }

  return (
    <div>
      <AutoSizer height={HEIGHT}>
        {({ width }) => {
          const x = (i: number) => PAD.left + (i / LAST) * (width - PAD.left - PAD.right);
          const y = (v: number) => HEIGHT - PAD.bottom - (v / GUESS_MAX) * (HEIGHT - PAD.top - PAD.bottom);
          const at = (e: React.PointerEvent<SVGSVGElement>) => {
            const box = e.currentTarget.getBoundingClientRect();
            return {
              index: Math.round(((e.clientX - box.left - PAD.left) / (width - PAD.left - PAD.right)) * LAST),
              value: ((HEIGHT - PAD.bottom - (e.clientY - box.top)) / (HEIGHT - PAD.top - PAD.bottom)) * GUESS_MAX,
            };
          };
          const draw = (e: React.PointerEvent<SVGSVGElement>) => {
            const { index, value } = at(e);
            const season = Math.min(Math.max(index, 1), LAST);
            const previous = from.current;
            setGuess((g) => drawTo(g, season, value, previous));
            from.current = season;
          };
          const path = (line: Guess) =>
            line.flatMap((v, i) => (v === null ? [] : [`${x(i)},${y(v)}`])).join(" L ");
          const drawn = guess.filter((v) => v !== null).length;
          const season = hovered;

          return (
            <svg
              width={width}
              height={HEIGHT}
              role="img"
              aria-label={
                revealed
                  ? describeGuess(guess)
                  : "Chart to draw on. It starts at the average Southeastern Conference school's team spending in 2003-04. The slider below does the same job."
              }
              className={cn("touch-pan-y select-none", !revealed && "cursor-crosshair")}
              onPointerDown={(e) => {
                if (revealed) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                from.current = null;
                draw(e);
              }}
              onPointerMove={(e) => {
                if (revealed) {
                  const { index } = at(e);
                  setHovered(Math.min(Math.max(index, 0), LAST));
                } else if (e.currentTarget.hasPointerCapture(e.pointerId)) draw(e);
              }}
              onPointerLeave={() => setHovered(null)}
            >
              {TICKS.map((t) => (
                <g key={t}>
                  <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke={CHART.border} strokeOpacity={0.6} />
                  <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" fontSize={12} fill={CHART.textSecondary}>
                    {formatCompactCurrency(t)}
                  </text>
                </g>
              ))}
              {[0, 7, 14, LAST].map((i) => (
                <text
                  key={i}
                  x={x(i)}
                  y={HEIGHT - 8}
                  textAnchor={i === LAST ? "end" : i === 0 ? "start" : "middle"}
                  fontSize={12}
                  fill={CHART.textSecondary}
                >
                  {GUESS_SEASONS[i]}
                </text>
              ))}

              {drawn > 1 && (
                <path
                  d={`M ${path(guess)}`}
                  fill="none"
                  stroke={CHART.textSecondary}
                  strokeWidth={2.5}
                  strokeDasharray="7 6"
                  strokeLinejoin="round"
                />
              )}
              {revealed && (
                <path
                  d={`M ${path(REAL_LINE)}`}
                  pathLength={1}
                  strokeDasharray={1}
                  fill="none"
                  stroke={HIGHLIGHT[1]}
                  strokeWidth={3.5}
                  strokeLinejoin="round"
                  className="motion-safe:animate-draw"
                />
              )}
              <circle cx={x(0)} cy={y(REAL_LINE[0])} r={6} fill={HIGHLIGHT[1]} stroke={CHART.surface} strokeWidth={2} />

              {drawn === 1 && (
                <text x={x(0) + 16} y={y(REAL_LINE[0]) - 14} fontSize={14} fontWeight={600} fill={CHART.textPrimary}>
                  {`${formatMillions(REAL_LINE[0])} in ${GUESS_SEASONS[0]}. Drag from here.`}
                </text>
              )}
              {drawn > 1 && !revealed && guess[LAST] !== null && (
                <text x={x(LAST) - 4} y={y(final) - 12} textAnchor="end" fontSize={14} fontWeight={600} fill={CHART.textPrimary}>
                  {formatMillions(final)}
                </text>
              )}
              {revealed && season !== null && (
                <g pointerEvents="none">
                  <line x1={x(season)} x2={x(season)} y1={PAD.top} y2={HEIGHT - PAD.bottom} stroke={CHART.neutral} strokeDasharray="3 3" />
                  <circle cx={x(season)} cy={y(REAL_LINE[season])} r={5} fill={HIGHLIGHT[1]} stroke={CHART.surface} strokeWidth={2} />
                </g>
              )}
            </svg>
          );
        }}
      </AutoSizer>

      <p className="mt-2 min-h-5 text-sm tabular-nums text-text-secondary">
        {revealed ? (
          hovered !== null ? (
            `${GUESS_SEASONS[hovered]}: the average was ${formatMillions(REAL_LINE[hovered])}. You drew ${formatMillions(guess[hovered] ?? 0)}.`
          ) : (
            <span className="inline-flex flex-wrap gap-x-5 gap-y-1">
              <Key color={HIGHLIGHT[1]} style="solid">Average SEC school</Key>
              <Key color={CHART.textSecondary} style="dashed">Your line</Key>
            </span>
          )
        ) : (
          "In 2024-25 dollars, so prices rising on their own don't count."
        )}
      </p>

      <p ref={result} tabIndex={-1} aria-live="polite" className={cn("outline-none max-w-2xl text-lg leading-relaxed text-text-primary", revealed && "mt-5")}>
        {revealed && describeGuess(guess)}
      </p>
      {revealed ? (
        <div className="mt-5">
          <ShareButton share={shareGuess(guess)} label="Share your result" />
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link href="/trends" className="font-semibold text-accent underline-offset-4 hover:underline">
              See 25 years by sport and school
            </Link>
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-2 text-sm font-semibold text-text-secondary underline-offset-4 hover:underline"
            >
              <RotateCcw className="h-4 w-4" aria-hidden />
              Draw it again
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-5 flex flex-wrap items-end gap-x-8 gap-y-4">
          <label className="w-full max-w-sm text-sm text-text-secondary">
            Or set only the last year: <strong className="tabular-nums text-text-primary">{formatMillions(final)}</strong>
            <input
              ref={slider}
              type="range"
              min={0}
              max={GUESS_MAX}
              step={5e6}
              value={final}
              aria-valuetext={formatMillions(final)}
              onChange={(e) => setGuess(climbTo(Number(e.target.value)))}
              className="mt-2 w-full accent-accent"
            />
          </label>
          <button
            type="button"
            disabled={!complete}
            onClick={reveal}
            className="rounded bg-accent px-5 py-2.5 text-sm font-bold text-background transition-colors hover:bg-accent/85 disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-muted"
          >
            {complete ? "Show the real line" : "Draw to 2024-25 first"}
          </button>
        </div>
      )}
    </div>
  );
}

function Key({ color, style, children }: { color: string; style: "solid" | "dashed"; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span aria-hidden className="inline-block w-5 border-t-2" style={{ borderColor: color, borderStyle: style }} />
      {children}
    </span>
  );
}
