// The locked forecast and its past-data test.
// Exported from mart_forecast and mart_forecast_test in analytics/. Rules: analytics/protocol/forecast.md.
import forecastJson from "@/data/real/forecast.json";
import { ALL_TEAMS, DEPARTMENT, type Money } from "@/lib/trends/data";

export type Method = "no_growth" | "average_growth" | "slowing_growth";

export interface LockedForecast {
  key: string;
  money: Money;
  season: string;
  horizon: number;
  low: number;
  middle: number;
  high: number;
  locked_on: string;
}

export interface PastTest {
  key: string;
  money: Money;
  /** The last year the method could see. */
  origin: number;
  horizon: number;
  low: number;
  middle: number;
  high: number;
  actual: number;
  inside: boolean;
}

export interface MethodCheck {
  check_name: string;
  method: Method;
  horizon: number;
  tests: number;
  /** Average distance from the middle of the range to the real figure, in logs. */
  average_error: number;
  share_inside: number;
  chosen: boolean;
}

interface ForecastFile {
  locked: LockedForecast[];
  tests: PastTest[];
  checks: MethodCheck[];
}

const file = forecastJson as ForecastFile;

export const LOCKED = file.locked;
export const PAST_TESTS = file.tests;
export const CHECKS = file.checks;
export const MAIN_CHECKS = CHECKS.filter((c) => c.check_name === "main");
export const LOCKED_ON = LOCKED[0].locked_on;
export const FORECAST_SEASON = LOCKED[0].season;
export const HORIZONS = [1, 3, 5, 10] as const;
export const INSIDE_NEEDED = 0.7;

export const SERIES: { key: string; money: Money; label: string }[] = [
  { key: DEPARTMENT, money: "spending", label: "Whole department, spending" },
  { key: DEPARTMENT, money: "revenue", label: "Whole department, revenue" },
  { key: ALL_TEAMS, money: "spending", label: "All teams, spending" },
  { key: "football-men", money: "spending", label: "Football, spending" },
  { key: "basketball-men", money: "spending", label: "Men's basketball, spending" },
  { key: "basketball-women", money: "spending", label: "Women's basketball, spending" },
  { key: "baseball-men", money: "spending", label: "Baseball, spending" },
  { key: "softball-women", money: "spending", label: "Softball, spending" },
];

export const METHOD_LABELS: Record<Method, string> = {
  no_growth: "No growth",
  average_growth: "Average growth",
  slowing_growth: "Slowing growth",
};

export interface HorizonResult {
  horizon: number;
  inside: number;
  tests: number;
  passed: boolean;
}

/** How often the chosen method's range held, at each distance. */
export function getHorizonResults(): HorizonResult[] {
  return HORIZONS.map((horizon) => {
    const tests = PAST_TESTS.filter((t) => t.horizon === horizon);
    const inside = tests.filter((t) => t.inside).length;
    return { horizon, inside, tests: tests.length, passed: inside / tests.length >= INSIDE_NEEDED };
  });
}

/** An average distance in logs, as a percent miss. 0.0939 -> 0.098 */
export function toMiss(error: number): number {
  return Math.exp(error) - 1;
}
