/** Print every figure on the playoff page, for analytics/scripts/check_playoff.py to recalculate. */
import { describeScoreline, GAMES, getCount, TEAMS } from "../lib/playoff/playoff";

console.log(
  JSON.stringify({ teams: TEAMS, count: getCount(), games: GAMES.map((g) => ({ ...g, scoreline: describeScoreline(g) })) }),
);
