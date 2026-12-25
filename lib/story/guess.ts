// "Draw your guess": the reader's line against the real one.
import { getGroupLine } from "@/lib/trends/compute";
import { ALL_TEAMS, FIRST_FULL, TREND_SEASONS } from "@/lib/trends/data";
import { formatMillions, formatPercent } from "@/lib/utils";

/** Average SEC team spending per school since 2003-04, in 2024-25 dollars. */
export const REAL_LINE = (getGroupLine("SEC", ALL_TEAMS, "spending", true) ?? []).slice(FIRST_FULL) as number[];
export const GUESS_SEASONS = TREND_SEASONS.slice(FIRST_FULL);
export const GUESS_MAX = 200_000_000;

export type Guess = (number | null)[];

/** Nothing drawn yet. Every line starts from the real first figure. */
export const EMPTY_GUESS: Guess = GUESS_SEASONS.map((_, i) => (i === 0 ? REAL_LINE[0] : null));

const clamp = (v: number, low: number, high: number) => Math.min(Math.max(v, low), high);

/** Set the guess at one season, and fill the seasons between it and the last one touched. */
export function drawTo(guess: Guess, index: number, value: number, from: number | null): Guess {
  const next = [...guess];
  const end = clamp(Math.round(index), 1, guess.length - 1);
  const top = clamp(value, 0, GUESS_MAX);
  // Start from the last touched season, or the nearest drawn one to the left.
  let start = from ?? end;
  if (from === null) while (start > 0 && next[start] === null) start--;
  const first = next[start] ?? top;
  const step = start <= end ? 1 : -1;
  for (let i = start; i !== end + step; i += step) {
    if (i === 0) continue;
    next[i] = start === end ? top : first + ((top - first) * (i - start)) / (end - start);
  }
  return next;
}

/** A steady climb to one final figure, for the slider. */
export function climbTo(value: number): Guess {
  const last = REAL_LINE.length - 1;
  const end = Math.max(clamp(value, 0, GUESS_MAX), 1);
  return REAL_LINE.map((_, i) => REAL_LINE[0] * (end / REAL_LINE[0]) ** (i / last));
}

export function isComplete(guess: Guess): boolean {
  return guess.every((v) => v !== null);
}

/** How the reader's last figure compares with the real one. */
export function describeGuess(guess: Guess): string {
  const mine = guess[guess.length - 1];
  const real = REAL_LINE[REAL_LINE.length - 1];
  if (mine === null) return "";
  const off = mine / real - 1;
  const grew = `The average school went from ${formatMillions(REAL_LINE[0])} to ${formatMillions(real)}, ${(real / REAL_LINE[0]).toFixed(1)} times as much after inflation.`;
  if (Math.abs(off) < 0.05) return `Very close. You said ${formatMillions(mine)}. ${grew}`;
  return `You said ${formatMillions(mine)}, ${formatPercent(Math.abs(off))} too ${off < 0 ? "low" : "high"}. ${grew}`;
}
