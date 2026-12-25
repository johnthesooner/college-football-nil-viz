// The "Can you spot it?" game: three rounds of three schools' cost lines.
import { getSchoolCostLines } from "@/lib/data/costLines";
import { getDocumentedMoney, getSchoolFinances } from "@/lib/data/finances";

/**
 * Schools in the order shown. Each round has one school whose documents show NIL money on its books,
 * next to two of a similar size, so one scale fits all three.
 */
const ROUNDS = [
  ["Tennessee", "Missouri", "South Carolina"],
  ["Texas", "Georgia", "Oklahoma"],
  ["Mississippi State", "Texas A&M", "Ole Miss"],
];

/** What the records say about the other six. None of them is called free of NIL money. */
export const OTHER_RECORDS: Record<string, { verdict: string; text: string }> = {
  Tennessee: {
    verdict: "Not explained",
    text: "Its fundraising and marketing costs rose sharply. None of the $44.8M is tied to a team, and a trade newsletter says the school has not explained it.",
  },
  "South Carolina": {
    verdict: "Outside the books",
    text: "Its booster club gave $7.5M instead of a budgeted $18.6M, because it moved money to NIL.",
  },
  Texas: {
    verdict: "Not explained",
    text: "It put $3.2M on the athlete-pay line for July and August 2025, after direct pay began. We found no explanation for its rise in marketing costs.",
  },
  Georgia: {
    verdict: "Not explained",
    text: "The press blames the year's loss partly on NIL spending, but doesn't name the line that rose.",
  },
  "Texas A&M": {
    verdict: "Payer unknown",
    text: "Athletes received $50.5M in 2024-25, by the school's own count. The records we found don't say who paid.",
  },
  "Ole Miss": {
    verdict: "Not explained",
    text: "Its own filings show a rise in fundraising and marketing costs. The athletic director declined to comment.",
  },
};

export interface Entry {
  school: string;
  documented: boolean;
  facilities: number[];
  other: number[];
}

export function getRounds(): Entry[][] {
  const documented = new Set(getDocumentedMoney().map((m) => m.school));
  return ROUNDS.map((schools) =>
    schools.map((school) => {
      const lines = getSchoolCostLines(school);
      if (!lines) throw new Error(`No cost lines for ${school}`);
      return { school, documented: documented.has(school), facilities: lines.facilities, other: lines.other };
    }),
  );
}

/** The site's full note on a school, which every short text above has to agree with. */
export function getFullNote(school: string): string {
  return getSchoolFinances().find((s) => s.school === school)?.notes ?? "";
}

/** How a score compares with guessing blind, where each pick is right one time in three. */
export function describeScore(right: number): string {
  switch (right) {
    case 3:
      return "A blind guesser gets all three only 1 time in 27. Did the charts tell you, or did you already know?";
    case 2:
      return "A blind guesser does at least this well about 1 time in 4.";
    case 1:
      return "That's what a blind guess gets on average.";
    default:
      return "A blind guesser misses all three about 3 times in 10.";
  }
}
