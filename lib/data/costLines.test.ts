import { describe, expect, it } from "vitest";
import {
  COST_YEARS,
  getLatestJumpers,
  getSchoolCostLines,
  JUMP_TEST_ROWS,
  JUMP_YEARS,
  PRESET_ROW,
} from "@/lib/data/costLines";
import { getJumpTest, getSchoolFinances } from "@/lib/data/finances";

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

describe("jump test at every cutoff", () => {
  it("matches the published test at the 5% rule", () => {
    const test = getJumpTest();
    const row = JUMP_TEST_ROWS[PRESET_ROW];
    expect(row.cutoff).toBe(test.cutoff);
    expect(row.jumps).toEqual(test.years.map((y) => y.jumps));
    expect(row.ratio).toBeCloseTo(test.ratio, 4);
    expect(row.pattern_holds).toBe(false);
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
