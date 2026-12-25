// School-finance data access: pure functions over the JSON in data/real/.
import type {
  Caveat,
  CostJump,
  DataChecks,
  GrowthComparison,
  OUSport,
  NilMoney,
  RealDataMeta,
  SchoolFinance,
  SecFinancesFile,
  SourceRef,
  SpendingIndexPoint,
} from "@/lib/types";
import recordsJson from "@/data/real/school_records.json";
import financesJson from "@/data/real/sec_finances.json";

/** The school records come from the dbt project. The rest comes from the study behind it. */
const file = { ...financesJson, ...recordsJson } as unknown as SecFinancesFile;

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
}

export function getFinanceSummary(): FinanceSummary {
  const all = getSchoolFinances();
  const paid = all.filter((s) => s.athlete_pay_line > 0);
  return {
    schools: all.length,
    on_pay_line: paid.map((s) => s.school),
    pay_line_total: paid.reduce((sum, s) => sum + s.athlete_pay_line, 0),
    jumped: getCostJumps().length,
    // "Explained" needs the school's own statement or records, never our inference.
    explained: all
      .filter((s) => s.nil_link === "reported" || s.nil_link === "confirmed")
      .map((s) => s.school),
  };
}

/** What each documented amount counts. They differ, so nothing on the site adds them. */
export const MONEY_KIND: Record<NilMoney["kind"], string> = {
  invoices: "Invoices",
  preliminary_total: "Preliminary total",
  cost_rise: "Rise in one cost line",
};

/** Schools with documented NIL money. There is no total, because each amount measures something else. */
export function getDocumentedMoney(): ({ school: string } & NilMoney)[] {
  const order: NilMoney["kind"][] = ["invoices", "preliminary_total", "cost_rise"];
  return file.schools
    .flatMap((s) => (s.nil_money ? [{ school: s.school, ...s.nil_money }] : []))
    .sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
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
