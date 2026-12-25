import { describe, expect, it } from "vitest";
import { getDocumentedMoney } from "@/lib/data/finances";
import { climbTo, describeGuess, drawTo, EMPTY_GUESS, GUESS_MAX, isComplete, REAL_LINE } from "@/lib/story/guess";
import { getFullNote, getRounds, OTHER_RECORDS } from "@/lib/story/rounds";

describe("the game", () => {
  const rounds = getRounds();

  it("has one documented school in each round, and never repeats a school", () => {
    for (const round of rounds) expect(round.filter((e) => e.documented)).toHaveLength(1);
    const schools = rounds.flat().map((e) => e.school);
    expect(new Set(schools).size).toBe(9);
    expect(rounds.flat().filter((e) => e.documented).map((e) => e.school).sort()).toEqual(
      getDocumentedMoney().map((m) => m.school).sort(),
    );
  });

  it("puts the answer in a different place each round", () => {
    expect(new Set(rounds.map((r) => r.findIndex((e) => e.documented))).size).toBe(3);
  });

  it("never says a school has no NIL money", () => {
    const others = rounds.flat().filter((e) => !e.documented).map((e) => e.school);
    expect(Object.keys(OTHER_RECORDS).sort()).toEqual(others.sort());
    for (const r of Object.values(OTHER_RECORDS)) {
      expect(`${r.verdict} ${r.text}`).not.toMatch(/\bno NIL|without NIL|did ?n.t (pay|spend)|clean\b/i);
    }
  });

  it("uses only amounts that are in the site's full note on the school", () => {
    for (const [school, { text }] of Object.entries(OTHER_RECORDS)) {
      for (const amount of text.match(/\$[\d.]+M/g) ?? []) expect(getFullNote(school), school).toContain(amount);
    }
  });
});

describe("draw your guess", () => {
  const last = REAL_LINE.length - 1;

  it("starts at the real first figure and never moves it", () => {
    expect(REAL_LINE).toHaveLength(22);
    expect(EMPTY_GUESS[0]).toBe(REAL_LINE[0]);
    expect(drawTo(EMPTY_GUESS, 0, 5e6, null)[0]).toBe(REAL_LINE[0]);
  });

  it("fills the seasons a quick drag skips", () => {
    const guess = drawTo(EMPTY_GUESS, last, 100e6, null);
    expect(isComplete(guess)).toBe(true);
    expect(guess[last]).toBe(100e6);
    const back = drawTo(guess, 10, 50e6, last);
    expect(back[last]).toBe(100e6);
    expect(back[10]).toBe(50e6);
    expect(back[15]).toBeGreaterThan(50e6);
  });

  it("keeps the line on the chart", () => {
    expect(drawTo(EMPTY_GUESS, 99, 9e9, null)[last]).toBe(GUESS_MAX);
    expect(drawTo(EMPTY_GUESS, 3, -5, null)[3]).toBe(0);
  });

  it("scores the last figure", () => {
    expect(climbTo(REAL_LINE[last])[last]).toBeCloseTo(REAL_LINE[last], 2);
    expect(describeGuess(climbTo(REAL_LINE[last]))).toMatch(/^Very close/);
    expect(describeGuess(climbTo(REAL_LINE[last] / 2))).toContain("50% too low");
    expect(describeGuess(climbTo(REAL_LINE[last] * 1.5))).toContain("50% too high");
    expect(describeGuess(EMPTY_GUESS)).toBe("");
  });
});
