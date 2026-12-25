import type { Metadata } from "next";
import { Explorer } from "@/components/explore/Explorer";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { SourceLink } from "@/components/ui/SourceLink";
import { describeView, getViewData } from "@/lib/explore/compute";
import { EXPLORE, FIRST_SEASON, LATEST_SEASON, SCHOOLS } from "@/lib/explore/data";
import { getMeasure, getSportLabel, parseView, type View } from "@/lib/explore/view";
import { lowerFirst } from "@/lib/utils";

function shareWithMatchingRevenue(): number {
  const seasons = EXPLORE.teams.flatMap((t) =>
    t.spending.flatMap((spending, i) => (spending === null ? [] : [spending === t.revenue[i]])),
  );
  return seasons.filter(Boolean).length / seasons.length;
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function readView(searchParams: SearchParams): Promise<View> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    if (typeof value === "string") params.set(key, value);
  }
  return parseView(params);
}

/** A shared link carries its own title and finding, so its preview says what the view shows. */
export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const view = await readView(searchParams);
  const title = `${getSportLabel(view.sport)}: ${lowerFirst(getMeasure(view.measure).label)} by SEC school`;
  const description = describeView(view, getViewData(view));
  return {
    title,
    description,
    alternates: { canonical: "/explore" },
    openGraph: { title, description },
  };
}

export default async function ExplorePage({ searchParams }: { searchParams: SearchParams }) {
  // Reading the address here renders each shared link on the server, with its own view.
  await searchParams;
  const unassigned = EXPLORE.spending_not_by_team.map((s) => Math.round(s.latest * 100));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <PageHeader
        title={`Explore ${EXPLORE.teams.length} team budgets`}
        subtitle={`What the ${SCHOOLS.length} schools in the Southeastern Conference (SEC) told the federal government they spent, earned and fielded, team by team, from ${FIRST_SEASON} to ${LATEST_SEASON}.`}
      />

      <Explorer />

      <Card title="Read these numbers with care" className="mt-6">
        <ul className="grid gap-x-8 gap-y-3 text-sm leading-relaxed text-text-secondary md:grid-cols-2">
          <li>
            <strong className="text-text-primary">Schools report these figures themselves,</strong> and
            each decides how much to assign to a team. In {LATEST_SEASON} they left{" "}
            {Math.min(...unassigned)}% to {Math.max(...unassigned)}% of athletic spending unassigned, so a
            smaller team budget can be a bookkeeping choice.
          </li>
          <li>
            <strong className="text-text-primary">Revenue can include university money.</strong> In{" "}
            {Math.round(shareWithMatchingRevenue() * 100)}% of these team-seasons it matches spending to the
            dollar, a sign that the school filled the gap.
          </li>
          <li>
            <strong className="text-text-primary">COVID cut the 2019-20 and 2020-21 seasons short,</strong>{" "}
            so a dip in those years often means canceled games.
          </li>
          <li>
            <strong className="text-text-primary">Oklahoma and Texas joined the SEC in 2024.</strong> They
            are included in every season so the lines are comparable.
          </li>
          <li>
            <strong className="text-text-primary">Pay to athletes has no line of its own here.</strong>{" "}
            Schools could pay athletes directly only from July 1, 2025, after most of these budgets had
            closed.
          </li>
          <li>
            <strong className="text-text-primary">Inflation</strong> uses the average consumer price index
            from July to June, to match the school year.
          </li>
        </ul>
        <p className="mt-4 border-t border-border pt-4 text-sm text-muted">
          Source:{" "}
          <SourceLink
            url="https://ope.ed.gov/athletics/"
            name="U.S. Department of Education, Equity in Athletics"
          />{" "}
          for team figures, and the{" "}
          <SourceLink url="https://www.bls.gov/cpi/" name="U.S. Bureau of Labor Statistics" /> for prices.
        </p>
      </Card>
    </div>
  );
}
