// General cost lines at the 15 public schools, and the jump test at every cutoff.
// Exported from fct_school_cost_lines and the mart_jump_ tables in analytics/.
import costLinesJson from "@/data/real/cost_lines.json";

export interface SchoolCostLines {
  school: string;
  /** False for the five schools that suggested the pattern. They can't also test it. */
  in_jump_test: boolean;
  facilities: number[];
  other: number[];
  /** The line is new in fiscal 2025, so earlier years are null. */
  athlete_pay: (number | null)[];
  /** The larger rise of the two groups, as a share of all spending the year before. */
  rise_share: (number | null)[];
}

export interface JumpTestRow {
  cutoff: number;
  is_rule_set_in_advance: boolean;
  /** Schools with a jump, fiscal 2020 to 2025. */
  jumps: number[];
  prior_average: number;
  /** Null when no school jumped in either earlier year. */
  ratio: number | null;
  pattern_holds: boolean;
}

export interface JumpYear {
  fiscal_year: number;
  schools: number;
  schools_with_jump: number;
  /** The same among the ten schools in the test. */
  tested_schools_with_jump: number;
}

export interface JumpSideCheck {
  check_name: "cutoff_3_percent" | "cutoff_8_percent" | "flat_10_million" | "without_facilities";
  /** False if it was added after the result was known. */
  named_in_the_rules: boolean;
  /** Tested schools with a jump, fiscal 2023 to 2025. */
  jumps: number[];
  ratio: number;
  pattern_holds: boolean;
}

export interface UnassignedYear {
  fiscal_year: number;
  schools: number;
  schools_with_jump: number;
}

interface CostLinesFile {
  years: number[];
  schools: SchoolCostLines[];
  jump_test: JumpTestRow[];
  history: JumpYear[];
  side_checks: JumpSideCheck[];
  unassigned_history: UnassignedYear[];
}

const file = costLinesJson as CostLinesFile;

export const COST_YEARS = file.years;
/** The first year has nothing before it to compare with. */
export const JUMP_YEARS = file.years.slice(1);
export const JUMP_TEST_ROWS = file.jump_test;
export const PRESET_ROW = file.jump_test.findIndex((r) => r.is_rule_set_in_advance);

/** All 15 public schools, year by year. */
export const JUMP_HISTORY = file.history;
/**
 * Jumps in spending not assigned to any team, at all 16 schools since fiscal 2005. A different
 * measure from the jump test, so the two are never combined.
 */
export const UNASSIGNED_HISTORY = file.unassigned_history;
export const JUMP_SIDE_CHECKS = file.side_checks;
/** The rule set before the ten schools were compared. */
export const JUMP_RULE = file.jump_test[PRESET_ROW];
export const JUMP_RATIO_NEEDED = 2;

export interface NearMiss {
  school: string;
  rise: number;
}

/** The tested school that came closest to a jump in the latest year without having one. */
export function getNearMiss(): NearMiss {
  return file.schools
    .filter((s) => s.in_jump_test)
    .map((s) => ({ school: s.school, rise: s.rise_share.at(-1) ?? 0 }))
    .filter((s) => s.rise < JUMP_RULE.cutoff)
    .reduce((a, b) => (b.rise > a.rise ? b : a));
}

/** Years before the latest one when a broad cost group jumped. A jump is never shown without these. */
export function getEarlierJumps(school: string): number[] {
  const rises = getSchoolCostLines(school)?.rise_share ?? [];
  return COST_YEARS.filter((year, i) => i < COST_YEARS.length - 1 && (rises[i] ?? 0) >= JUMP_RULE.cutoff);
}

export function getSchoolCostLines(school: string): SchoolCostLines | null {
  return file.schools.find((s) => s.school === school) ?? null;
}

/** The tested schools that jumped in the latest year at a cutoff, largest rise first. */
export function getLatestJumpers(cutoff: number): string[] {
  const latest = (s: SchoolCostLines) => s.rise_share[s.rise_share.length - 1] ?? 0;
  return file.schools
    .filter((s) => s.in_jump_test && latest(s) >= cutoff)
    .sort((a, b) => latest(b) - latest(a))
    .map((s) => s.school);
}
