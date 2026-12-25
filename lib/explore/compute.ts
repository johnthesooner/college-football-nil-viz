// The numbers behind each Explore view. Pure functions, checked against the SQL the
// page shows (npm run check:queries).
import {
  ALL_TEAMS,
  EXPLORE,
  FIRST_SEASON,
  LATEST_SEASON,
  SCHOOLS,
  SEASONS,
  type ExploreTeam,
} from "@/lib/explore/data";
import { getMeasure, getSportLabel, type MeasureKey, type View } from "@/lib/explore/view";
import { formatNumber, joinWords, lowerFirst } from "@/lib/utils";

export interface SchoolSeries {
  school: string;
  /** One value per season. Null when the school had no team. */
  values: (number | null)[];
}

export interface ViewData {
  series: SchoolSeries[];
  /** Median of the schools with a team, by season. */
  median: (number | null)[];
}

export interface RankedSchool {
  school: string;
  value: number;
  /** 1 is the highest. Ties share a rank. */
  rank: number;
}

type Column = "spending" | "revenue" | "athletes";

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** One school's figures for the sport, or for all its teams added together. */
function totals(school: string, sport: string, column: Column, real: boolean): (number | null)[] {
  const teams: ExploreTeam[] = EXPLORE.teams.filter(
    (t) => t.school === school && (sport === ALL_TEAMS || t.sport === sport),
  );
  return SEASONS.map((_, i) => {
    const values = teams.map((t) => t[column][i]).filter((v): v is number => v !== null);
    if (values.length === 0) return null;
    const factor = real && column !== "athletes" ? EXPLORE.to_2025_dollars[i] : 1;
    return values.reduce((sum, v) => sum + (factor === 1 ? v : Math.round(v * factor)), 0);
  });
}

function schoolValues(school: string, view: View): (number | null)[] {
  const spending = () => totals(school, view.sport, "spending", view.real);
  switch (view.measure) {
    case "spending":
      return spending();
    case "revenue":
      return totals(school, view.sport, "revenue", view.real);
    case "athletes":
      return totals(school, view.sport, "athletes", false);
    case "per-athlete": {
      const athletes = totals(school, view.sport, "athletes", false);
      return spending().map((v, i) => (v !== null && athletes[i] ? v / athletes[i] : null));
    }
    case "share": {
      const all = totals(school, ALL_TEAMS, "spending", false);
      return totals(school, view.sport, "spending", false).map((v, i) =>
        v !== null && all[i] ? v / all[i] : null,
      );
    }
    case "growth": {
      const values = spending();
      const first = values[0];
      return values.map((v) => (v !== null && first ? v / first - 1 : null));
    }
  }
}

export function getViewData(view: View): ViewData {
  const series = SCHOOLS.map((school) => ({ school, values: schoolValues(school, view) })).filter((s) =>
    s.values.some((v) => v !== null),
  );
  return {
    series,
    median: SEASONS.map((_, i) =>
      median(series.map((s) => s.values[i]).filter((v): v is number => v !== null)),
    ),
  };
}

/** Schools with a value in the season, highest first. */
export function rankSchools(data: ViewData, season: string): RankedSchool[] {
  const i = SEASONS.indexOf(season);
  const rows = data.series.flatMap((s) => {
    const value = s.values[i];
    return value === null ? [] : [{ school: s.school, value }];
  });
  return rows
    .map((r) => ({ ...r, rank: 1 + rows.filter((o) => o.value > r.value).length }))
    .sort((a, b) => a.rank - b.rank || a.school.localeCompare(b.school));
}

/** Three figures at every size, so a column of amounts lines up: $152M, $58.1M, $4.10M, $186K. */
export function formatDollars(value: number): string {
  const size = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  for (const [unit, suffix] of [
    [1e6, "M"],
    [1e3, "K"],
  ] as const) {
    // 999,600 rounds to $1.00M, not $1000K.
    if (size >= unit * 0.9995) {
      const scaled = size / unit;
      return `${sign}$${scaled.toFixed(scaled >= 99.95 ? 0 : scaled >= 9.995 ? 1 : 2)}${suffix}`;
    }
  }
  return `${sign}$${Math.round(size)}`;
}

export function formatValue(value: number | null, measure: MeasureKey): string {
  if (value === null) return "–";
  switch (getMeasure(measure).unit) {
    case "usd":
      return formatDollars(value);
    case "percent":
      return measure === "growth" ? formatChange(value) : `${(value * 100).toFixed(1)}%`;
    case "count":
      return formatNumber(Math.round(value * 10) / 10);
  }
}

/** 0.034 -> "+3.4 pts" */
function formatPoints(change: number): string {
  const points = Math.round(change * 1000) / 10;
  return `${points > 0 ? "+" : points < 0 ? "-" : ""}${Math.abs(points).toFixed(1)} pts`;
}

/** 0.523 -> "+52%" */
export function formatChange(value: number): string {
  const percent = Math.round(value * 100);
  return `${percent > 0 ? "+" : percent < 0 ? "-" : ""}${formatNumber(Math.abs(percent))}%`;
}

function times(ratio: number): string {
  return `${ratio.toFixed(1)} times`;
}

function dollarsNote(view: View): string {
  return view.real && getMeasure(view.measure).dollars ? ", in 2024-25 dollars" : "";
}

/** One or two sentences that say what the view shows. */
export function describeView(view: View, data: ViewData): string {
  const ranked = rankSchools(data, view.season);
  if (ranked.length === 0) return "No school had this team in this season.";
  const sport = getSportLabel(view.sport);
  const inSport = view.sport === ALL_TEAMS ? "on its teams" : `on ${lowerFirst(sport)}`;
  const top = ranked[0];
  const middle = data.median[SEASONS.indexOf(view.season)] ?? 0;
  const value = formatValue(top.value, view.measure);
  const against =
    ranked.length > 2 && middle > 0 ? `, ${times(top.value / middle)} the conference median` : "";
  const note = dollarsNote(view);
  const lead: Record<MeasureKey, string> = {
    spending: `${top.school} spent the most ${inSport} in ${view.season}: ${value}${against}${note}.`,
    growth: `${top.school}'s ${view.sport === ALL_TEAMS ? "combined team" : lowerFirst(sport)} budget grew the most by ${view.season}: ${value} since ${FIRST_SEASON}${note}. The median change was ${formatChange(middle)}.`,
    share: `${top.school} put the largest share of its team spending into ${lowerFirst(sport)} in ${view.season}: ${value}. The median was ${formatValue(middle, "share")}.`,
    "per-athlete": `${top.school} spent the most per athlete ${inSport} in ${view.season}: ${value}${against}${note}.`,
    athletes: `${top.school} had the most athletes ${inSport} in ${view.season}: ${value}. The median was ${formatValue(middle, "athletes")}.`,
    revenue: `${top.school} reported the most revenue ${view.sport === ALL_TEAMS ? "from its teams" : `from ${lowerFirst(sport)}`} in ${view.season}: ${value}${against}${note}.`,
  };
  const focus = view.schools
    .filter((s): s is string => s !== null && s !== top.school)
    .flatMap((s) => {
      const row = ranked.find((r) => r.school === s);
      return row ? [`${s} ranked ${ordinal(row.rank)} of ${ranked.length} at ${formatValue(row.value, view.measure)}`] : [];
    });
  return focus.length > 0 ? `${lead[view.measure]} ${focus.join(", and ")}.` : lead[view.measure];
}

function wholePercent(share: number): string {
  return `${Math.round(share * 100)}%`;
}

export function ordinal(n: number): string {
  const tens = n % 100;
  const suffix = tens >= 11 && tens <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th");
  return `${n}${suffix}`;
}

/** Limits that apply to this view in particular. */
export function getViewNotes(view: View): string[] {
  const notes: string[] = [];
  const i = SEASONS.indexOf(view.season);
  if (view.measure === "revenue") {
    const teams = EXPLORE.teams.filter(
      (t) => (view.sport === ALL_TEAMS || t.sport === view.sport) && t.spending[i] !== null,
    );
    const equal = teams.filter((t) => t.revenue[i] === t.spending[i]).length;
    if (equal > 0) {
      notes.push(
        `${equal} of these ${teams.length} teams reported revenue equal to spending, to the dollar, in ${view.season}. That usually means the school filled the gap with university money, so revenue does not show whether a team pays for itself.`,
      );
    }
  }
  if (view.sport === ALL_TEAMS && getMeasure(view.measure).dollars) {
    const latest = EXPLORE.spending_not_by_team.map((s) => s.latest);
    const range = `${wholePercent(Math.min(...latest))} to ${wholePercent(Math.max(...latest))}`;
    notes.push(
      `This adds up team budgets only. In ${LATEST_SEASON}, schools left ${range} of their athletic spending unassigned to any team, so it is not a school's total.`,
    );
  }
  const gaps = EXPLORE.report_gaps.filter((g) => view.schools.includes(g.school));
  if (gaps.length > 0 && view.measure !== "athletes" && view.measure !== "revenue") {
    const each = gaps.map(
      (g, i) =>
        `${wholePercent(Math.abs(g.median_gap))} ${g.median_gap > 0 ? "above" : "below"} ${g.school}'s${i === 0 ? " NCAA report" : ""}`,
    );
    notes.push(
      `Schools also report team spending to the NCAA, and the two reports don't always agree. The federal figures used here typically run ${joinWords(each)}, so a close ranking could change.`,
    );
  }
  const track = EXPLORE.sports.find((s) => s.key === view.sport)?.counts_athletes_more_than_once;
  if ((view.measure === "athletes" || view.measure === "per-athlete") && (track || view.sport === ALL_TEAMS)) {
    notes.push(
      "Track counts the same runner up to three times (cross country, indoor and outdoor), so its athlete counts run high and its spending per athlete runs low.",
    );
  }
  return notes;
}

/** The view as a table: one row per school, one column per season. */
export function toCsv(view: View, data: ViewData): string {
  const measure = getMeasure(view.measure);
  const digits = measure.unit === "percent" ? 4 : 0;
  const cell = (v: number | null) => (v === null ? "" : v.toFixed(digits));
  const quote = (text: string) => (/[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text);
  const dollars = view.real && measure.dollars ? " (2024-25 dollars)" : "";
  return [
    ["school", "team", "measure", ...SEASONS],
    ...data.series.map((s) => [s.school, getSportLabel(view.sport), measure.label + dollars, ...s.values.map(cell)]),
    ["SEC median", getSportLabel(view.sport), measure.label + dollars, ...data.median.map(cell)],
  ]
    .map((row) => row.map(quote).join(","))
    .join("\n");
}

export interface Tile {
  label: string;
  value: string;
  caption: string;
}

/** Growth in consumer prices from the first season to the given one. */
export function getPriceGrowth(season: string): number {
  const i = SEASONS.indexOf(season);
  return EXPLORE.to_2025_dollars[0] / EXPLORE.to_2025_dollars[i] - 1;
}

/** Four headline figures for the season. */
export function getTiles(view: View, data: ViewData): Tile[] {
  const ranked = rankSchools(data, view.season);
  if (ranked.length === 0) return [];
  const i = SEASONS.indexOf(view.season);
  const middle = data.median[i];
  const top = ranked[0];
  const bottom = ranked[ranked.length - 1];
  const show = (v: number | null) => formatValue(v, view.measure);
  return [
    {
      label: "Conference median",
      value: show(middle),
      caption: `${ranked.length} ${ranked.length === 1 ? "school" : "schools"}, ${view.season}`,
    },
    { label: "Highest", value: show(top.value), caption: top.school },
    { label: "Lowest", value: show(bottom.value), caption: bottom.school },
    changeTile(view, data, ranked),
  ];
}

function changeTile(view: View, data: ViewData, ranked: RankedSchool[]): Tile {
  const i = SEASONS.indexOf(view.season);
  const first = data.median[0];
  const middle = data.median[i];
  if (view.measure === "growth") {
    if (!view.real) {
      return {
        label: "Consumer prices",
        value: formatChange(getPriceGrowth(view.season)),
        caption: `Rise since ${FIRST_SEASON}, for comparison`,
      };
    }
    return {
      label: "Beat inflation",
      value: `${ranked.filter((r) => r.value > 0).length} of ${ranked.length}`,
      caption: `Budgets that grew after inflation`,
    };
  }
  const label = "Change in median";
  const caption = `Since ${FIRST_SEASON}${view.real && getMeasure(view.measure).dollars ? ", after inflation" : ""}`;
  if (first === null || middle === null || first === 0) return { label, value: "–", caption };
  if (view.measure === "share") {
    return { label, value: formatPoints(middle - first), caption };
  }
  return { label, value: formatChange(middle / first - 1), caption };
}

/** Change from the first season to the last, for the table. Null when either is missing. */
export function getChange(series: SchoolSeries, measure: MeasureKey): number | null {
  const first = series.values[0];
  const last = series.values[series.values.length - 1];
  if (first === null || last === null || measure === "growth") return null;
  if (measure === "share") return last - first;
  return first === 0 ? null : last / first - 1;
}

export function formatTableChange(change: number | null, measure: MeasureKey): string {
  if (change === null) return "–";
  if (measure !== "share") return formatChange(change);
  return formatPoints(change);
}
