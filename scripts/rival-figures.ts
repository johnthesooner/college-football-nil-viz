/**
 * Print every figure on every rivals page, one pairing per line, for
 * analytics/scripts/check_rivals.py to recalculate.
 */
import { getDuel, PAIR_SLUGS } from "../lib/rivals/rivals";

for (const slug of PAIR_SLUGS) {
  const d = getDuel(slug);
  if (!d) throw new Error(`No page for ${slug}`);
  const side = (p: typeof d.a) => ({
    school: p.school,
    total: p.total.value,
    rank: p.total.rank,
    growth: p.growth.value,
    unassigned: p.unassigned,
  });
  console.log(JSON.stringify({ slug, a: side(d.a), b: side(d.b), sports: d.sports, leads: d.leads, only: d.only }));
}
