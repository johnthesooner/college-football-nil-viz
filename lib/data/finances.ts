// School-finance data access. REAL figures from data/real/, kept apart from the
// sample seed files. Pure functions over static JSON.
import type {
  Caveat,
  CostJump,
  DataChecks,
  GrowthComparison,
  JumpTest,
  OUSport,
  RealDataMeta,
  SchoolFinance,
  SecFinancesFile,
  SourceRef,
  SpendingIndexPoint,
} from "@/lib/types";
import financesJson from "@/data/real/sec_finances.json";

const file = financesJson as unknown as SecFinancesFile;

export function getFinancesFile(): SecFinancesFile {
  return file;
}

export function getFinancesMeta(): RealDataMeta {
  return file._meta;
}

export function getCaveats(): Caveat[] {
  return file.caveats;
}

/** Rise in the general cost line that jumped, or null when none did. */
export function getRise(s: SchoolFinance): number | null {
  if (s.general_line_fy2024 === null || s.general_line_fy2025 === null) return null;
  return s.general_line_fy2025 - s.general_line_fy2024;
}

/** All 15 schools: largest rise first, then the rest by name. */
export function getSchoolFinances(): SchoolFinance[] {
  return [...file.schools].sort(
    (a, b) => (getRise(b) ?? 0) - (getRise(a) ?? 0) || a.school.localeCompare(b.school),
  );
}

/** Only the schools where a general cost line jumped, largest rise first. */
export function getCostJumps(): CostJump[] {
  return getSchoolFinances().flatMap((s) => {
    const rise = getRise(s);
    if (rise === null || s.general_line === null || s.nil_link === null) return [];
    return [{ school: s.school, line: s.general_line, rise, nil_link: s.nil_link }];
  });
}

export interface FinanceSummary {
  schools: number;
  on_pay_line: string[];
  pay_line_total: number;
  jumped: number;
  explained: string[];
  off_pay_line: number;
  off_pay_line_schools: string[];
}

export function getFinanceSummary(): FinanceSummary {
  const all = getSchoolFinances();
  const paid = all.filter((s) => s.athlete_pay_line > 0);
  const known = all.filter((s) => s.known_nil_money !== null);
  return {
    schools: all.length,
    on_pay_line: paid.map((s) => s.school),
    pay_line_total: paid.reduce((sum, s) => sum + s.athlete_pay_line, 0),
    jumped: getCostJumps().length,
    // "Explained" needs the school's own statement or records, never our inference.
    explained: all
      .filter((s) => s.nil_link === "reported" || s.nil_link === "confirmed")
      .map((s) => s.school),
    off_pay_line: known.reduce((sum, s) => sum + (s.known_nil_money ?? 0), 0),
    off_pay_line_schools: known.map((s) => s.school),
  };
}

export interface JumpTestResult extends JumpTest {
  latest: number;
  prior_average: number;
  ratio: number;
  passed: boolean;
  /** Whether the test would pass if the near miss counted as a jump. */
  passes_with_near_miss: boolean;
}

/** Latest year against the average of the two years before it. */
export function getJumpTest(): JumpTestResult {
  const t = file.jump_test;
  const [a, b, latest] = t.years.slice(-3).map((y) => y.jumps);
  const prior_average = (a + b) / 2;
  const ratio = latest / prior_average;
  return {
    ...t,
    latest,
    prior_average,
    ratio,
    passed: ratio >= t.ratio_needed,
    passes_with_near_miss: (latest + 1) / prior_average >= t.ratio_needed,
  };
}

/** Growth in Oklahoma's spending on a sport, 2018-19 to 2024-25. */
export function getSportGrowth(s: OUSport): number {
  return s.spending_2024_25 / s.spending_2018_19 - 1;
}

export function getOUSports(): OUSport[] {
  return file.ou_sports;
}

export function getOUSources(): SourceRef[] {
  return file.ou_sources;
}

/** Spending on Oklahoma's unpaid teams. Track can be left out, because its first year was unusually high. */
export function getUnpaidIndex(withoutTrack = false): SpendingIndexPoint[] {
  return file.unpaid_index.map((p) => ({
    year: p.year,
    ou: withoutTrack ? p.ou_without_track : p.ou,
    sec_median: withoutTrack ? p.sec_median_without_track : p.sec_median,
    prices: p.prices,
  }));
}

export function getGrowthTwoWays(): GrowthComparison[] {
  return file.growth_two_ways;
}

export interface CheckSummary extends DataChecks {
  sport_totals: number;
  sport_totals_second_source: number;
  /** Schools with sport totals that rest on a single source. */
  single_source: { school: string; count: number }[];
}

export function getChecks(): CheckSummary {
  const by = file.checks.by_school;
  const sum = (pick: (s: DataChecks["by_school"][number]) => number | null) =>
    by.reduce((total, s) => total + (pick(s) ?? 0), 0);
  return {
    ...file.checks,
    sport_totals: sum((s) => s.sport_totals),
    sport_totals_second_source: sum((s) => s.sport_totals_second_source),
    single_source: by
      .map((s) => ({ school: s.school, count: (s.sport_totals ?? 0) - (s.sport_totals_second_source ?? 0) }))
      .filter((s) => s.count > 0)
      .sort((a, b) => b.count - a.count),
  };
}
