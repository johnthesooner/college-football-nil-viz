import type { Metadata } from "next";
import { CalendarCheck, Ruler, Target, TrendingUp } from "lucide-react";
import { ChartFrame } from "@/components/charts/ChartFrame";
import { Checks } from "@/components/forecast/Checks";
import { HorizonTable } from "@/components/forecast/HorizonTable";
import { LockedRanges } from "@/components/forecast/LockedRanges";
import { PastTestChart } from "@/components/forecast/PastTestChart";
import { WhatIfPanel } from "@/components/forecast/WhatIfPanel";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { SourceLink } from "@/components/ui/SourceLink";
import { StatCard } from "@/components/ui/StatCard";
import { FORECAST_SEASON, getHorizonResults, LOCKED, LOCKED_ON } from "@/lib/forecast/data";
import { SITE } from "@/lib/site";
import { DEPARTMENT } from "@/lib/trends/data";
import { formatLongDate, formatMillions, formatPercent } from "@/lib/utils";

export const metadata: Metadata = {
  title: "How far ahead can SEC budgets be forecast?",
  description:
    "A dated forecast of what Southeastern Conference schools will spend, how the method would have done in the past, and a what-if panel to 2034-35.",
  alternates: { canonical: "/forecast" },
};

export default async function ForecastPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  // Reading the address here renders each shared link on the server, with its own assumptions.
  await searchParams;
  const [one, three] = getHorizonResults();
  const department = LOCKED.find((f) => f.key === DEPARTMENT && f.money === "spending") ?? LOCKED[0];
  const needed = Math.ceil(three.tests * 0.7);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <PageHeader
        title="The past supports a forecast one year ahead, not ten"
        subtitle="We set a pass mark before running anything. Ranges made one year ahead held often enough. Ranges made three years ahead missed the mark by one result, so the forecast stops at 2025-26. For the decade after, there is a what-if panel."
      />

      <section className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label={`Department spending, ${FORECAST_SEASON}`}
          icon={TrendingUp}
          value={`${formatMillions(department.low)} to ${formatMillions(department.high)}`}
          caption="Average SEC school, in 2024-25 dollars, if the old pattern continued. Direct pay to athletes is not in it."
        />
        <StatCard
          label="One year ahead"
          icon={Target}
          value={formatPercent(one.inside / one.tests)}
          caption={`${one.inside} of ${one.tests} past results landed inside the range. The rule needed 70%. An ideal 80% range would hold 80% of the time.`}
        />
        <StatCard
          label="Three years ahead"
          icon={Ruler}
          value={`${three.inside} of ${three.tests}`}
          caption={`Landed inside. The rule needed ${needed}, so the forecast stops before this.`}
        />
        <StatCard
          label="Saved on"
          icon={CalendarCheck}
          value={formatLongDate(LOCKED_ON)}
          caption="It will not be edited. We will compare it with the real 2025-26 figures when the government publishes them."
        />
      </section>

      <div className="space-y-6">
        <Card title={`The forecast for ${FORECAST_SEASON}`} subtitle="Average SEC school, in 2024-25 dollars. The bar is the range and the dot is its middle">
          <LockedRanges />
          <p className="mt-4 text-sm leading-relaxed text-text-secondary">
            <strong className="text-text-primary">What it leaves out.</strong> Schools could pay athletes directly from July 1,
            2025, up to $20.5 million each that year. No earlier year had that, so no method trained on the past can see it. If
            the real figure lands above the range, direct pay is one likely reason, but this page can&apos;t prove it.
          </p>
        </Card>

        <Card title="How the method would have done" subtitle="Pick a figure and a distance. Each bar is the range the method would have given beforehand">
          <ChartFrame label="the past-data chart" height={420}>
            <PastTestChart />
          </ChartFrame>
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card title="Why it stops at one year" subtitle="All eight figures together" className="min-w-0">
            <HorizonTable />
            <p className="mt-4 text-sm leading-relaxed text-text-secondary">
              The five-year and ten-year ranges did hold. But the rule lets a longer forecast through only if every shorter one
              passes too. The long tests are also the weakest evidence, because 25 years hold only two separate ten-year
              stretches.
            </p>
          </Card>
          <Card title="Would other choices have changed it?" subtitle="Side checks named in advance. They don't change the forecast" className="min-w-0">
            <Checks />
            <p className="mt-4 text-sm leading-relaxed text-text-secondary">
              Slowing growth came out best every time. Three of the five checks clear 70% at three years, so the miss is close.
              We kept the rule. Moving the mark after seeing the result would make the test worthless.
            </p>
          </Card>
        </div>

        <Card title="What if? The average SEC school to 2034-35" subtitle="Arithmetic on your assumptions, not a forecast. In 2024-25 dollars">
          <WhatIfPanel />
          <div className="mt-6 border-t border-border pt-4 text-sm leading-relaxed text-text-secondary">
            <h3 className="font-semibold text-text-primary">Where the starting values come from</h3>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>
                <strong className="text-text-primary">Growth</strong> starts at half the pace since 2003-04. That is our choice,
                not an estimate.
              </li>
              <li>
                <strong className="text-text-primary">Today&apos;s cap</strong> was $20.5 million in 2025-26 and is estimated at
                $21.3 million for 2026-27. The settlement raises it 4% the next year. We carry 4% on through 2034-35, though it
                is due to be reset every three years.{" "}
                <SourceLink url="https://www.collegesportscommission.org/revenue-sharing" name="College Sports Commission" />
              </li>
              <li>
                <strong className="text-text-primary">The new law</strong> would add up to $22.5 million to keep current athletes
                and $5 million for athletes in smaller sports. Congress passed it on December 20, 2026. As of December 23 the
                President had not signed it. Starting it in 2027-28 and raising it 4% a year are our assumptions.{" "}
                <SourceLink url="https://www.littler.com/news-analysis/asap/congress-passes-protect-college-sports-act" name="Littler" />
              </li>
              <li>
                <strong className="text-text-primary">TV.</strong> The SEC and ESPN signed a ten-year deal that runs through
                2033-34.{" "}
                <SourceLink
                  url="https://www.sportsvideo.org/2020/12/11/espn-sec-ink-10-year-rights-deal-top-football-package-shift-from-cbs-to-abc/"
                  name="Sports Video Group"
                />
              </li>
            </ul>
          </div>
        </Card>

        <Card title="Limits">
          <ul className="grid gap-x-8 gap-y-3 text-sm leading-relaxed text-text-secondary md:grid-cols-2">
            <li>
              <strong className="text-text-primary">The tests overlap.</strong> The same bad year can cause many misses, and the
              eight figures move together. {one.tests} tests are worth far fewer than {one.tests} separate ones.
            </li>
            <li>
              <strong className="text-text-primary">COVID drives many misses.</strong> Spending fell in 2020-21 and jumped back in
              2021-22, and no method here could expect either.
            </li>
            <li>
              <strong className="text-text-primary">We had seen the history.</strong> The rules were written before any method was
              run, but after we had looked at charts of the past.
            </li>
            <li>
              <strong className="text-text-primary">Some things are not forecast at all:</strong> single schools, viewers, wins,
              and athletes&apos; pay.
            </li>
          </ul>
          <p className="mt-4 border-t border-border pt-4 text-sm text-muted">
            The full rules are in{" "}
            <SourceLink url={`${SITE.repo}/blob/main/analytics/protocol/forecast.md`} name="analytics/protocol/forecast.md" />, saved
            in the project&apos;s history before the forecast was run.
          </p>
        </Card>
      </div>
    </div>
  );
}
