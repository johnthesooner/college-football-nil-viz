// Two schools side by side, sport by sport, from the federal reports. No React.
import { formatDollars } from "@/lib/explore/compute";
import { LATEST_SEASON, SCHOOLS } from "@/lib/explore/data";
import { schoolSlug } from "@/lib/explore/view";
import { getSchoolProfile, type SchoolProfile } from "@/lib/schools/school";
import { formatNumber } from "@/lib/utils";

export interface DuelSport {
  sport: string;
  label: string;
  a: number;
  b: number;
}

export interface Duel {
  slug: string;
  a: SchoolProfile;
  b: SchoolProfile;
  /** Sports both schools have, largest combined spending first. */
  sports: DuelSport[];
  /** Sports where each school reports more spending. An exact tie counts for neither. */
  leads: { a: number; b: number };
  /** Sports only one of the two has. */
  only: { a: string[]; b: string[] };
}

/** Matchups offered as one-click links. Their share images are made at build time. */
export const FAMOUS: [string, string][] = [
  ["Oklahoma", "Texas"],
  ["Alabama", "Auburn"],
  ["Mississippi State", "Ole Miss"],
  ["Texas", "Texas A&M"],
  ["Florida", "Georgia"],
  ["Alabama", "Tennessee"],
  ["Auburn", "Georgia"],
  ["Alabama", "LSU"],
  ["Kentucky", "Tennessee"],
  ["Arkansas", "Missouri"],
];
export const DEFAULT_PAIR = pairSlug("Oklahoma", "Texas");

/** One address per pairing, with the schools in alphabetical order. */
export function pairSlug(a: string, b: string): string {
  return [a, b].sort((x, y) => x.localeCompare(y)).map(schoolSlug).join("-");
}

const PAIRS = new Map<string, readonly [string, string]>(
  SCHOOLS.flatMap((a) => SCHOOLS.filter((b) => b !== a).map((b) => [`${schoolSlug(a)}-${schoolSlug(b)}`, [a, b]] as const)),
);
export const PAIR_SLUGS = [...new Set([...PAIRS.values()].map(([a, b]) => pairSlug(a, b)))];

/** A matchup to start from on a school's page: a well-known one where there is one. */
export function suggestRival(slug: string): string {
  const famous = FAMOUS.find((pair) => pair.some((s) => schoolSlug(s) === slug));
  if (famous) return pairSlug(famous[0], famous[1]);
  return PAIR_SLUGS.find((p) => PAIRS.get(p)!.some((s) => schoolSlug(s) === slug))!;
}

/** The right address for a pairing written in either order, or null when it isn't two SEC schools. */
export function canonicalPair(slug: string): string | null {
  const pair = PAIRS.get(slug);
  return pair ? pairSlug(pair[0], pair[1]) : null;
}

export function getDuel(slug: string): Duel | null {
  const pair = canonicalPair(slug) === slug ? PAIRS.get(slug) : undefined;
  if (!pair) return null;
  const a = getSchoolProfile(schoolSlug(pair[0]))!;
  const b = getSchoolProfile(schoolSlug(pair[1]))!;
  const sports = a.teams
    .flatMap((t) => {
      const other = b.teams.find((o) => o.sport === t.sport);
      return other ? [{ sport: t.sport, label: t.label, a: t.spending.value, b: other.spending.value }] : [];
    })
    .sort((x, y) => y.a + y.b - (x.a + x.b));
  const missing = (from: SchoolProfile, in_: SchoolProfile) =>
    from.teams.filter((t) => !in_.teams.some((o) => o.sport === t.sport)).map((t) => t.label);
  return {
    slug,
    a,
    b,
    sports,
    leads: { a: sports.filter((s) => s.a > s.b).length, b: sports.filter((s) => s.b > s.a).length },
    only: { a: missing(a, b), b: missing(b, a) },
  };
}

/** The score in words. */
export function describeDuel({ a, b, sports, leads }: Duel): string {
  const shared = `the ${sports.length} sports they share`;
  if (leads.a === leads.b) {
    return `${a.school} and ${b.school} split ${shared}. Each reports more spending in ${leads.a}.`;
  }
  const [name, won] = leads.a > leads.b ? [a.school, leads.a] : [b.school, leads.b];
  return `${name} reports more spending in ${won} of ${shared}.`;
}

/** The sport where the two are furthest apart in relative terms, and the one where they are closest. */
export function getExtremes(duel: Duel): { widest: DuelSport; closest: DuelSport } {
  const ratio = (s: DuelSport) => Math.max(s.a, s.b) / Math.min(s.a, s.b);
  const sorted = [...duel.sports].sort((x, y) => ratio(y) - ratio(x));
  return { widest: sorted[0], closest: sorted[sorted.length - 1] };
}

export function describeGap(s: DuelSport, duel: Duel): string {
  const [name, high, low] = s.a >= s.b ? [duel.a.school, s.a, s.b] : [duel.b.school, s.b, s.a];
  if (formatDollars(high) === formatDollars(low)) {
    return `Both report about ${formatDollars(high)} in ${LATEST_SEASON}. ${name} is ahead by $${formatNumber(high - low)}.`;
  }
  return `${name} reports ${formatDollars(high)} against ${formatDollars(low)} in ${LATEST_SEASON}.`;
}
