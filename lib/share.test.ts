import { describe, expect, it } from "vitest";
import { shareGuess, shareScore } from "@/lib/share";
import { climbTo, REAL_LINE } from "@/lib/story/guess";
import { getRounds } from "@/lib/story/rounds";

describe("shared results", () => {
  it("gives the score with one square per round, in order", () => {
    const { text, path } = shareScore([true, false, true]);
    expect(text).toContain("2 of 3");
    expect(text).toContain("🟩⬜🟩");
    expect(path).toBe("/play");
    expect(shareScore([false, false, false]).text).toContain("0 of 3");
    // "Documented", because the other schools are never called free of NIL money.
    expect(text).toContain("documented NIL money");
  });

  it("never names a school or a letter from the game", () => {
    const schools = getRounds().flat().map((e) => e.school);
    for (const results of [[true, true, true], [false, true, false], [false, false, false]]) {
      const { text } = shareScore(results);
      for (const school of schools) expect(text).not.toContain(school);
      expect(text).not.toMatch(/School [ABC]/);
    }
  });

  it("says how far off a guess was without giving a dollar figure", () => {
    const real = REAL_LINE[REAL_LINE.length - 1];
    expect(shareGuess(climbTo(real)).text).toContain("within 5%");
    expect(shareGuess(climbTo(real / 2)).text).toContain("50% off");
    expect(shareGuess(climbTo(real * 1.5)).text).toContain("50% off");
    expect(shareGuess(climbTo(real / 2)).text).not.toContain("$");
    expect(REAL_LINE).toHaveLength(22); // 21 years from the first season to the last
  });
});
