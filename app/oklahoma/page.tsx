import type { Metadata } from "next";
import Link from "next/link";
import { ChartFrame } from "@/components/charts/ChartFrame";
import { SpendingIndexChart } from "@/components/charts/FinanceCharts";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { Sources } from "@/components/ui/Sources";
import { getGrowthTwoWays, getOUSources, getOUSports, getSportGrowth, getUnpaidIndex } from "@/lib/data/finances";
import { formatMillions, formatPercent } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Oklahoma: every team, not just football",
  description:
    "Budgets for Oklahoma's 15 teams that get no shared revenue grew more slowly than at other SEC schools, before Oklahoma paid any athletes.",
  alternates: { canonical: "/oklahoma" },
};

export default function OklahomaPage() {
  const sports = getOUSports();
  const index = getUnpaidIndex();
  const noTrack = getUnpaidIndex(true);
  const last = index[index.length - 1];
  const lastNoTrack = noTrack[noTrack.length - 1];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <PageHeader
        title="Oklahoma: every team, not just football"
        subtitle="Six of Oklahoma’s 21 teams have shared revenue since July 2025. The spending data below stops at 2024-25, before that money was paid."
      />
      <div className="space-y-6">
        <Card
          title="Budgets for Oklahoma's 15 other teams grew more slowly than at SEC peers"
          subtitle="Spending on teams that get no shared revenue; 2018-19 = 100. The gap opened before Oklahoma paid any athletes. Its size is uncertain."
        >
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div>
              <h3 className="mb-2 text-sm font-semibold text-text-primary">All 15 teams</h3>
              <ChartFrame label="the spending index" height={260}>
                <SpendingIndexChart data={index} height={260} />
              </ChartFrame>
            </div>
            <div>
              <h3 className="mb-2 text-sm font-semibold text-text-primary">Without track and cross country</h3>
              <ChartFrame label="the spending index without track" height={260}>
                <SpendingIndexChart data={noTrack} height={260} />
              </ChartFrame>
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-text-secondary">
            By {last.year}, spending was up {Math.round(last.ou - 100)}% at Oklahoma and{" "}
            {Math.round(last.sec_median - 100)}% at the median SEC school. More than half of that gap comes from
            track, where Oklahoma’s costs were unusually high in the first year. Without track, it is{" "}
            {Math.round(lastNoTrack.ou - 100)}% against {Math.round(lastNoTrack.sec_median - 100)}%. We added this
            comparison after seeing the data, so treat it as a lead, not a test.
          </p>
          <details className="mt-3 text-sm text-text-secondary">
            <summary className="cursor-pointer font-medium text-accent">Show the numbers</summary>
            <div className="mt-2 overflow-x-auto" tabIndex={0} role="region" aria-label="Spending index by year">
              <table className="w-full min-w-[40rem] text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
                    <th scope="col" className="py-2 pr-4 font-medium">Year</th>
                    <th scope="col" className="py-2 pr-4 text-right font-medium">Oklahoma</th>
                    <th scope="col" className="py-2 pr-4 text-right font-medium">SEC median</th>
                    <th scope="col" className="py-2 pr-4 text-right font-medium">Oklahoma, without track</th>
                    <th scope="col" className="py-2 pr-4 text-right font-medium">SEC median, without track</th>
                    <th scope="col" className="py-2 text-right font-medium">Prices</th>
                  </tr>
                </thead>
                <tbody>
                  {index.map((p, i) => (
                    <tr key={p.year} className="border-b border-border/60 last:border-0">
                      <th scope="row" className="py-2 pr-4 font-medium text-text-primary">{p.year}</th>
                      <td className="py-2 pr-4 text-right tabular-nums">{p.ou.toFixed(1)}</td>
                      <td className="py-2 pr-4 text-right tabular-nums">{p.sec_median.toFixed(1)}</td>
                      <td className="py-2 pr-4 text-right tabular-nums">{noTrack[i].ou.toFixed(1)}</td>
                      <td className="py-2 pr-4 text-right tabular-nums">{noTrack[i].sec_median.toFixed(1)}</td>
                      <td className="py-2 text-right tabular-nums">{p.prices.toFixed(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </Card>

        <Card
          title="How much slower depends on which report you read"
          subtitle="Schools report spending by sport twice, to the federal government and to the NCAA. Oklahoma’s two reports differ, and it has not said why. Growth from 2018-19 to 2024-25."
        >
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Growth in both reports">
            <table className="w-full min-w-[36rem] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="py-2 pr-4 font-medium">Teams</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Report</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Oklahoma</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">SEC median</th>
                  <th scope="col" className="py-2 text-right font-medium">Other schools compared</th>
                </tr>
              </thead>
              <tbody>
                {getGrowthTwoWays().map((g) => (
                  <tr key={`${g.group}-${g.report}`} className="border-b border-border/60 last:border-0">
                    <th scope="row" className="py-2.5 pr-4 font-medium text-text-primary">{g.group}</th>
                    <td className="py-2.5 pr-4 text-text-secondary">{g.report === "ncaa" ? "NCAA" : "Federal"}</td>
                    <td className="py-2.5 pr-4 text-right tabular-nums text-text-primary">{formatPercent(g.ou)}</td>
                    <td className="py-2.5 pr-4 text-right tabular-nums text-text-secondary">{formatPercent(g.sec_median)}</td>
                    <td className="py-2.5 text-right tabular-nums text-text-secondary">{g.sec_schools_compared}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-text-secondary">
            Oklahoma’s unpaid teams trail in both, so the direction is firm. The size is not.
          </p>
        </Card>

        <Card
          title="Spending and national finish, by sport"
          subtitle="Growth runs from 2018-19 to 2024-25, in federal data unless a column says otherwise. The score averages points for NCAA finish: 100 is a title, 0 is not qualifying. Before NIL means 2017-18, 2018-19 and 2020-21."
        >
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Spending and finish by sport">
            <table className="w-full min-w-[62rem] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="py-2 pr-4 font-medium">Sport</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Shares revenue</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Spending, 2024-25</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Growth, Oklahoma</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Growth, SEC median</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Growth, Oklahoma’s NCAA report</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Score, before NIL</th>
                  <th scope="col" className="py-2 text-right font-medium">Score, 2021-25</th>
                </tr>
              </thead>
              <tbody>
                {sports.map((s) => (
                  <tr key={s.sport} className="border-b border-border/60 last:border-0">
                    <th scope="row" className="py-2.5 pr-4 font-medium text-text-primary">{s.sport}</th>
                    <td className="py-2.5 pr-4 text-text-secondary">{s.shares_revenue ? "Yes" : "No"}</td>
                    <td className="py-2.5 pr-4 text-right tabular-nums text-text-secondary">
                      {formatMillions(s.spending_2024_25)}
                    </td>
                    <td className="py-2.5 pr-4 text-right tabular-nums text-text-primary">{formatPercent(getSportGrowth(s))}</td>
                    <td className="py-2.5 pr-4 text-right tabular-nums text-text-secondary">
                      {s.sec_median_growth === null ? "n/a" : formatPercent(s.sec_median_growth)}
                    </td>
                    <td className="py-2.5 pr-4 text-right tabular-nums text-text-secondary">
                      {s.ncaa_report_growth === null ? "not split" : formatPercent(s.ncaa_report_growth)}
                    </td>
                    <td className="py-2.5 pr-4 text-right tabular-nums text-text-secondary">{Math.round(s.score_before)}</td>
                    <td className="py-2.5 text-right tabular-nums text-text-primary">{Math.round(s.score_2021_25)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted">
            n/a: too few SEC schools have the sport. Not split: the NCAA report counts both gymnastics teams together.
            Where the two growth figures are far apart, treat both as uncertain. Results after 2021 do not show that NIL caused them.
          </p>
          <p className="mt-2">
            <Sources items={getOUSources()} inline />
          </p>
        </Card>

        <p className="text-sm text-text-secondary">
          See how each of these teams ranks on{" "}
          <Link href="/schools/oklahoma" className="font-medium text-accent underline-offset-2 hover:underline">
            Oklahoma&apos;s school page
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
