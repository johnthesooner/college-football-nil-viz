// What the Explore page is showing, and how that is written in the page address.
import { ALL_TEAMS, EXPLORE, FIRST_SEASON, LATEST_SEASON, SCHOOLS, SEASONS } from "@/lib/explore/data";

export type MeasureKey = "spending" | "growth" | "share" | "per-athlete" | "athletes" | "revenue";

export interface Measure {
  key: MeasureKey;
  label: string;
  unit: "usd" | "percent" | "count";
  /** Whether the inflation switch changes it. */
  dollars: boolean;
}

export const MEASURES: readonly Measure[] = [
  { key: "spending", label: "Spending", unit: "usd", dollars: true },
  { key: "growth", label: `Growth since ${FIRST_SEASON}`, unit: "percent", dollars: true },
  { key: "share", label: "Share of the school's team spending", unit: "percent", dollars: false },
  { key: "per-athlete", label: "Spending per athlete", unit: "usd", dollars: true },
  { key: "athletes", label: "Athletes", unit: "count", dollars: false },
  { key: "revenue", label: "Revenue", unit: "usd", dollars: true },
];

export const MAX_SCHOOLS = 3;

export interface View {
  /** A sport key, or "all" for every team together. */
  sport: string;
  measure: MeasureKey;
  season: string;
  /**
   * Highlighted schools. A school's place in the list is its color, so removing one
   * leaves a gap (null) and the others keep theirs.
   */
  schools: (string | null)[];
  /** Show 2024-25 dollars. */
  real: boolean;
}

export const DEFAULT_VIEW: View = {
  sport: "softball-women",
  measure: "spending",
  season: LATEST_SEASON,
  schools: ["Oklahoma", "Texas"],
  real: false,
};

export function getMeasure(key: MeasureKey): Measure {
  return MEASURES.find((m) => m.key === key) ?? MEASURES[0];
}

export function getSportLabel(sport: string): string {
  if (sport === ALL_TEAMS) return "All teams";
  return EXPLORE.sports.find((s) => s.key === sport)?.label ?? sport;
}

/** "Texas A&M" -> "texas-am" */
export function schoolSlug(school: string): string {
  return school.toLowerCase().replace(/&/g, "").replace(/\s+/g, "-");
}

const SCHOOL_BY_SLUG = new Map(SCHOOLS.map((s) => [schoolSlug(s), s]));

/** Fix combinations that have no answer, whatever they came from. */
export function normalizeView(view: View): View {
  const next = { ...view };
  // All of a school's teams are always 100% of its team spending.
  if (next.sport === ALL_TEAMS && next.measure === "share") next.measure = "spending";
  // Growth is measured from the first season, where it is always zero.
  if (next.measure === "growth" && next.season === FIRST_SEASON) next.season = LATEST_SEASON;
  return next;
}

/** Read a view from the address. Anything missing or unknown falls back to the default. */
export function parseView(params: URLSearchParams): View {
  const sport = params.get("sport") ?? "";
  const measure = params.get("measure") ?? "";
  const season = params.get("season") ?? "";
  const schools = params.get("schools");
  return normalizeView({
    sport:
      sport === ALL_TEAMS || EXPLORE.sports.some((s) => s.key === sport) ? sport : DEFAULT_VIEW.sport,
    measure: MEASURES.find((m) => m.key === measure)?.key ?? DEFAULT_VIEW.measure,
    season: SEASONS.includes(season) ? season : DEFAULT_VIEW.season,
    schools: schools === null ? DEFAULT_VIEW.schools : parseSchools(schools),
    real: params.get("dollars") === "2025",
  });
}

function parseSchools(value: string): (string | null)[] {
  const seen = new Set<string>();
  const slots = value
    .split(",")
    .slice(0, MAX_SCHOOLS)
    .map((slug) => {
      const school = SCHOOL_BY_SLUG.get(slug.trim().toLowerCase());
      if (!school || seen.has(school)) return null;
      seen.add(school);
      return school;
    });
  return trimGaps(slots);
}

function trimGaps(slots: (string | null)[]): (string | null)[] {
  let end = slots.length;
  while (end > 0 && slots[end - 1] === null) end--;
  return slots.slice(0, end);
}

/** Write a view as a query string, leaving out anything at its default. */
export function serializeView(view: View): string {
  const params: string[] = [];
  if (view.sport !== DEFAULT_VIEW.sport) params.push(`sport=${view.sport}`);
  if (view.measure !== DEFAULT_VIEW.measure) params.push(`measure=${view.measure}`);
  if (view.season !== DEFAULT_VIEW.season) params.push(`season=${view.season}`);
  const slots = (schools: (string | null)[]) => schools.map((s) => (s ? schoolSlug(s) : "")).join(",");
  if (slots(view.schools) !== slots(DEFAULT_VIEW.schools)) params.push(`schools=${slots(view.schools)}`);
  if (view.real) params.push("dollars=2025");
  return params.join("&");
}

/** Add or remove a highlighted school. Does nothing when every slot is taken. */
export function toggleSchool(schools: (string | null)[], school: string): (string | null)[] {
  if (schools.includes(school)) return trimGaps(schools.map((s) => (s === school ? null : s)));
  const gap = schools.indexOf(null);
  if (gap >= 0) return schools.map((s, i) => (i === gap ? school : s));
  return schools.length < MAX_SCHOOLS ? [...schools, school] : schools;
}
