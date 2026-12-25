// Federal team finances for the Explore page. The file is exported from the dbt
// project in analytics/, so every figure here also exists in marts.fct_team_seasons.
import exploreJson from "@/data/real/explore.json";

export interface ExploreSport {
  key: string;
  label: string;
  sex: string;
  /** Track: one runner can be counted in cross country, indoor and outdoor. */
  counts_athletes_more_than_once: boolean;
}

/** One team's figures by season. Null for a season without a team. */
export interface ExploreTeam {
  school: string;
  sport: string;
  spending: (number | null)[];
  revenue: (number | null)[];
  athletes: (number | null)[];
}

export interface ExploreFile {
  seasons: string[];
  /** Multiplier from each season's dollars to 2024-25 dollars. */
  to_2025_dollars: number[];
  sports: ExploreSport[];
  /** Share of athletic spending each school leaves off its teams, in the first and latest season. */
  spending_not_by_team: { school: string; first: number; latest: number }[];
  /** Schools whose federal team figures usually differ from their NCAA report by more than 1%. */
  report_gaps: { school: string; median_gap: number }[];
  teams: ExploreTeam[];
}

export const EXPLORE = exploreJson as ExploreFile;
export const SEASONS = EXPLORE.seasons;
export const FIRST_SEASON = SEASONS[0];
export const LATEST_SEASON = SEASONS[SEASONS.length - 1];
export const SCHOOLS = [...new Set(EXPLORE.teams.map((t) => t.school))].sort((a, b) => a.localeCompare(b));

/** Every team at a school added together. */
export const ALL_TEAMS = "all";
