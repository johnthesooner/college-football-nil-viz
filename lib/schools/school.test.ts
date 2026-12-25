import { describe, expect, it } from "vitest";
import { SCHOOLS } from "@/lib/explore/data";
import { parseView } from "@/lib/explore/view";
import {
  describeBudgets,
  describeEarlierJumps,
  describeRecord,
  exploreHref,
  getHighlights,
  getSchoolProfile,
  MIN_SCHOOLS_TO_RANK,
  SCHOOL_SLUGS,
} from "./school";

const page = (slug: string) => getSchoolProfile(slug)!;

describe("school pages", () => {
  it("covers all 16 schools, and nothing else", () => {
    expect(SCHOOL_SLUGS).toHaveLength(16);
    expect(SCHOOL_SLUGS.map((s) => page(s).school)).toEqual(SCHOOLS);
    expect(getSchoolProfile("ohio-state")).toBeNull();
    expect(getSchoolProfile("texas-am")!.school).toBe("Texas A&M");
  });

  it("accounts for all 261 teams", () => {
    expect(SCHOOL_SLUGS.reduce((n, s) => n + page(s).teams.length, 0)).toBe(261);
  });

  it("adds team budgets up to the school's total", () => {
    for (const slug of SCHOOL_SLUGS) {
      const p = page(slug);
      expect(p.teams.reduce((sum, t) => sum + t.spending.value, 0), slug).toBe(p.total.value);
    }
  });

  it("puts each school on its own strip once, where its ratio says", () => {
    for (const t of page("oklahoma").teams) {
      expect(t.field).toHaveLength(t.spending.of);
      expect(t.field.filter((f) => f.school === "Oklahoma")).toEqual([{ school: "Oklahoma", ratio: t.ratio }]);
    }
  });

  it("says what each kind of record shows", () => {
    expect(describeRecord(page("georgia"))).toBe(
      "Georgia shows $0 on the athlete-pay line for fiscal 2025, while its fundraising and marketing costs rose $38.9M.",
    );
    expect(describeRecord(page("alabama"))).toContain("general costs did not jump that year");
    expect(describeRecord(page("texas"))).toContain("the only public SEC school to use it");
    expect(describeRecord(page("vanderbilt"))).toContain("is private");
    expect(describeBudgets(page("oklahoma"))).toBe("Its 17 team budgets add up to $144M, 2nd of 16 in the conference.");
  });

  it("says which earlier years also had a jump", () => {
    expect(describeEarlierJumps("Texas")).toBe("General costs also jumped in 2022 and 2024.");
    expect(describeEarlierJumps("Georgia")).toBe("General costs had not jumped since at least 2020.");
  });

  it("has no NCAA figures for Vanderbilt, and has them for every other school", () => {
    for (const slug of SCHOOL_SLUGS) {
      expect(page(slug).finance === null, slug).toBe(slug === "vanderbilt");
      expect(page(slug).lines === null, slug).toBe(slug === "vanderbilt");
    }
  });

  it("never calls out a sport that too few schools play", () => {
    for (const slug of SCHOOL_SLUGS) {
      const { highest, lowest, fastest } = getHighlights(page(slug).teams);
      for (const t of [highest, lowest, fastest]) expect(t.spending.of, slug).toBeGreaterThanOrEqual(MIN_SCHOOLS_TO_RANK);
      expect(highest.ratio).toBeGreaterThanOrEqual(lowest.ratio);
    }
  });

  it("warns where the federal and NCAA reports disagree", () => {
    const warned = SCHOOL_SLUGS.filter((s) => page(s).notes.some((n) => n.includes("NCAA report")));
    expect(warned).toEqual(["kentucky", "oklahoma", "tennessee", "texas"]);
  });

  it("shows no growth for a team that is new, instead of a made-up figure", () => {
    expect(page("texas").teams.find((t) => t.sport === "beach-volleyball-women")!.growth).toBeNull();
  });

  it("opens Explore on the right team and school", () => {
    const view = parseView(new URL(exploreHref("Texas A&M", "golf-men"), "http://x").searchParams);
    expect(view.sport).toBe("golf-men");
    expect(view.schools).toEqual(["Texas A&M"]);
  });
});
