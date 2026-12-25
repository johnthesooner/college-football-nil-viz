import { describe, expect, it } from "vitest";
import { BY_SPORT, getCheck, getLeftOut, SIDE_CHECKS, TESTED_SPORTS, TESTED_TEAMS } from "@/lib/data/budgetTest";
import { pearson } from "@/lib/utils";

describe("budget test", () => {
  const main = getCheck("main");

  it("covers the teams the rules name", () => {
    expect(TESTED_TEAMS).toHaveLength(224);
    expect(TESTED_SPORTS).toHaveLength(16);
    expect(new Set(TESTED_TEAMS.map((t) => t.school)).size).toBe(15);
    expect(TESTED_TEAMS.some((t) => t.school === "Oklahoma")).toBe(false);
  });

  it("draws the dots the correlation was calculated from", () => {
    const r = pearson(TESTED_TEAMS.map((t) => t.budget_rank), TESTED_TEAMS.map((t) => t.finish_rank));
    expect(r).toBeCloseTo(main.correlation, 3);
  });

  it("follows the verdict rule fixed in advance", () => {
    const better = main.correlation >= 0.1 && main.correlation_low > 0;
    const worse = main.correlation <= -0.1 && main.correlation_high < 0;
    expect(main.verdict).toBe(better ? "better" : worse ? "worse" : "no link shown");
  });

  it("reports every side check, and gives none of them a verdict", () => {
    expect(SIDE_CHECKS).toHaveLength(5);
    for (const { name } of SIDE_CHECKS) expect(getCheck(name).verdict).toBeNull();
    for (const type of ["school", "sport"] as const) {
      expect(getLeftOut(type).lowest).toBeLessThanOrEqual(main.correlation);
      expect(getLeftOut(type).highest).toBeGreaterThanOrEqual(main.correlation);
    }
  });
  it("shows every sport, including the two that point the other way", () => {
    expect(BY_SPORT).toHaveLength(16);
    expect(BY_SPORT.reduce((n, s) => n + s.teams, 0)).toBe(224);
    expect(BY_SPORT.filter((s) => s.correlation < 0).map((s) => s.label)).toEqual([
      "Men's tennis",
      "Women's track and cross country",
    ]);
    for (const { sport, correlation } of BY_SPORT) {
      const teams = TESTED_TEAMS.filter((t) => t.sport === sport);
      expect(pearson(teams.map((t) => t.budget_rank), teams.map((t) => t.finish_rank)), sport).toBeCloseTo(correlation, 3);
    }
  });
});
