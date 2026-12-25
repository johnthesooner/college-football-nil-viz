// What the Trends page is showing, and how that is written in the page address.
import { schoolSlug } from "@/lib/explore/view";
import { ALL_TEAMS, DEPARTMENT, TRENDS, TREND_SCHOOLS, type Money } from "@/lib/trends/data";

export interface TrendView {
  team: string;
  money: Money;
  /** One school to add to the averages. */
  school: string | null;
  /** Show 2024-25 dollars. On unless the reader turns it off. */
  real: boolean;
}

export const DEFAULT_TREND_VIEW: TrendView = { team: ALL_TEAMS, money: "spending", school: null, real: true };

export function getTeamLabel(team: string): string {
  if (team === ALL_TEAMS) return "All teams";
  if (team === DEPARTMENT) return "Whole department";
  return TRENDS.sports.find((s) => s.key === team)?.label ?? team;
}

/** Read a view from the address. Anything missing or unknown falls back to the default. */
export function parseTrendView(params: URLSearchParams): TrendView {
  const team = params.get("team") ?? "";
  const known = team === DEPARTMENT || TRENDS.sports.some((s) => s.key === team);
  return {
    team: known ? team : ALL_TEAMS,
    money: params.get("money") === "revenue" ? "revenue" : "spending",
    school: TREND_SCHOOLS.find((s) => schoolSlug(s) === params.get("school")) ?? null,
    real: params.get("dollars") !== "reported",
  };
}

export function serializeTrendView(view: TrendView): string {
  const params: string[] = [];
  if (view.team !== ALL_TEAMS) params.push(`team=${view.team}`);
  if (view.money !== "spending") params.push(`money=${view.money}`);
  if (view.school) params.push(`school=${schoolSlug(view.school)}`);
  if (!view.real) params.push("dollars=reported");
  return params.join("&");
}
