import { describe, expect, it } from "vitest";
import { SCHOOLS } from "@/lib/explore/data";
import { schoolSlug } from "@/lib/explore/view";
import { canonicalPair, DEFAULT_PAIR, describeDuel, FAMOUS, getDuel, getExtremes, PAIR_SLUGS, pairSlug, suggestRival } from "@/lib/rivals/rivals";

describe("rival pairings", () => {
  it("has one address for each of the 120 pairings", () => {
    expect(PAIR_SLUGS).toHaveLength((SCHOOLS.length * (SCHOOLS.length - 1)) / 2);
    expect(new Set(SCHOOLS.flatMap((a) => SCHOOLS.filter((b) => b !== a).map((b) => `${schoolSlug(a)}-${schoolSlug(b)}`))).size).toBe(240);
  });

  it("sends the other order to the one address, and refuses anything else", () => {
    expect(canonicalPair("texas-oklahoma")).toBe("oklahoma-texas");
    expect(canonicalPair("texas-am-texas")).toBe("texas-texas-am");
    for (const bad of ["texas-texas", "texas", "oklahoma-ohio-state", ""]) expect(canonicalPair(bad)).toBeNull();
    expect(getDuel("texas-oklahoma")).toBeNull();
  });

  it("offers only pairings that have a page", () => {
    for (const [a, b] of FAMOUS) expect(PAIR_SLUGS).toContain(pairSlug(a, b));
  });

  it("suggests a rival for every school", () => {
    expect(suggestRival("texas")).toBe("oklahoma-texas");
    for (const s of SCHOOLS) {
      const duel = getDuel(suggestRival(schoolSlug(s)))!;
      expect([duel.a.school, duel.b.school]).toContain(s);
    }
  });

  it("opens on Oklahoma and Texas, level at 7 sports each", () => {
    const duel = getDuel(DEFAULT_PAIR)!;
    expect([duel.a.school, duel.b.school]).toEqual(["Oklahoma", "Texas"]);
    expect(duel.leads).toEqual({ a: 7, b: 7 });
    expect(describeDuel(duel)).toBe("Oklahoma and Texas split the 14 sports they share. Each reports more spending in 7.");
  });

  it("accounts for every team at both schools", () => {
    for (const slug of PAIR_SLUGS) {
      const d = getDuel(slug)!;
      expect(d.sports.length + d.only.a.length).toBe(d.a.teams.length);
      expect(d.sports.length + d.only.b.length).toBe(d.b.teams.length);
      expect(d.leads.a + d.leads.b).toBeLessThanOrEqual(d.sports.length);
      const { widest, closest } = getExtremes(d);
      expect(widest).not.toBe(closest);
    }
  });
});
