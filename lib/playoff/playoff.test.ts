import { describe, expect, it } from "vitest";
import { describeCount, describeScoreline, GAMES, getCount, getRoundsPlayed, sharePlayoff, TEAMS } from "@/lib/playoff/playoff";

const game = (over: Partial<(typeof GAMES)[number]>) => ({ ...GAMES[0], ...over });

describe("playoff budgets", () => {
  it("has 12 teams with different seeds, highest spending first", () => {
    expect(TEAMS).toHaveLength(12);
    expect(new Set(TEAMS.map((t) => t.seed)).size).toBe(12);
    expect(TEAMS.map((t) => t.spending)).toEqual(TEAMS.map((t) => t.spending).sort((a, b) => b - a));
  });

  it("names the bigger budget first in every game, from the team list", () => {
    const spending = Object.fromEntries(TEAMS.map((t) => [t.team, t.spending]));
    for (const g of GAMES) {
      expect(g.bigger_spending).toBe(spending[g.bigger_team]);
      expect(g.smaller_spending).toBe(spending[g.smaller_team]);
      expect(g.bigger_spending).toBeGreaterThan(g.smaller_spending);
      if (g.bigger_won !== null) expect(g.bigger_won).toBe(g.bigger_score! > g.smaller_score!);
    }
  });

  it("counts only games that have been played", () => {
    const games = [game({ bigger_won: true }), game({ bigger_won: false }), game({ bigger_won: null })];
    expect(getCount(games)).toEqual({ bigger: 1, smaller: 1, played: 2 });
    expect(describeCount(games)).toContain("won 1 of 2 College Football Playoff games");
    expect(describeCount(games.slice(0, 1))).toContain("won 1 of 1 College Football Playoff game so far");
    expect(describeCount(games.slice(2))).toBe("No College Football Playoff game has been played yet.");
  });

  it("puts the winner first in a score, whichever side won", () => {
    const g = { bigger_team: "Big", smaller_team: "Small", bigger_score: 24, smaller_score: 25, bigger_won: false, overtimes: 0 };
    expect(describeScoreline(game(g))).toBe("Small 25, Big 24");
    expect(describeScoreline(game({ ...g, bigger_score: 35, smaller_score: 33, bigger_won: true, overtimes: 2 }))).toBe(
      "Big 35, Small 33 in 2 overtimes",
    );
    expect(describeScoreline(game({ ...g, bigger_won: null }))).toBeNull();
  });

  it("keeps every game when it groups them, latest round first", () => {
    const rounds = getRoundsPlayed();
    expect(rounds.flatMap((r) => r.games)).toHaveLength(GAMES.length);
    expect(rounds.at(-1)!.title).toBe("First round");
    for (const r of rounds) expect(r.title).toBeTruthy();
  });

  it("says in the shared text that these are not NIL amounts", () => {
    expect(sharePlayoff().text).toContain("not NIL money");
  });
});
