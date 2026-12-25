/**
 * Prints every view the Explore page can show, as one JSON object per line: the SQL the
 * page displays and the rows the page draws. analytics/scripts/check_page_queries.py
 * runs the SQL and compares the two.
 */
import { ALL_TEAMS, EXPLORE, LATEST_SEASON, SEASONS } from "@/lib/explore/data";
import { getViewData, rankSchools } from "@/lib/explore/compute";
import { toSql } from "@/lib/explore/sql";
import { MEASURES, normalizeView, type View } from "@/lib/explore/view";

for (const sport of [ALL_TEAMS, ...EXPLORE.sports.map((s) => s.key)]) {
  for (const measure of MEASURES) {
    for (const real of measure.dollars ? [false, true] : [false]) {
      const view: View = { sport, measure: measure.key, season: LATEST_SEASON, schools: [], real };
      if (normalizeView(view).measure !== measure.key) continue; // not offered on the page
      const data = getViewData(view);
      const rows = SEASONS.flatMap((season, i) =>
        rankSchools(data, season).map((r) => [r.school, season, r.value, r.rank, data.median[i]]),
      );
      console.log(JSON.stringify({ view: `${sport} / ${measure.key}${real ? " / 2024-25 dollars" : ""}`, sql: toSql(view), rows }));
    }
  }
}
