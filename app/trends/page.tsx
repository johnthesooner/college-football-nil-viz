import type { Metadata } from "next";
import { Banknote, CalendarRange, Scale, Tv } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { GrowthTable } from "@/components/trends/GrowthTable";
import { TrendsExplorer } from "@/components/trends/TrendsExplorer";
import { ViewerCharts } from "@/components/trends/ViewerCharts";
import { ViewerTable } from "@/components/trends/ViewerTable";
import { Card } from "@/components/ui/Card";
import { SourceLink } from "@/components/ui/SourceLink";
import { StatCard } from "@/components/ui/StatCard";
import { getGroupLine, getMultiple, getSportGrowth, getViewers } from "@/lib/trends/compute";
import { ALL_TEAMS, FIRST_FULL, LAST, TITLE_GAMES, TRENDS, TREND_SEASONS } from "@/lib/trends/data";
import { formatMillions, formatPercent, joinWords } from "@/lib/utils";

export const metadata: Metadata = {
  title: "25 years of SEC sports money, and who watches",
  description:
    "Spending and revenue at the 16 Southeastern Conference schools since 2000-01, by sport and after inflation, with title-game audiences for five sports.",
  alternates: { canonical: "/trends" },
};

const times = (n: number | null) => (n === null ? "" : `${n.toFixed(1)} times`);

export default async function TrendsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  // Reading the address here renders each shared link on the server, with its own view.
  await searchParams;
  const spending = getGroupLine("SEC", ALL_TEAMS, "spending", true);
  const revenue = getGroupLine("SEC", ALL_TEAMS, "revenue", true);
  const others = getGroupLine("Other FBS", ALL_TEAMS, "spending", true);
  const since = TREND_SEASONS[FIRST_FULL];
  const matching = TRENDS.matching_revenue;
  const missing = TITLE_GAMES.filter((g) => g.viewers === null && g.year !== 2020).length;
  const women = getViewers("basketball-women", 2024) ?? 0;
  const men = getViewers("basketball-men", 2024) ?? 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <PageHeader
        title="SEC team budgets nearly tripled in 21 years, after inflation"
        subtitle="What the 16 schools now in the Southeastern Conference (SEC) spent and took in since 2000-01, and how many people watched. Every year includes the same schools, so members joining later doesn't look like growth."
      />

      <section className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Team spending"
          icon={Banknote}
          value={times(getMultiple(spending))}
          caption={`Per school, ${formatMillions(spending?.[FIRST_FULL] ?? 0)} in ${since} to ${formatMillions(spending?.[LAST] ?? 0)} in ${TREND_SEASONS[LAST]}. Other top-division schools: ${times(getMultiple(others))}.`}
        />
        <StatCard
          label="Team revenue"
          icon={Scale}
          value={times(getMultiple(revenue))}
          caption={`Slower than spending. Per school, ${formatMillions(revenue?.[FIRST_FULL] ?? 0)} to ${formatMillions(revenue?.[LAST] ?? 0)}.`}
        />
        <StatCard
          label="Revenue that matches spending"
          icon={CalendarRange}
          value={formatPercent(matching[LAST])}
          caption={`Share of SEC teams where the two are equal to the dollar in ${TREND_SEASONS[LAST]}. In 2010-11 it was ${formatPercent(matching[TREND_SEASONS.indexOf("2010-11")])}.`}
        />
        <StatCard
          label="Women's basketball final, 2024"
          icon={Tv}
          value={`${(women / 1e6).toFixed(1)}M viewers`}
          caption={`The only year since 2000 it drew more than the men's final, which had ${(men / 1e6).toFixed(1)}M.`}
        />
      </section>

      <TrendsExplorer />

      <div className="mt-6 space-y-6">
        <Card title="Football, softball and baseball grew faster than most" subtitle="Average SEC spending per team, in 2024-25 dollars">
          <GrowthTable rows={getSportGrowth()} />
          <p className="mt-4 text-sm leading-relaxed text-text-secondary">
            Equestrian and rowing have only four SEC teams each. The last column is a warning about revenue. Where it is
            high, many schools made revenue match spending, so this page never ranks sports by what they earn.
          </p>
        </Card>

        <Card title="Who watches: title games by sport" subtitle="Average U.S. audience, as published">
          <ViewerCharts />
          <ViewerTable />
        </Card>

        <Card title="Read these numbers with care">
          <ul className="grid gap-x-8 gap-y-3 text-sm leading-relaxed text-text-secondary md:grid-cols-2">
            <li>
              <strong className="text-text-primary">The early files are rougher.</strong> We left out{" "}
              {joinWords(TRENDS.gaps.map((g) => `${g.school} in ${g.season}`))}, because the school reported under half of
              the next year&apos;s spending. The comparisons above start in {since}.
            </li>
            <li>
              <strong className="text-text-primary">Schools report these figures themselves.</strong> Some large moves,
              such as Ole Miss football in 2007-08 and 2011-12, may be changes in reporting.
            </li>
            <li>
              <strong className="text-text-primary">The comparison group is {TRENDS.other_schools} schools</strong> that
              were in the top division, the FBS, in all 25 years. Many are much smaller than SEC schools.
            </li>
            <li>
              <strong className="text-text-primary">Viewers and money are not linked here.</strong> A title game shows
              interest in a sport nationwide, not in one school or conference.
            </li>
            <li>
              <strong className="text-text-primary">Audience figures have gaps.</strong> {missing} softball and baseball
              years are blank, because we found no figure we could check. Nothing is filled in.
            </li>
            <li>
              <strong className="text-text-primary">Direct pay to athletes comes after this.</strong> It began on July 1,
              2025, and the latest year here ends in June 2025.
            </li>
          </ul>
          <p className="mt-4 border-t border-border pt-4 text-sm text-muted">
            Sources: <SourceLink url="https://ope.ed.gov/athletics/" name="U.S. Department of Education, Equity in Athletics" />{" "}
            for money, the <SourceLink url="https://www.bls.gov/cpi/" name="U.S. Bureau of Labor Statistics" /> for prices, and
            the pages listed with each audience figure.
          </p>
        </Card>
      </div>
    </div>
  );
}
