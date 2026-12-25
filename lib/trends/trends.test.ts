import { describe, expect, it } from "vitest";
import { EXPLORE } from "@/lib/explore/data";
import { describeTrend, getMultiple, getSchoolLine, getSportGrowth, getTrendData, getViewers, toTrendCsv } from "@/lib/trends/compute";
import { ALL_TEAMS, EVENTS, LAST, TITLE_GAMES, TRENDS, TREND_SCHOOLS, TREND_SEASONS } from "@/lib/trends/data";
import { DEFAULT_TREND_VIEW, parseTrendView, serializeTrendView } from "@/lib/trends/view";

describe("trend data", () => {
  it("covers 16 schools and 25 seasons", () => {
    expect(TREND_SCHOOLS).toHaveLength(16);
    expect(TREND_SEASONS).toHaveLength(25);
    for (const s of [...TRENDS.groups, ...TRENDS.schools]) expect(s.spending).toHaveLength(25);
  });

  it("matches the Explore page in the seasons they share", () => {
    let compared = 0;
    for (const team of EXPLORE.teams) {
      const line = getSchoolLine(team.school, team.sport, "spending", false);
      if (!line) continue;
      expect(line.slice(18)).toEqual(team.spending);
      compared++;
    }
    expect(compared).toBeGreaterThan(200);
  });

  it("leaves partial filings empty instead of filling them in", () => {
    expect(TRENDS.gaps).toEqual([
      { school: "Alabama", season: "2000-01" },
      { school: "Texas", season: "2001-02" },
    ]);
    for (const gap of TRENDS.gaps) {
      expect(getSchoolLine(gap.school, ALL_TEAMS, "spending", false)?.[TREND_SEASONS.indexOf(gap.season)]).toBeNull();
    }
  });

  it("gives every audience figure a source and every gap a reason", () => {
    expect(TITLE_GAMES).toHaveLength(EVENTS.length * 27);
    for (const g of TITLE_GAMES) expect(g.viewers === null ? g.note : g.source_url).toBeTruthy();
    expect(getViewers("basketball-women", 2024)).toBe(18_867_000);
    expect(getViewers("basketball-men", 2020)).toBeNull();
  });
});

describe("trend views", () => {
  it("survives a round trip through the address", () => {
    const view = { team: "softball-women", money: "revenue", school: "Texas A&M", real: false } as const;
    expect(serializeTrendView(view)).toBe("team=softball-women&money=revenue&school=texas-am&dollars=reported");
    expect(parseTrendView(new URLSearchParams(serializeTrendView(view)))).toEqual(view);
    expect(serializeTrendView(DEFAULT_TREND_VIEW)).toBe("");
  });

  it("falls back to the default on anything unknown", () => {
    expect(parseTrendView(new URLSearchParams("team=polo&money=x&school=yale&dollars=9"))).toEqual(DEFAULT_TREND_VIEW);
  });

  it("changes dollars but not the latest season when adjusting for inflation", () => {
    const real = getTrendData(DEFAULT_TREND_VIEW);
    const reported = getTrendData({ ...DEFAULT_TREND_VIEW, real: false });
    expect(real.sec[LAST]).toBe(reported.sec[LAST]);
    expect(real.sec[3]).toBeGreaterThan(reported.sec[3] ?? 0);
    expect(getMultiple(real.sec)).toBeLessThan(getMultiple(reported.sec) ?? 0);
  });

  it("describes the view and exports it", () => {
    const view = { ...DEFAULT_TREND_VIEW, school: "Oklahoma" };
    const data = getTrendData(view);
    expect(describeTrend(view, data)).toContain("after inflation");
    const csv = toTrendCsv(view, data).split("\n");
    expect(csv[0]).toBe("Season,SEC average,Other FBS average,Oklahoma");
    expect(csv).toHaveLength(26);
  });

  it("ranks sports by growth", () => {
    const growth = getSportGrowth();
    expect(growth.map((g) => g.multiple)).toEqual(growth.map((g) => g.multiple).sort((a, b) => b - a));
  });
});
