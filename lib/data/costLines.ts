// General cost lines at the 15 public schools, and the jump test at every cutoff.
// Exported from fct_school_cost_lines and mart_jump_test in analytics/.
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

interface CostLinesFile {
  years: number[];
  schools: SchoolCostLines[];
  jump_test: JumpTestRow[];
}

const file = costLinesJson as CostLinesFile;

export const COST_YEARS = file.years;
/** The first year has nothing before it to compare with. */
export const JUMP_YEARS = file.years.slice(1);
export const JUMP_TEST_ROWS = file.jump_test;
export const PRESET_ROW = file.jump_test.findIndex((r) => r.is_rule_set_in_advance);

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
