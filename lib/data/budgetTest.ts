// The budget test: did teams whose budgets grew faster improve more?
// Exported from mart_budget_test and mart_budget_test_teams in analytics/.
import budgetTestJson from "@/data/real/budget_test.json";
import { EXPLORE } from "@/lib/explore/data";

export interface BudgetCheck {
  check_name: string;
  teams: number;
  sports: number;
  schools: number;
  correlation: number;
  correlation_low: number;
  correlation_high: number;
  points_gap: number | null;
  points_gap_low: number | null;
  points_gap_high: number | null;
  /** Only the main test has a verdict. */
  verdict: string | null;
}

export interface BudgetTeam {
  school: string;
  sport: string;
  /** Oklahoma suggested the idea, so its teams are not in the main test. */
  is_oklahoma: boolean;
  /** Average spending in 2022-25 against 2018-20: 0.4 is a 40% rise. */
  budget_growth: number;
  /** Change in average Directors' Cup points. */
  points_change: number;
  /** Place within the sport, from 0 (lowest) to 1 (highest). */
  budget_rank: number;
  finish_rank: number;
}

export interface SportCorrelation {
  sport: string;
  label: string;
  teams: number;
  correlation: number;
}

interface BudgetTestFile {
  checks: BudgetCheck[];
  left_out: { type: string; lowest: number; highest: number }[];
  by_sport: SportCorrelation[];
  teams: BudgetTeam[];
}

const file = budgetTestJson as BudgetTestFile;

/** The main test inside each sport, strongest first. Too few teams each to judge alone. */
export const BY_SPORT = file.by_sport;
export const BUDGET_TEAMS = file.teams;
export const TESTED_TEAMS = file.teams.filter((t) => !t.is_oklahoma);

export function getCheck(name: string): BudgetCheck {
  const check = file.checks.find((c) => c.check_name === name);
  if (!check) throw new Error(`No budget check named ${name}`);
  return check;
}

export function getLeftOut(type: "school" | "sport") {
  const row = file.left_out.find((l) => l.type === type);
  if (!row) throw new Error(`No left-out range for ${type}`);
  return row;
}

/** Sports in the test, by the name the site shows. */
export const TESTED_SPORTS = EXPLORE.sports.filter((s) => TESTED_TEAMS.some((t) => t.sport === s.key));

/** The side checks fixed before the test was run, in the order of the rules. */
export const SIDE_CHECKS: { name: string; label: string }[] = [
  { name: "year_later", label: "Results a year later" },
  { name: "same_starting_point", label: "Same starting point" },
  { name: "without_football", label: "Without football" },
  { name: "dollar_growth", label: "Growth in dollars, not percent" },
  { name: "with_oklahoma", label: "With Oklahoma added" },
];
