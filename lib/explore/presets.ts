// Starting points for the Explore page. Each is a question and the view that answers it.
import { ALL_TEAMS, LATEST_SEASON } from "@/lib/explore/data";
import { DEFAULT_VIEW, serializeView, type View } from "@/lib/explore/view";

export interface Preset {
  question: string;
  view: View;
}

export const PRESETS: Preset[] = [
  { question: "Who spends the most on softball?", view: DEFAULT_VIEW },
  {
    question: "Which women's basketball budgets grew fastest?",
    view: {
      sport: "basketball-women",
      measure: "growth",
      season: LATEST_SEASON,
      schools: ["LSU", "Texas", "South Carolina"],
      real: false,
    },
  },
  {
    question: "Is football taking a bigger share?",
    view: {
      sport: "football-men",
      measure: "share",
      season: LATEST_SEASON,
      schools: ["Missouri", "Auburn"],
      real: false,
    },
  },
  {
    question: "What does one tennis player cost?",
    view: {
      sport: "tennis-women",
      measure: "per-athlete",
      season: LATEST_SEASON,
      schools: ["Texas A&M", "Texas"],
      real: false,
    },
  },
  {
    question: "Did team budgets beat inflation?",
    view: {
      sport: ALL_TEAMS,
      measure: "growth",
      season: LATEST_SEASON,
      schools: ["Tennessee", "Oklahoma"],
      real: true,
    },
  },
];

export function presetHref(preset: Preset): string {
  const query = serializeView(preset.view);
  return query ? `/explore?${query}` : "/explore";
}
