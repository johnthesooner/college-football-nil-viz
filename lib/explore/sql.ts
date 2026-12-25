// The query behind each Explore view. CI runs every one of them on the warehouse and
// compares the rows with the page (npm run check:queries).
import { ALL_TEAMS, FIRST_SEASON } from "@/lib/explore/data";
import { getMeasure, getSportLabel, type View } from "@/lib/explore/view";

const TABLE = "marts.fct_team_seasons";

export function toSql(view: View): string {
  const all = view.sport === ALL_TEAMS;
  const spending = view.real ? "spending_2025_usd" : "spending_usd";
  const revenue = view.real ? "revenue_2025_usd" : "revenue_usd";
  const add = (column: string) => (all ? `sum(${column})` : column);
  const from = [`from ${TABLE}`, ...(all ? ["group by school, season"] : [`where sport_key = '${view.sport}'`])];

  const value = {
    spending: add(spending),
    growth: add(spending),
    share: "share_of_team_spending",
    "per-athlete": `${add(spending)} / ${add("athletes")}`,
    athletes: add("athletes"),
    revenue: add(revenue),
  }[view.measure];

  const measure = getMeasure(view.measure);
  const dollars = view.real && measure.dollars ? ", in 2024-25 dollars" : "";
  const title = `-- ${getSportLabel(view.sport)}: ${measure.label.toLowerCase()} by school and season${dollars}`;

  const steps =
    view.measure === "growth"
      ? [
          cte("budgets", [`select school, season, ${value} as budget`, ...from]),
          cte("by_school", [
            "select",
            "    school,",
            "    season,",
            `    budget / max(case when season = '${FIRST_SEASON}' then budget end) over (partition by school) - 1 as value`,
            "from budgets",
          ]),
        ]
      : [cte("by_school", [`select school, season, ${value} as value`, ...from])];

  return [
    title,
    `with ${steps.join(",\n\n")}`,
    "",
    "select",
    "    school,",
    "    season,",
    "    value,",
    "    rank() over (partition by season order by value desc) as sec_rank,",
    "    median(value) over (partition by season) as sec_median",
    "from by_school",
    // Schools without a team in the first season have no growth to rank.
    ...(view.measure === "growth" ? ["where value is not null"] : []),
    "order by season, sec_rank, school;",
  ].join("\n");
}

function cte(name: string, lines: string[]): string {
  return `${name} as (\n${lines.map((l) => `    ${l}`).join("\n")}\n)`;
}
