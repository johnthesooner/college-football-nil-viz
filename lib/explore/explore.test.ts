import { describe, expect, it } from "vitest";
import {
  describeView,
  formatDollars,
  formatTableChange,
  getTiles,
  getViewData,
  getViewNotes,
  median,
  ordinal,
  rankSchools,
  toCsv,
} from "@/lib/explore/compute";
import { ALL_TEAMS, EXPLORE, LATEST_SEASON, SCHOOLS, SEASONS } from "@/lib/explore/data";
import { PRESETS, presetHref } from "@/lib/explore/presets";
import { niceAxis, spreadLabels } from "@/lib/explore/scale";
import { toSql } from "@/lib/explore/sql";
import {
  DEFAULT_VIEW,
  MEASURES,
  normalizeView,
  parseView,
  schoolSlug,
  serializeView,
  toggleSchool,
  type View,
} from "@/lib/explore/view";

const read = (query: string) => parseView(new URLSearchParams(query));
const view = (change: Partial<View>): View => ({ ...DEFAULT_VIEW, ...change });

describe("data", () => {
  it("covers 261 teams at 16 schools over seven seasons", () => {
    expect(EXPLORE.teams).toHaveLength(261);
    expect(SCHOOLS).toHaveLength(16);
    expect(SEASONS).toHaveLength(7);
    for (const t of EXPLORE.teams) {
      for (const column of [t.spending, t.revenue, t.athletes]) expect(column).toHaveLength(7);
    }
  });

  it("uses 2024-25 as the base for prices", () => {
    expect(EXPLORE.to_2025_dollars[6]).toBe(1);
    expect(EXPLORE.to_2025_dollars[0]).toBeGreaterThan(1.2);
  });
});

describe("page address", () => {
  it("round-trips every sport, measure, season and dollar choice", () => {
    for (const sport of [ALL_TEAMS, ...EXPLORE.sports.map((s) => s.key)]) {
      for (const { key } of MEASURES) {
        for (const season of SEASONS) {
          for (const real of [false, true]) {
            const v = normalizeView(view({ sport, measure: key, season, real, schools: ["Texas A&M", null, "LSU"] }));
            expect(read(serializeView(v))).toEqual(v);
          }
        }
      }
    }
  });

  it("gives every school its own slug", () => {
    expect(new Set(SCHOOLS.map(schoolSlug)).size).toBe(SCHOOLS.length);
    expect(schoolSlug("Texas A&M")).toBe("texas-am");
  });

  it("leaves the default view's address empty", () => {
    expect(serializeView(DEFAULT_VIEW)).toBe("");
    expect(read("")).toEqual(DEFAULT_VIEW);
  });

  it("falls back to the default for anything it does not know", () => {
    expect(read("sport=quidditch&measure=vibes&season=1999&dollars=yes")).toEqual(DEFAULT_VIEW);
    expect(read("schools=nowhere,<script>,alabama").schools).toEqual([null, null, "Alabama"]);
    expect(read("schools=lsu,lsu").schools).toEqual(["LSU"]);
    expect(read("schools=lsu,texas,auburn,florida").schools).toHaveLength(3);
    expect(read("schools=").schools).toEqual([]);
  });

  it("repairs combinations with no answer", () => {
    expect(read("sport=all&measure=share").measure).toBe("spending");
    expect(read("measure=growth&season=2018-19").season).toBe(LATEST_SEASON);
  });
});

describe("highlighted schools", () => {
  it("keeps each school's color when another is removed", () => {
    const two = toggleSchool(["LSU", "Texas", "Auburn"], "LSU");
    expect(two).toEqual([null, "Texas", "Auburn"]);
    expect(toggleSchool(two, "Georgia")).toEqual(["Georgia", "Texas", "Auburn"]);
  });

  it("stops at three", () => {
    expect(toggleSchool(["LSU", "Texas", "Auburn"], "Georgia")).toEqual(["LSU", "Texas", "Auburn"]);
  });
});

describe("calculations", () => {
  it("takes medians of odd and even lists", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 2, 3])).toBe(2.5);
    expect(median([])).toBeNull();
  });

  it("starts growth at zero and leaves later teams blank", () => {
    const data = getViewData(view({ measure: "growth" }));
    for (const s of data.series) expect(s.values[0]).toBe(0);
    for (const t of EXPLORE.teams.filter((x) => x.spending[0] === null)) {
      const series = getViewData(view({ measure: "growth", sport: t.sport })).series;
      expect(series.some((s) => s.school === t.school)).toBe(false);
    }
  });

  it("makes each school's shares add up to one", () => {
    const totals = new Map<string, number>();
    for (const { key } of EXPLORE.sports) {
      for (const s of getViewData(view({ sport: key, measure: "share" })).series) {
        totals.set(s.school, (totals.get(s.school) ?? 0) + (s.values[6] ?? 0));
      }
    }
    for (const total of totals.values()) expect(total).toBeCloseTo(1, 10);
  });

  it("ranks highest first and leaves out schools without the team", () => {
    const ranked = rankSchools(getViewData(DEFAULT_VIEW), LATEST_SEASON);
    expect(ranked).toHaveLength(15);
    expect(ranked[0]).toMatchObject({ school: "Oklahoma", rank: 1 });
    expect(ranked.some((r) => r.school === "Vanderbilt")).toBe(false);
  });

  it("gives ties the same rank", () => {
    const row = (school: string, value: number) => ({ school, values: SEASONS.map(() => value) });
    const ranked = rankSchools({ series: [row("A", 5), row("B", 7), row("C", 5), row("D", 1)], median: [] }, LATEST_SEASON);
    expect(ranked.map((r) => [r.school, r.rank])).toEqual([["B", 1], ["A", 2], ["C", 2], ["D", 4]]);
  });

  it("leaves athletes and shares alone when adjusting for inflation", () => {
    for (const measure of ["athletes", "share"] as const) {
      expect(getViewData(view({ measure, real: true }))).toEqual(getViewData(view({ measure })));
    }
  });
});

describe("wording", () => {
  it("says what the default view shows", () => {
    expect(describeView(DEFAULT_VIEW, getViewData(DEFAULT_VIEW))).toBe(
      "Oklahoma spent the most on softball in 2024-25: $8.16M, 2.2 times the conference median. Texas ranked 11th of 15 at $3.63M.",
    );
  });

  it("has a sentence and four tiles for every view, with nothing missing", () => {
    for (const sport of [ALL_TEAMS, ...EXPLORE.sports.map((s) => s.key)]) {
      for (const { key } of MEASURES) {
        for (const season of SEASONS) {
          const v = normalizeView(view({ sport, measure: key, season }));
          const data = getViewData(v);
          expect(describeView(v, data)).not.toMatch(/NaN|undefined|null|Infinity/);
          for (const t of getTiles(v, data)) expect(t.value).not.toMatch(/NaN|undefined|Infinity|-0(\.0)?( pts|%)/);
        }
      }
    }
  });

  it("warns where a view could mislead", () => {
    const notes = (change: Partial<View>) => getViewNotes(view({ schools: [], ...change })).join(" ");
    expect(notes({})).toBe("");
    expect(notes({ sport: ALL_TEAMS })).toMatch(/unassigned/);
    expect(notes({ measure: "revenue" })).toMatch(/to the dollar/);
    expect(notes({ sport: "track-and-cross-country-women", measure: "per-athlete" })).toMatch(/three times/);
    expect(notes({ schools: ["Tennessee"] })).toMatch(/16% below Tennessee's NCAA report/);
  });

  it("keeps three figures at every size", () => {
    expect([152_345_678, 58_052_000, 4_100_000, 999_600, 186_074, 850].map(formatDollars)).toEqual([
      "$152M", "$58.1M", "$4.10M", "$1.00M", "$186K", "$850",
    ]);
  });

  it("never prints a negative zero", () => {
    expect(formatTableChange(-0.0001, "share")).toBe("0.0 pts");
    expect(formatTableChange(-0.001, "spending")).toBe("0%");
  });

  it("writes ordinals", () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21].map(ordinal)).toEqual(["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st"]);
  });
});

describe("downloads, SQL and presets", () => {
  it("writes one CSV row per school plus the median", () => {
    const lines = toCsv(DEFAULT_VIEW, getViewData(DEFAULT_VIEW)).split("\n");
    expect(lines).toHaveLength(17);
    expect(lines.every((l) => l.split(",").length === 10)).toBe(true);
  });

  it("puts only known values into SQL", () => {
    expect(toSql(read("sport=x';drop table y;--"))).toContain("where sport_key = 'softball-women'");
  });

  it("opens each example question on its own view", () => {
    for (const p of PRESETS) expect(read(presetHref(p).split("?")[1] ?? "")).toEqual(p.view);
  });
});

describe("chart helpers", () => {
  it("covers the values with round steps", () => {
    const axis = niceAxis([3.2, 8.16]);
    expect([axis.min, axis.max]).toEqual([0, 10]);
    expect(niceAxis([-0.04, 0.49]).min).toBeLessThanOrEqual(-0.04);
  });

  it("separates labels that would overlap, in order", () => {
    const placed = spreadLabels([100, 102, 101], 15, 0, 110);
    expect(Math.max(...placed)).toBeLessThanOrEqual(110);
    const sorted = [...placed].sort((a, b) => a - b);
    expect(sorted[1] - sorted[0]).toBeGreaterThanOrEqual(15);
    expect(placed[0]).toBeLessThan(placed[2]);
  });
});
