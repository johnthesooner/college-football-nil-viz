import { describe, expect, it } from "vitest";
import { CHECKS, getHorizonResults, LOCKED, MAIN_CHECKS, SERIES, toMiss } from "@/lib/forecast/data";
import { DEFAULTS, getPayLimit, parseAssumptions, PAST_GROWTH, project, serializeAssumptions, START } from "@/lib/forecast/whatIf";

describe("the locked forecast", () => {
  it("covers every series for the one year that passed", () => {
    expect(LOCKED.map((f) => `${f.key} ${f.money}`).sort()).toEqual(SERIES.map((s) => `${s.key} ${s.money}`).sort());
    expect(new Set(LOCKED.map((f) => f.season))).toEqual(new Set(["2025-26"]));
    for (const f of LOCKED) expect(f.low < f.middle && f.middle < f.high).toBe(true);
  });

  it("stops because the three-year test failed by one", () => {
    const [one, three] = getHorizonResults();
    expect(one).toMatchObject({ inside: 87, tests: 122, passed: true });
    expect(three).toMatchObject({ inside: 74, tests: 106, passed: false });
  });

  it("agrees with the summary the script wrote", () => {
    for (const r of getHorizonResults()) {
      const check = MAIN_CHECKS.find((c) => c.chosen && c.horizon === r.horizon);
      expect(check?.share_inside).toBeCloseTo(r.inside / r.tests, 6);
    }
    expect(new Set(CHECKS.filter((c) => c.chosen).map((c) => c.method))).toEqual(new Set(["slowing_growth"]));
    expect(toMiss(0)).toBe(0);
  });
});

describe("the what-if arithmetic", () => {
  const still = { ...DEFAULTS, spendingGrowth: 0, revenueGrowth: 0, pay: "none" as const };

  it("starts at the latest real figures and stays there with no change", () => {
    for (const y of project(still)) {
      expect(y.spending).toBeCloseTo(START.spending, 4);
      expect(y.revenue).toBeCloseTo(START.revenue, 4);
    }
    expect(project(DEFAULTS)).toHaveLength(11);
    expect(project(DEFAULTS)[0].pay).toBe(0);
    expect(project(DEFAULTS)[10].season).toBe("2034-35");
  });

  it("repeats the past when growth is set to the past rate", () => {
    expect(START.spending / (1 + PAST_GROWTH.spending) ** 21).toBeCloseTo(79.4e6, -5);
  });

  it("follows the pay rules by year", () => {
    expect(getPayLimit("cap", 2025)).toBe(0);
    expect(getPayLimit("cap", 2026)).toBe(20_500_000);
    expect(getPayLimit("cap", 2028)).toBeCloseTo(21_300_000 * 1.04, 4);
    expect(getPayLimit("law", 2027)).toBe(getPayLimit("cap", 2027));
    expect(getPayLimit("law", 2028)).toBe(49_100_000);
    expect(getPayLimit("none", 2030)).toBe(0);
  });

  it("adds pay on top, or takes it from other spending", () => {
    const withPay = { ...still, pay: "cap" as const, inflation: 0 };
    expect(project(withPay)[1].spending - START.spending).toBeCloseTo(20_500_000, 4);
    expect(project({ ...withPay, offset: 1 })[1].spending).toBeCloseTo(START.spending, 4);
    expect(project({ ...withPay, payShare: 0.5 })[1].pay).toBeCloseTo(10_250_000, 4);
  });

  it("adds new TV money only after ESPN's deal ends", () => {
    const years = project({ ...still, newTv: 30e6 });
    expect(years[9].revenue).toBeCloseTo(START.revenue, 4);
    expect(years[10].revenue - START.revenue).toBeCloseTo(30e6, 4);
  });

  it("survives a round trip through the address, and ignores bad values", () => {
    const a = { ...DEFAULTS, spendingGrowth: 0.047, pay: "law" as const, offset: 0.5, newTv: 20e6 };
    expect(parseAssumptions(new URLSearchParams(serializeAssumptions(a)))).toEqual(a);
    expect(parseAssumptions(new URLSearchParams("costs=9&income=abc&pay=x&tv="))).toEqual(DEFAULTS);
    expect(serializeAssumptions(DEFAULTS)).toBe("");
  });
});
