// Spending and revenue since 2000-01, and title-game audiences.
// Exported from mart_trends, fct_team_history and mart_title_game_viewers in analytics/.
import trendsJson from "@/data/real/trends.json";
import viewersJson from "@/data/real/viewers.json";

export type Money = "spending" | "revenue";
type Series = (number | null)[];

export interface GroupTrend {
  group: "SEC" | "Other FBS";
  key: string;
  /** Schools or teams in the average, by season. */
  counted: Series;
  spending: Series;
  revenue: Series;
  /** Share of SEC teams whose revenue equals spending to the dollar. */
  matching: Series;
}

export interface SchoolTrend {
  school: string;
  key: string;
  spending: Series;
  revenue: Series;
}

export interface MoneyEvent {
  season: string;
  label: string;
  text: string;
  source_name: string;
  source_url: string;
}

interface TrendsFile {
  seasons: string[];
  to_2025_dollars: number[];
  other_schools: number;
  events: MoneyEvent[];
  gaps: { school: string; season: string }[];
  matching_revenue: number[];
  sports: { key: string; label: string }[];
  groups: GroupTrend[];
  schools: SchoolTrend[];
}

export interface TitleGame {
  sport: string;
  year: number;
  /** Null when no published figure could be checked. */
  viewers: number | null;
  network: string | null;
  counted: string;
  source_name: string | null;
  source_url: string | null;
  source_date: string | null;
  other_count: number | null;
  other_source_name: string | null;
  other_source_url: string | null;
  note: string | null;
}

export const TRENDS = trendsJson as TrendsFile;
export const TITLE_GAMES = (viewersJson as { games: TitleGame[] }).games;

export const TREND_SEASONS = TRENDS.seasons;
export const LAST = TREND_SEASONS.length - 1;
/** The first season when nearly every school's file is complete. */
export const FIRST_FULL = TREND_SEASONS.indexOf("2003-04");
export const ALL_TEAMS = "all-teams";
export const DEPARTMENT = "department";
export const TREND_SCHOOLS = [...new Set(TRENDS.schools.map((s) => s.school))];

export const EVENTS: { sport: string; label: string; event: string }[] = [
  { sport: "football-men", label: "Football", event: "National championship game" },
  { sport: "basketball-men", label: "Men's basketball", event: "NCAA final" },
  { sport: "basketball-women", label: "Women's basketball", event: "NCAA final" },
  { sport: "softball-women", label: "Softball", event: "College World Series finals, average game" },
  { sport: "baseball-men", label: "Baseball", event: "College World Series finals, average game" },
];
