import { describe, expect, it } from "vitest";
import {
  COST_YEARS,
  getEarlierJumps,
  getLatestJumpers,
  getNearMiss,
  getSchoolCostLines,
  JUMP_HISTORY,
  JUMP_RATIO_NEEDED,
  JUMP_RULE,
  JUMP_SIDE_CHECKS,
  JUMP_TEST_ROWS,
  JUMP_YEARS,
} from "@/lib/data/costLines";
import { getSchoolFinances } from "@/lib/data/finances";

describe("cost lines", () => {
  it("has seven years for every school in the finding", () => {
    for (const { school } of getSchoolFinances()) {
      const lines = getSchoolCostLines(school);
      expect(lines, school).not.toBeNull();
      expect(lines!.facilities).toHaveLength(COST_YEARS.length);
      expect(lines!.other).toHaveLength(COST_YEARS.length);
    }
  });

  it("agrees with the finding on the athlete-pay line", () => {
    for (const s of getSchoolFinances()) {
      expect(getSchoolCostLines(s.school)!.athlete_pay.at(-1), s.school).toBe(s.athlete_pay_line);
    }
  });

  it("shows a jump at the same schools as the finding", () => {
    for (const s of getSchoolFinances()) {
      const rise = getSchoolCostLines(s.school)!.rise_share.at(-1)!;
      expect(rise >= 0.05, s.school).toBe(s.general_line !== null);
    }
  });
});

describe("jumps in every year", () => {
  it("were common before 2025, as the front page says", () => {
    expect(JUMP_HISTORY.map((y) => y.schools_with_jump)).toEqual([1, 1, 9, 3, 6, 7]);
    expect(JUMP_HISTORY.every((y) => y.schools === 15)).toBe(true);
  });

  it("the grid fills as many squares each year as the total under it", () => {
    JUMP_HISTORY.slice(0, -1).forEach((y) => {
      const filled = getSchoolFinances().filter((s) => getEarlierJumps(s.school).includes(y.fiscal_year));
      expect(filled, String(y.fiscal_year)).toHaveLength(y.schools_with_jump);
    });
    expect(getSchoolFinances().filter((s) => s.general_line !== null)).toHaveLength(JUMP_HISTORY.at(-1)!.schools_with_jump);
  });

  it("lists a school's earlier jumps, without the latest year", () => {
    expect(getEarlierJumps("Texas")).toEqual([2022, 2024]);
    expect(getEarlierJumps("Georgia")).toEqual([]);
    expect(getEarlierJumps("Vanderbilt")).toEqual([]);
  });
});

describe("the jump test", () => {
  it("failed at our rule: 1.6 times as common, not 2", () => {
    expect(JUMP_RULE.cutoff).toBe(0.05);
    expect(JUMP_RULE.ratio).toBeCloseTo(1.6, 5);
    expect(JUMP_RULE.pattern_holds).toBe(false);
  });

  it("was close enough that Texas A&M would flip it", () => {
    const miss = getNearMiss();
    expect(miss.school).toBe("Texas A&M");
    expect(miss.rise).toBeCloseTo(0.0499, 4);
    expect((JUMP_RULE.jumps.at(-1)! + 1) / JUMP_RULE.prior_average).toBeGreaterThanOrEqual(JUMP_RATIO_NEEDED);
  });

  it("reports every side check the rules named, and marks the one added later", () => {
    expect(JUMP_SIDE_CHECKS.map((c) => [c.check_name, c.pattern_holds, c.named_in_the_rules])).toEqual([
      ["cutoff_3_percent", false, true],
      ["cutoff_8_percent", true, true],
      ["flat_10_million", true, true],
      ["without_facilities", true, false],
    ]);
  });

  it("gives the same answer at 3% and 8% as the slider", () => {
    for (const [name, cutoff] of [["cutoff_3_percent", 0.03], ["cutoff_8_percent", 0.08]] as const) {
      const row = JUMP_TEST_ROWS.find((r) => Math.abs(r.cutoff - cutoff) < 1e-9)!;
      const check = JUMP_SIDE_CHECKS.find((c) => c.check_name === name)!;
      expect(check.jumps).toEqual(row.jumps.slice(-3));
      expect(check.ratio).toBeCloseTo(row.ratio!, 3);
    }
  });

  it("names as many schools as it counts, at every cutoff", () => {
    for (const row of JUMP_TEST_ROWS) {
      expect(getLatestJumpers(row.cutoff), String(row.cutoff)).toHaveLength(row.jumps[JUMP_YEARS.length - 1]);
    }
  });

  it("never counts more jumps at a higher cutoff", () => {
    for (let i = 1; i < JUMP_TEST_ROWS.length; i++) {
      JUMP_TEST_ROWS[i].jumps.forEach((n, y) => expect(n).toBeLessThanOrEqual(JUMP_TEST_ROWS[i - 1].jumps[y]));
    }
  });
});
