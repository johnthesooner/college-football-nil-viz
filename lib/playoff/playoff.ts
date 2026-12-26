// The playoff teams' reported football budgets, and how often the bigger one has won. No React.
import raw from "@/data/real/playoff.json";
import type { Share } from "@/lib/share";

export interface PlayoffTeam {
  team: string;
  seed: number;
  season: string;
  spending: number;
  /** Among the FBS programs in the federal file, highest first. */
  rank: number;
  programs: number;
  median: number;
}

export interface PlayoffGame {
  key: string;
  round: string;
  bowl: string | null;
  date: string;
  bigger_team: string;
  bigger_spending: number;
  bigger_score: number | null;
  smaller_team: string;
  smaller_spending: number;
  smaller_score: number | null;
  ratio: number;
  /** Null until the game is played. */
  bigger_won: boolean | null;
  overtimes: number | null;
  source_name: string;
  source_url: string;
  checked_on: string;
}

/** Highest football spending first. */
export const TEAMS: PlayoffTeam[] = raw.teams;
export const GAMES: PlayoffGame[] = raw.games;
export const BUDGET_SEASON = TEAMS[0].season;
export const CHECKED_ON = GAMES.map((g) => g.checked_on).sort().at(-1)!;

const PLURAL: Record<string, string> = {
  "First round": "First round",
  Quarterfinal: "Quarterfinals",
  Semifinal: "Semifinals",
  Final: "Championship game",
};

/** Games by round, the latest round first. */
export function getRoundsPlayed(games: PlayoffGame[] = GAMES): { title: string; games: PlayoffGame[] }[] {
  const rounds = [...new Set(games.map((g) => g.round))].reverse();
  return rounds.map((round) => ({ title: PLURAL[round], games: games.filter((g) => g.round === round) }));
}

/** Wins for each side, over the games played so far. */
export function getCount(games: PlayoffGame[] = GAMES) {
  const played = games.filter((g) => g.bigger_won !== null);
  const bigger = played.filter((g) => g.bigger_won).length;
  return { bigger, smaller: played.length - bigger, played: played.length };
}

/** The count in one sentence. */
export function describeCount(games: PlayoffGame[] = GAMES): string {
  const { bigger, played } = getCount(games);
  if (played === 0) return "No College Football Playoff game has been played yet.";
  return `The team with the bigger football budget has won ${bigger} of ${played} College Football Playoff ${played === 1 ? "game" : "games"} so far.`;
}

/** "Iowa 25, Tennessee 24 in overtime", winner first. Null until played. */
export function describeScoreline(g: PlayoffGame): string | null {
  if (g.bigger_won === null) return null;
  const big = `${g.bigger_team} ${g.bigger_score}`;
  const small = `${g.smaller_team} ${g.smaller_score}`;
  const extra = !g.overtimes ? "" : g.overtimes === 1 ? " in overtime" : ` in ${g.overtimes} overtimes`;
  return `${g.bigger_won ? `${big}, ${small}` : `${small}, ${big}`}${extra}`;
}

export function sharePlayoff(games: PlayoffGame[] = GAMES): Share {
  return {
    text: `${describeCount(games)}\nBudgets are ${BUDGET_SEASON} football spending from federal reports, not NIL money.`,
    path: "/playoff",
  };
}
