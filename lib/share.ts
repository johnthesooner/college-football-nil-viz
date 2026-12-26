// The words people post. Each says how they did, or what the count is, without giving an answer away.
import { REAL_LINE, type Guess } from "@/lib/story/guess";
import { formatPercent } from "@/lib/utils";

export interface Share {
  text: string;
  /** Page the link opens, from the top of the site. */
  path: string;
}

/** "2 of 3" with a square for each round. No school or letter is named, so it spoils nothing. */
export function shareScore(results: boolean[]): Share {
  const right = results.filter(Boolean).length;
  return {
    text: [
      `I spotted the documented NIL money in ${right} of ${results.length} rounds.`,
      results.map((r) => (r ? "🟩" : "⬜")).join(""),
      "Three real schools, three cost charts. Can you pick the right one?",
    ].join("\n"),
    path: "/play",
  };
}

/** How far off the drawn line finished, without the real figure or the guess. */
export function shareGuess(guess: Guess): Share {
  const off = (guess[guess.length - 1] ?? 0) / REAL_LINE[REAL_LINE.length - 1] - 1;
  const result = Math.abs(off) < 0.05 ? "within 5%" : `${formatPercent(Math.abs(off))} off`;
  return {
    text: `I drew 21 years of SEC team spending and finished ${result}.\nCan you get closer?`,
    path: "/#draw",
  };
}
