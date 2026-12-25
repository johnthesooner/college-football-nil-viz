// The site's name, author and address, in one place.

export const SITE = {
  name: "NIL in the Books",
  /** The opening line of the front page and the share image. */
  headline: "The athlete-pay line says $0. That isn't the whole story.",
  /** The main finding, as the front page's title states it. */
  finding: "At least three schools had NIL money on their books before direct pay began",
  /** One line for search results and link previews. */
  description:
    "Colleges can now pay athletes. This project reads the financial reports of Southeastern Conference schools to see where the money shows up, across 261 team budgets and seven years.",
  author: "John Seals",
  linkedin: "https://www.linkedin.com/in/johnparkerseals/",
  github: "https://github.com/johnthesooner",
  repo: "https://github.com/johnthesooner/college-football-nil-viz",
} as const;

/** The public address, for link previews and the sitemap. Vercel sets the second one. */
export function siteUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  return "http://localhost:3010";
}
