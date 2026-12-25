// Turns the exported averages into what the Trends page shows. No React.
import {
  FIRST_FULL,
  LAST,
  TITLE_GAMES,
  TRENDS,
  TREND_SEASONS,
  type GroupTrend,
  type Money,
  type TitleGame,
} from "@/lib/trends/data";
import { getTeamLabel, type TrendView } from "@/lib/trends/view";
import { formatMillions, lowerFirst } from "@/lib/utils";

export type Line = (number | null)[];

function inDollars(values: Line, real: boolean): Line {
  return values.map((v, i) => (v === null ? null : real ? v * TRENDS.to_2025_dollars[i] : v));
}

export function getGroupLine(group: GroupTrend["group"], team: string, money: Money, real: boolean): Line | null {
  const found = TRENDS.groups.find((g) => g.group === group && g.key === team);
  return found ? inDollars(found[money], real) : null;
}

export function getSchoolLine(school: string, team: string, money: Money, real: boolean): Line | null {
  const found = TRENDS.schools.find((s) => s.school === school && s.key === team);
  return found ? inDollars(found[money], real) : null;
}

export interface TrendData {
  sec: Line;
  /** Null for the whole department, which the comparison group doesn't have. */
  others: Line | null;
  school: Line | null;
}

export function getTrendData(view: TrendView): TrendData {
  return {
    sec: getGroupLine("SEC", view.team, view.money, view.real) ?? [],
    others: getGroupLine("Other FBS", view.team, view.money, view.real),
    school: view.school ? getSchoolLine(view.school, view.team, view.money, view.real) : null,
  };
}

/** How many times larger the last season is than an earlier one. */
export function getMultiple(line: Line | null, from = FIRST_FULL, to = LAST): number | null {
  const [a, b] = [line?.[from], line?.[to]];
  return a && b ? b / a : null;
}

/** Share of SEC teams in the latest season whose revenue equals spending to the dollar. */
export function getMatchingShare(team: string): number | null {
  return TRENDS.groups.find((g) => g.group === "SEC" && g.key === team)?.matching[LAST] ?? null;
}

/** One sentence that says what the chart shows. */
export function describeTrend(view: TrendView, data: TrendData): string {
  const [from, to] = [data.sec[FIRST_FULL], data.sec[LAST]];
  const what = view.team === "all-teams" || view.team === "department" ? "school" : "team";
  const subject =
    view.team === "all-teams"
      ? `The average SEC school's team ${view.money}`
      : view.team === "department"
        ? `The average SEC athletic department's ${view.money}`
        : `The average SEC ${lowerFirst(getTeamLabel(view.team))} team's ${view.money}`;
  if (!from || !to) return `${subject} isn't available for the full period.`;
  const others = getMultiple(data.others);
  const dollars = view.real ? "after inflation" : "before inflation";
  const compare = others ? ` At other top-division schools the average ${what} grew to ${others.toFixed(1)} times.` : "";
  return `${subject} went from ${formatMillions(from)} in ${TREND_SEASONS[FIRST_FULL]} to ${formatMillions(to)} in ${TREND_SEASONS[LAST]}, ${(to / from).toFixed(1)} times as much ${dollars}.${compare}`;
}

export interface SportGrowth {
  key: string;
  label: string;
  from: number;
  to: number;
  multiple: number;
  matching: number;
}

/** Every sport's growth in average spending since the first full season, after inflation. */
export function getSportGrowth(): SportGrowth[] {
  return TRENDS.sports
    .flatMap((s) => {
      const line = getGroupLine("SEC", s.key, "spending", true);
      const [from, to] = [line?.[FIRST_FULL], line?.[LAST]];
      return from && to ? [{ ...s, from, to, multiple: to / from, matching: getMatchingShare(s.key) ?? 0 }] : [];
    })
    .sort((a, b) => b.multiple - a.multiple);
}

export function getTitleGames(sport: string): TitleGame[] {
  return TITLE_GAMES.filter((g) => g.sport === sport);
}

export function getViewers(sport: string, year: number): number | null {
  return TITLE_GAMES.find((g) => g.sport === sport && g.year === year)?.viewers ?? null;
}

/** Everything in the view, one row per season. */
export function toTrendCsv(view: TrendView, data: TrendData): string {
  const columns = [
    ["SEC average", data.sec],
    ...(data.others ? [["Other FBS average", data.others]] : []),
    ...(view.school && data.school ? [[view.school, data.school]] : []),
  ] as [string, Line][];
  const cell = (v: number | null | undefined) => (v === null || v === undefined ? "" : String(Math.round(v)));
  return [
    ["Season", ...columns.map(([name]) => name)].join(","),
    ...TREND_SEASONS.map((season, i) => [season, ...columns.map(([, line]) => cell(line[i]))].join(",")),
  ].join("\n");
}
