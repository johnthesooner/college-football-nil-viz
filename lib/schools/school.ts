// Everything a school's own page shows. Built from the same functions as Explore and the
// front page, and checked against the SQL tables (npm run analytics:check).
import { BUDGET_TEAMS } from "@/lib/data/budgetTest";
import { getEarlierJumps, getSchoolCostLines, type SchoolCostLines } from "@/lib/data/costLines";
import { getFinanceSummary, getRise, getSchoolFinances } from "@/lib/data/finances";
import {
  formatDollars,
  getPriceGrowth,
  getViewData,
  getViewNotes,
  ordinal,
  rankSchools,
  type RankedSchool,
  type ViewData,
} from "@/lib/explore/compute";
import { ALL_TEAMS, EXPLORE, LATEST_SEASON, SCHOOLS, SEASONS } from "@/lib/explore/data";
import { DEFAULT_VIEW, schoolSlug, serializeView, type MeasureKey, type View } from "@/lib/explore/view";
import type { SchoolFinance } from "@/lib/types";
import { joinWords, lowerFirst } from "@/lib/utils";

/** Below this many schools, a rank or a median says little, so it can't be a highlight. */
export const MIN_SCHOOLS_TO_RANK = 5;

export interface Standing {
  value: number;
  rank: number;
  /** Schools ranked. */
  of: number;
  median: number;
}

export interface SchoolTeam {
  sport: string;
  label: string;
  spending: Standing;
  /** Spending against the median: 2 is twice as much. */
  ratio: number;
  /** Every school's spending against the same median, this one included. */
  field: { school: string; ratio: number }[];
  /** Null for a team without a budget in the first season. */
  growth: Standing | null;
  /** Change in average national points, for teams in the budget test. */
  points_change: number | null;
}

export interface SchoolProfile {
  school: string;
  slug: string;
  /** Null for Vanderbilt, which is private. */
  finance: SchoolFinance | null;
  lines: SchoolCostLines | null;
  /** All team budgets added together. */
  total: Standing;
  growth: Standing;
  /** Largest budget first. */
  teams: SchoolTeam[];
  /** Share of athletic spending the school leaves off its teams. */
  unassigned: number;
  notes: string[];
}

export const SCHOOL_SLUGS = SCHOOLS.map(schoolSlug);

const viewOf = (sport: string, measure: MeasureKey, schools: string[] = []): View => ({
  ...DEFAULT_VIEW,
  sport,
  measure,
  season: LATEST_SEASON,
  schools,
});

function standing(ranked: RankedSchool[], data: ViewData, school: string): Standing | null {
  const row = ranked.find((r) => r.school === school);
  const median = data.median[SEASONS.length - 1];
  return row && median !== null ? { value: row.value, rank: row.rank, of: ranked.length, median } : null;
}

function getStanding(school: string, sport: string, measure: MeasureKey): Standing | null {
  const data = getViewData(viewOf(sport, measure));
  return standing(rankSchools(data, LATEST_SEASON), data, school);
}

function getTeam(school: string, sport: string, label: string): SchoolTeam[] {
  const data = getViewData(viewOf(sport, "spending"));
  const ranked = rankSchools(data, LATEST_SEASON);
  const spending = standing(ranked, data, school);
  if (!spending) return [];
  return [
    {
      sport,
      label,
      spending,
      ratio: spending.value / spending.median,
      field: ranked.map((r) => ({ school: r.school, ratio: r.value / spending.median })),
      growth: getStanding(school, sport, "growth"),
      points_change: BUDGET_TEAMS.find((t) => t.school === school && t.sport === sport)?.points_change ?? null,
    },
  ];
}

export function getSchoolProfile(slug: string): SchoolProfile | null {
  const school = SCHOOLS.find((s) => schoolSlug(s) === slug);
  if (!school) return null;
  const total = getStanding(school, ALL_TEAMS, "spending");
  const growth = getStanding(school, ALL_TEAMS, "growth");
  const unassigned = EXPLORE.spending_not_by_team.find((s) => s.school === school);
  if (!total || !growth || !unassigned) throw new Error(`${school} has no team totals`);
  return {
    school,
    slug,
    finance: getSchoolFinances().find((s) => s.school === school) ?? null,
    lines: getSchoolCostLines(school),
    total,
    growth,
    teams: EXPLORE.sports
      .flatMap((s) => getTeam(school, s.key, s.label))
      .sort((a, b) => b.spending.value - a.spending.value),
    unassigned: unassigned.latest,
    // The first note is about totals, which the page covers in its own words.
    notes: getViewNotes(viewOf(ALL_TEAMS, "spending", [school])).slice(1),
  };
}

/** Jumps before fiscal 2025, in a sentence. It goes beside every 2025 jump, or lack of one. */
export function describeEarlierJumps(school: string): string {
  const years = getEarlierJumps(school);
  return years.length > 0 ? `General costs also jumped in ${joinWords(years.map(String))}.` : "General costs had not jumped since at least 2020.";
}

/** Where the school's athlete pay shows up, in a sentence or two. */
export function describeRecord({ school, finance }: Pick<SchoolProfile, "school" | "finance">): string {
  if (!finance) return `${school} is private, so its NCAA financial report is not covered here.`;
  const rise = getRise(finance);
  const line = lowerFirst(finance.general_line ?? "");
  if (finance.athlete_pay_line > 0) {
    const alone = getFinanceSummary().on_pay_line.length === 1 ? ", the only public SEC school to use it" : "";
    const also = rise === null ? "" : ` Its ${line} costs also rose ${formatDollars(rise)}.`;
    return `${school} recorded ${formatDollars(finance.athlete_pay_line)} on the athlete-pay line in fiscal 2025${alone}.${also}`;
  }
  return rise === null
    ? `${school} shows $0 on the athlete-pay line for fiscal 2025, and its general costs did not jump that year.`
    : `${school} shows $0 on the athlete-pay line for fiscal 2025, while its ${line} costs rose ${formatDollars(rise)}.`;
}

export function describeBudgets({ teams, total }: Pick<SchoolProfile, "teams" | "total">): string {
  return `Its ${teams.length} team budgets add up to ${formatDollars(total.value)}, ${ordinal(total.rank)} of ${total.of} in the conference.`;
}

export interface Highlights {
  highest: SchoolTeam;
  lowest: SchoolTeam;
  fastest: SchoolTeam & { growth: Standing };
}

/** The teams that stand out, among sports with enough schools to compare. */
export function getHighlights(teams: SchoolTeam[]): Highlights {
  const compared = teams.filter((t) => t.spending.of >= MIN_SCHOOLS_TO_RANK);
  const byRatio = [...compared].sort((a, b) => b.ratio - a.ratio);
  const byGrowth = compared
    .filter((t): t is Highlights["fastest"] => t.growth !== null)
    .sort((a, b) => b.growth.value - a.growth.value);
  return { highest: byRatio[0], lowest: byRatio[byRatio.length - 1], fastest: byGrowth[0] };
}

/** Rise in consumer prices over the same seasons as the growth figures. */
export const PRICE_GROWTH = getPriceGrowth(LATEST_SEASON);

/** Explore, opened on one sport with the school highlighted. */
export function exploreHref(school: string, sport: string = ALL_TEAMS): string {
  return `/explore?${serializeView(viewOf(sport, "spending", [school]))}`;
}
