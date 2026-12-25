// The what-if panel: arithmetic on the reader's assumptions, not a forecast.
import { getGroupLine, type Line } from "@/lib/trends/compute";
import { DEPARTMENT, FIRST_FULL, LAST } from "@/lib/trends/data";

export type PayRule = "none" | "cap" | "law";

export interface Assumptions {
  /** Yearly growth after inflation, before direct pay and new TV money. */
  spendingGrowth: number;
  revenueGrowth: number;
  pay: PayRule;
  /** How much of the allowed pay the average school uses. */
  payShare: number;
  /** Share of pay that replaces other spending instead of adding to it. */
  offset: number;
  inflation: number;
  /** New TV money per school each year, in 2024-25 dollars, from the season after ESPN's deal ends. */
  newTv: number;
}

export const FIRST_YEAR = 2025;
export const LAST_YEAR = 2035;
/** The first season after the SEC's deal with ESPN, which runs through 2033-34. */
export const TV_YEAR = 2035;

/** Dollars a school may pay athletes, by the year the season ends. */
export const PAY = {
  capFirst: 20_500_000,
  capSecond: 21_300_000,
  yearlyRise: 0.04,
  lawTotal: 49_100_000,
  lawYear: 2028,
} as const;

function yearlyGrowth(line: Line | null): number {
  const [a, b] = [line?.[FIRST_FULL], line?.[LAST]];
  return a && b ? (b / a) ** (1 / (LAST - FIRST_FULL)) - 1 : 0;
}

const spendingLine = getGroupLine("SEC", DEPARTMENT, "spending", true);
const revenueLine = getGroupLine("SEC", DEPARTMENT, "revenue", true);

export const START = { spending: spendingLine?.[LAST] ?? 0, revenue: revenueLine?.[LAST] ?? 0 };
/** Growth a year since 2003-04, after inflation. */
export const PAST_GROWTH = { spending: yearlyGrowth(spendingLine), revenue: yearlyGrowth(revenueLine) };

const half = (g: number) => Math.round((g / 2) * 1000) / 1000;

export const DEFAULTS: Assumptions = {
  spendingGrowth: half(PAST_GROWTH.spending),
  revenueGrowth: half(PAST_GROWTH.revenue),
  pay: "cap",
  payShare: 1,
  offset: 0,
  inflation: 0.025,
  newTv: 0,
};

/** The most a school may pay athletes in a season, in that season's dollars. */
export function getPayLimit(rule: PayRule, year: number): number {
  if (rule === "none" || year < 2026) return 0;
  const cap = year === 2026 ? PAY.capFirst : PAY.capSecond * (1 + PAY.yearlyRise) ** (year - 2027);
  if (rule === "cap" || year < PAY.lawYear) return cap;
  return PAY.lawTotal * (1 + PAY.yearlyRise) ** (year - PAY.lawYear);
}

export interface WhatIfYear {
  year: number;
  season: string;
  /** All in 2024-25 dollars. */
  spending: number;
  revenue: number;
  pay: number;
  gap: number;
}

export function project(a: Assumptions): WhatIfYear[] {
  return Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, n) => {
    const year = FIRST_YEAR + n;
    const pay = (getPayLimit(a.pay, year) * a.payShare) / (1 + a.inflation) ** n;
    const spending = START.spending * (1 + a.spendingGrowth) ** n + pay * (1 - a.offset);
    const revenue = START.revenue * (1 + a.revenueGrowth) ** n + (year >= TV_YEAR ? a.newTv : 0);
    return { year, season: `${year - 1}-${String(year).slice(2)}`, spending, revenue, pay, gap: revenue - spending };
  });
}

const RANGES: Record<keyof Omit<Assumptions, "pay">, [string, number, number]> = {
  spendingGrowth: ["costs", -0.02, 0.08],
  revenueGrowth: ["income", -0.02, 0.08],
  payShare: ["used", 0, 1],
  offset: ["offset", 0, 1],
  inflation: ["inflation", 0, 0.06],
  newTv: ["tv", 0, 100_000_000],
};
const NUMBERS = Object.entries(RANGES) as [keyof typeof RANGES, [string, number, number]][];

/** Read assumptions from the address. Anything missing or out of range falls back to the default. */
export function parseAssumptions(params: URLSearchParams): Assumptions {
  const out = { ...DEFAULTS };
  for (const [key, [name, low, high]] of NUMBERS) {
    const raw = params.get(name);
    const value = Number(raw);
    if (raw !== null && raw !== "" && Number.isFinite(value) && value >= low && value <= high) out[key] = value;
  }
  const pay = params.get("pay");
  if (pay === "none" || pay === "cap" || pay === "law") out.pay = pay;
  return out;
}

export function serializeAssumptions(a: Assumptions): string {
  const params = NUMBERS.filter(([key]) => a[key] !== DEFAULTS[key]).map(([key, [name]]) => `${name}=${a[key]}`);
  if (a.pay !== DEFAULTS.pay) params.push(`pay=${a.pay}`);
  return params.join("&");
}
