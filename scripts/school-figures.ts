/**
 * Print every figure on every school page, one school per line, for
 * analytics/scripts/check_school_pages.py to recalculate.
 */
import { getSchoolProfile, SCHOOL_SLUGS } from "../lib/schools/school";

for (const slug of SCHOOL_SLUGS) {
  const p = getSchoolProfile(slug);
  if (!p) throw new Error(`No page for ${slug}`);
  console.log(
    JSON.stringify({
      school: p.school,
      total: p.total,
      growth: p.growth,
      unassigned: p.unassigned,
      cost_lines: p.lines && { facilities: p.lines.facilities, other: p.lines.other, athlete_pay: p.lines.athlete_pay },
      teams: p.teams,
    }),
  );
}
