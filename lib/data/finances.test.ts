import { describe, it, expect } from "vitest";
import {
  getChecks,
  getCostJumps,
  getDocumentedMoney,
  getFinancesFile,
  getFinanceSummary,
  getGrowthTwoWays,
  getOUSports,
  getRise,
  getSchoolFinances,
  getSportGrowth,
  getUnpaidIndex,
} from "@/lib/data/finances";
import { collectFinanceErrors } from "@/lib/data/validateFinances";
import type { SecFinancesFile } from "@/lib/types";

const clone = (): SecFinancesFile => structuredClone(getFinancesFile());

describe("school finances: the findings match the study", () => {
  it("only Texas used the athlete-pay line", () => {
    const s = getFinanceSummary();
    expect(s.schools).toBe(15);
    expect(s.on_pay_line).toEqual(["Texas"]);
    expect(s.pay_line_total).toBe(3_235_078);
  });

  it("a general cost line jumped at seven schools, and two explain it", () => {
    const s = getFinanceSummary();
    expect(s.jumped).toBe(7);
    expect([...s.explained].sort()).toEqual(["Mississippi State", "Missouri"]);
  });

  it("shows the three documented amounts, each as a different kind and with a source", () => {
    const money = getDocumentedMoney();
    expect(money.map((m) => [m.school, m.amount, m.kind])).toEqual([
      ["Missouri", 31_711_750, "invoices"],
      ["Oklahoma", 32_000_000, "preliminary_total"],
      ["Mississippi State", 24_900_000, "cost_rise"],
    ]);
    for (const m of money) expect(m.source.url, m.school).toMatch(/^https:/);
  });

  it("the three schools with documented money show $0 on the athlete-pay line, as the headline says", () => {
    const names = getDocumentedMoney().map((m) => m.school);
    expect(getSchoolFinances().filter((s) => names.includes(s.school)).map((s) => s.athlete_pay_line)).toEqual([0, 0, 0]);
  });

  it("Mississippi State's amount is the rise in its cost line", () => {
    const s = getSchoolFinances().find((x) => x.school === "Mississippi State")!;
    expect(getRise(s)).toBe(s.nil_money!.amount);
  });

  it("Oklahoma's link is our inference, so it never counts as explained", () => {
    expect(getSchoolFinances().find((s) => s.school === "Oklahoma")!.nil_link).toBe("estimated");
    expect(getFinanceSummary().explained).not.toContain("Oklahoma");
  });

  it("the jump is in fundraising and marketing everywhere but Oklahoma, as the page says", () => {
    const other = getCostJumps().filter((j) => j.line !== "Fundraising and marketing");
    expect(other.map((j) => [j.school, j.line])).toEqual([["Oklahoma", "Overhead and maintenance"]]);
  });

  it("sorts jumps from largest to smallest", () => {
    const rises = getCostJumps().map((j) => j.rise);
    expect(rises).toEqual([...rises].sort((a, b) => b - a));
    expect(getSchoolFinances().slice(7).every((s) => getRise(s) === null)).toBe(true);
  });
});

describe("Oklahoma's sports", () => {
  it("covers all 14 sport groups, six of them paid", () => {
    expect(getOUSports()).toHaveLength(14);
    expect(getOUSports().filter((s) => s.shares_revenue)).toHaveLength(6);
  });

  it("football spending grew 64% against an SEC median of 44%", () => {
    const fb = getOUSports().find((s) => s.sport === "Football")!;
    expect(Math.round(getSportGrowth(fb) * 100)).toBe(64);
    expect(Math.round(fb.sec_median_growth! * 100)).toBe(44);
  });

  it.each([false, true])("the unpaid-team index ends behind the SEC median (without track: %s)", (withoutTrack) => {
    const idx = getUnpaidIndex(withoutTrack);
    const last = idx[idx.length - 1];
    expect(idx[0]).toMatchObject({ ou: 100, sec_median: 100, prices: 100 });
    expect(last.ou).toBeLessThan(last.sec_median);
  });

  it("the gap was there the year before Oklahoma paid athletes, with or without track", () => {
    for (const withoutTrack of [false, true]) {
      const before = getUnpaidIndex(withoutTrack).find((p) => p.year === "2023-24")!;
      expect(before.sec_median - before.ou).toBeGreaterThan(5);
    }
  });

  it("more than half of the gap comes from track", () => {
    const gap = (withoutTrack: boolean) => {
      const last = getUnpaidIndex(withoutTrack).slice(-1)[0];
      return last.sec_median - last.ou;
    };
    expect(gap(true)).toBeLessThan(gap(false) / 2);
  });

  it("the unpaid teams trail in both reports, and football leads in both", () => {
    const rows = getGrowthTwoWays();
    const football = rows.filter((g) => g.group === "Football");
    const unpaid = rows.filter((g) => g.group !== "Football");
    expect(football.map((g) => g.report)).toEqual(["federal", "ncaa"]);
    expect(football.every((g) => g.ou > g.sec_median)).toBe(true);
    expect(unpaid).toHaveLength(4);
    expect(unpaid.every((g) => g.ou < g.sec_median)).toBe(true);
  });

  it("the federal rows match the chart", () => {
    const [all, noTrack] = getGrowthTwoWays().filter((g) => g.report === "federal" && g.group !== "Football");
    for (const [row, withoutTrack] of [[all, false], [noTrack, true]] as const) {
      const last = getUnpaidIndex(withoutTrack).slice(-1)[0];
      expect(row.ou * 100).toBeCloseTo(last.ou - 100, 1);
      expect(row.sec_median * 100).toBeCloseTo(last.sec_median - 100, 1);
    }
  });

  it("only gymnastics lacks a figure from the NCAA report", () => {
    const missing = getOUSports().filter((s) => s.ncaa_report_growth === null);
    expect(missing.map((s) => s.sport)).toEqual(["Women's gymnastics", "Men's gymnastics"]);
  });
});

describe("the second check", () => {
  it("confirms every fiscal 2025 total outside the databases", () => {
    const { yearly_totals: y } = getChecks();
    expect(y.latest_year_held).toBe(30);
    expect(y.latest_year_outside_source).toBe(30);
  });

  it("names the sport totals that rest on one source", () => {
    const c = getChecks();
    expect([c.sport_totals, c.sport_totals_second_source]).toEqual([147, 138]);
    expect(c.single_source).toEqual([
      { school: "Texas", count: 8 },
      { school: "Alabama", count: 1 },
    ]);
  });
});

describe("validation of the real data", () => {
  it("the committed file passes", () => {
    expect(collectFinanceErrors(getFinancesFile())).toEqual([]);
  });

  it("rejects a file flagged as sample data", () => {
    const bad = clone();
    (bad._meta as { is_sample_data: boolean }).is_sample_data = true;
    expect(collectFinanceErrors(bad).some((e) => e.includes("is_sample_data"))).toBe(true);
  });

  it("rejects missing credits, because the data's terms require them", () => {
    const bad = clone();
    bad._meta.credits = [];
    expect(collectFinanceErrors(bad).some((e) => e.includes("credits"))).toBe(true);
  });

  it("rejects a file without its caveats", () => {
    const bad = clone();
    bad.caveats = [];
    expect(collectFinanceErrors(bad).some((e) => e.includes("caveats"))).toBe(true);
  });

  it("rejects a school with no source or a bad link", () => {
    const bad = clone();
    bad.schools[0].sources = [];
    bad.schools[1].sources = [{ name: "x", url: "javascript:alert(1)" }];
    const errors = collectFinanceErrors(bad);
    expect(errors.some((e) => e.includes("no source"))).toBe(true);
    expect(errors.some((e) => e.includes("not http(s)"))).toBe(true);
  });

  it("rejects checks that do not add up, or that skip a school", () => {
    const bad = clone();
    bad.checks.yearly_totals.outside_source += 1;
    expect(collectFinanceErrors(bad).some((e) => e.includes("do not add up"))).toBe(true);
    const short = clone();
    short.checks.by_school.pop();
    expect(collectFinanceErrors(short).some((e) => e.includes("one row for each school"))).toBe(true);
  });

  it("rejects growth shown from one report only", () => {
    const bad = clone();
    bad.growth_two_ways = bad.growth_two_ways.filter((g) => g.report === "federal");
    expect(collectFinanceErrors(bad).some((e) => e.includes("ncaa report"))).toBe(true);
  });

  it("rejects NIL money without a note or a source", () => {
    const bad = clone();
    const missouri = bad.schools.find((s) => s.school === "Missouri")!;
    missouri.nil_money = { ...missouri.nil_money!, note: "", source: { name: "x", url: "none" } };
    const errors = collectFinanceErrors(bad);
    expect(errors.some((e) => e.includes("says what it counts"))).toBe(true);
    expect(errors.some((e) => e.includes("Missouri nil_money: source url"))).toBe(true);
  });

  it("rejects a jump that has no rating for how it links to NIL", () => {
    const bad = clone();
    bad.schools.find((s) => s.school === "Georgia")!.nil_link = null;
    expect(collectFinanceErrors(bad).some((e) => e.includes("partly filled"))).toBe(true);
  });
});
