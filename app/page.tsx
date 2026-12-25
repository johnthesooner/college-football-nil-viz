import type { Metadata } from "next";
import { Banknote, CircleHelp, Landmark, ShieldCheck, TrendingUp } from "lucide-react";
import type { ConfidenceLevel, SourceRef } from "@/lib/types";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { ConfidenceBadge } from "@/components/ui/ConfidenceBadge";
import { SourceLink } from "@/components/ui/SourceLink";
import { ChartFrame } from "@/components/charts/ChartFrame";
import { CostJumpChart, SpendingIndexChart } from "@/components/charts/FinanceCharts";
import {
  getCaveats,
  getChecks,
  getCostJumps,
  getFinancesMeta,
  getFinanceSummary,
  getGrowthTwoWays,
  getJumpTest,
  getOUSources,
  getOUSports,
  getRise,
  getSchoolFinances,
  getSportGrowth,
  getUnpaidIndex,
} from "@/lib/data/finances";

export const metadata: Metadata = {
  title: "Athlete pay rarely shows in SEC finance reports — NIL & Transfer Portal",
  description:
    "Real figures: where 15 public SEC schools recorded athlete pay in fiscal 2025, from their NCAA financial reports.",
};

/** Hover text for the badge, which on this page rates the link to NIL, not the amount. */
const LINK_MEANING: Record<ConfidenceLevel, string> = {
  confirmed: "A primary document ties the rise to NIL.",
  reported: "The school has tied the rise to NIL, as quoted in the press.",
  estimated: "Our inference. No document names the line.",
  unknown: "We found no explanation from the school.",
};

const list = (names: string[]): string =>
  names.length < 3 ? names.join(" and ") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
const millions = (x: number): string => `$${(x / 1e6).toFixed(1)}M`;
const pct = (x: number): string => `${Math.round(x * 100)}%`;
const longDate = (iso: string): string =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" });

export default function HomePage() {
  const meta = getFinancesMeta();
  const summary = getFinanceSummary();
  const schools = getSchoolFinances();
  const jumps = getCostJumps();
  const test = getJumpTest();
  const sports = getOUSports();
  const index = getUnpaidIndex();
  const noTrack = getUnpaidIndex(true);
  const last = index[index.length - 1];
  const lastNoTrack = noTrack[noTrack.length - 1];
  const checks = getChecks();
  const yearly = checks.yearly_totals;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHeader
        title="Athlete pay rarely shows in SEC finance reports"
        subtitle={`Division I schools file a yearly financial report with the NCAA. It has a line for paying athletes for their name, image and likeness (NIL). In fiscal 2025, ${summary.on_pay_line.length} of ${summary.schools} public SEC schools used it.`}
      />

      <div className="space-y-6">
        <div
          role="note"
          className="flex items-start gap-3 rounded-xl border border-success/40 bg-success/10 px-4 py-3"
        >
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden />
          <p className="text-sm leading-relaxed text-text-secondary">
            <span className="font-semibold text-success">Real figures</span> from schools’ NCAA financial reports and federal data, checked on{" "}
            {longDate(meta.last_updated)}. Read{" "}
            <a href="#checks" className="font-medium text-accent underline-offset-2 hover:underline">
              what we could confirm
            </a>{" "}
            and the{" "}
            <a href="#limits" className="font-medium text-accent underline-offset-2 hover:underline">
              limits
            </a>{" "}
            before quoting them.
          </p>
        </div>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Used the athlete-pay line"
            value={`${summary.on_pay_line.length} of ${summary.schools}`}
            icon={Landmark}
            caption={`${list(summary.on_pay_line)}, for ${millions(summary.pay_line_total)}. The other ${summary.schools - summary.on_pay_line.length} show $0. Most closed their books the day before direct pay began.`}
          />
          <StatCard
            label="Had a general cost line jump"
            value={`${summary.jumped} of ${summary.schools}`}
            icon={TrendingUp}
            caption={`One line rose in a year by at least ${pct(test.cutoff)} of everything the school spent the year before.`}
          />
          <StatCard
            label="Have tied the jump to NIL"
            value={`${summary.explained.length} of ${summary.jumped}`}
            icon={CircleHelp}
            caption={`${list(summary.explained)}.`}
          />
          <StatCard
            label="NIL money off the line"
            value={`About $${Math.round(summary.off_pay_line / 1e6)}M`}
            icon={Banknote}
            badge={<ConfidenceBadge level="estimated" />}
            caption={`Fiscal 2025, at ${list(summary.off_pay_line_schools)}. A mix of invoices, a cost rise and a preliminary total.`}
          />
        </section>

        <Card
          title="Schools where a general cost line jumped in fiscal 2025"
          subtitle="Rise from fiscal 2024. The line is overhead and maintenance at Oklahoma, and fundraising and marketing at the other six."
        >
          <ChartFrame label="the cost jumps" height={300}>
            <CostJumpChart data={jumps} />
          </ChartFrame>
        </Card>

        <Card
          title="All 15 public SEC schools"
          subtitle="Fiscal 2025. The badge rates how sure we are that the rise is NIL money, not the dollar amount."
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[52rem] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="py-2 pr-4 font-medium">School</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Athlete-pay line</th>
                  <th scope="col" className="py-2 pr-4 font-medium">General line that jumped</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Is it NIL?</th>
                  <th scope="col" className="py-2 pr-4 font-medium">What the records say</th>
                  <th scope="col" className="py-2 font-medium">Sources</th>
                </tr>
              </thead>
              <tbody>
                {schools.map((s) => {
                  const rise = getRise(s);
                  return (
                    <tr key={s.school} className="border-b border-border/60 align-top last:border-0">
                      <th scope="row" className="whitespace-nowrap py-3 pr-4 font-medium text-text-primary">
                        {s.school}
                      </th>
                      <td className="py-3 pr-4 text-right tabular-nums text-text-secondary">
                        {s.athlete_pay_line === 0 ? "$0" : millions(s.athlete_pay_line)}
                      </td>
                      <td className="py-3 pr-4 text-text-secondary">
                        {rise === null ? (
                          "None"
                        ) : (
                          <>
                            <span className="block font-medium tabular-nums text-text-primary">+{millions(rise)}</span>
                            <span className="block text-xs">{s.general_line}</span>
                          </>
                        )}
                      </td>
                      <td className="py-3 pr-4">
                        {s.nil_link && <ConfidenceBadge level={s.nil_link} title={LINK_MEANING[s.nil_link]} />}
                      </td>
                      <td className="min-w-[17rem] py-3 pr-4 leading-relaxed text-text-secondary">{s.notes}</td>
                      <td className="min-w-[9rem] py-3">
                        <Sources items={s.sources} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title={`We tested the pattern, and it ${test.passed ? "held" : "narrowly failed"}`}>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="space-y-2 text-sm leading-relaxed text-text-secondary">
              <p>
                If cost lines jump every year, a jump says little. So before comparing {test.schools_tested} more
                schools we set a rule: jumps had to be at least twice as common in fiscal 2025 as in the two years
                before.
              </p>
              <p>
                They were {test.ratio.toFixed(1)} times as common, so the test failed. It was close.{" "}
                {test.near_miss.school}’s {(test.near_miss.rise * 100).toFixed(2)}% rise just missed the{" "}
                {pct(test.cutoff)} cutoff, and counting it would have passed. A count this close can’t settle
                the question, so we rely on what schools say themselves.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <caption className="mb-2 text-left text-xs text-muted">
                  Schools with a jump, out of the {test.schools_tested} added for the test. Fiscal 2021 and 2022 were
                  left out of the rule because COVID cut spending and then restored it.
                </caption>
                <thead>
                  <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
                    {test.years.map((y) => (
                      <th key={y.year} scope="col" className="px-2 py-2 text-center font-medium">
                        {y.year}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    {test.years.map((y) => (
                      <td key={y.year} className="px-2 py-3 text-center text-lg font-semibold tabular-nums text-text-primary">
                        {y.jumps}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </Card>

        <section className="space-y-6 pt-4">
          <div>
            <h2 className="text-xl font-semibold text-text-primary">Oklahoma: every team, not just football</h2>
            <p className="mt-1 max-w-3xl text-sm leading-relaxed text-text-secondary">
              Six of Oklahoma’s 21 teams have shared revenue since July 2025. The spending data
              below stops at 2024-25, before that money was paid.
            </p>
          </div>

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
              <div className="mt-2 overflow-x-auto">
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
            <div className="overflow-x-auto">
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
                      <td className="py-2.5 pr-4 text-right tabular-nums text-text-primary">{pct(g.ou)}</td>
                      <td className="py-2.5 pr-4 text-right tabular-nums text-text-secondary">{pct(g.sec_median)}</td>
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
            <div className="overflow-x-auto">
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
                    <th scope="col" className="py-2 pr-4 text-right font-medium">Score, 2021-25</th>
                    <th scope="col" className="py-2 text-right font-medium">Score, 2025-26</th>
                  </tr>
                </thead>
                <tbody>
                  {sports.map((s) => (
                    <tr key={s.sport} className="border-b border-border/60 last:border-0">
                      <th scope="row" className="py-2.5 pr-4 font-medium text-text-primary">{s.sport}</th>
                      <td className="py-2.5 pr-4 text-text-secondary">{s.shares_revenue ? "Yes" : "No"}</td>
                      <td className="py-2.5 pr-4 text-right tabular-nums text-text-secondary">
                        {millions(s.spending_2024_25)}
                      </td>
                      <td className="py-2.5 pr-4 text-right tabular-nums text-text-primary">{pct(getSportGrowth(s))}</td>
                      <td className="py-2.5 pr-4 text-right tabular-nums text-text-secondary">
                        {s.sec_median_growth === null ? "n/a" : pct(s.sec_median_growth)}
                      </td>
                      <td className="py-2.5 pr-4 text-right tabular-nums text-text-secondary">
                        {s.ncaa_report_growth === null ? "not split" : pct(s.ncaa_report_growth)}
                      </td>
                      <td className="py-2.5 pr-4 text-right tabular-nums text-text-secondary">{Math.round(s.score_before)}</td>
                      <td className="py-2.5 pr-4 text-right tabular-nums text-text-primary">{Math.round(s.score_2021_25)}</td>
                      <td className="py-2.5 text-right tabular-nums text-text-secondary">{Math.round(s.score_2025_26)}</td>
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
        </section>

        <Card
          title="What a second check confirmed"
          subtitle={`${longDate(checks.checked_on)}. A match shows that we copied the reports correctly, not that schools reported correctly.`}
          className="scroll-mt-20"
          id="checks"
        >
          <ul className="list-disc space-y-3 pl-5 text-sm leading-relaxed text-text-secondary">
            <li>
              <span className="font-medium text-text-primary">Schools’ own reports.</span> We read them for{" "}
              {checks.own_reports.schools} schools. {checks.own_reports.same.toLocaleString("en-US")} of{" "}
              {checks.own_reports.figures.toLocaleString("en-US")} figures matched. We fixed the other, a golf total
              that no finding uses.
            </li>
            <li>
              <span className="font-medium text-text-primary">Yearly revenue and spending.</span> All{" "}
              {yearly.latest_year_held} totals for fiscal 2025 match a school’s report or a figure in the press. For
              fiscal 2019 to 2024, {yearly.outside_source - yearly.latest_year_outside_source} of{" "}
              {yearly.held - yearly.latest_year_held} match a report, an audit or the press. Another{" "}
              {yearly.two_databases} rest on two databases that agree, and {yearly.one_database} on one.
            </li>
            <li>
              <span className="font-medium text-text-primary">Spending by sport, fiscal 2025.</span>{" "}
              {checks.sport_totals_second_source} of {checks.sport_totals} totals have a second source,{" "}
              {checks.sport_totals_in_groups} of them only as part of a larger sum. The rest are{" "}
              {list(checks.single_source.map((s) => `${s.count} at ${s.school}`))}.
            </li>
          </ul>
          <details className="mt-4 text-sm text-text-secondary">
            <summary className="cursor-pointer font-medium text-accent">Show each school</summary>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[40rem] text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
                    <th scope="col" className="py-2 pr-4 font-medium">School</th>
                    <th scope="col" className="py-2 pr-4 font-medium">Own reports read</th>
                    <th scope="col" className="py-2 pr-4 text-right font-medium">Yearly totals matched outside the databases</th>
                    <th scope="col" className="py-2 text-right font-medium">Fiscal 2025 sport totals with a second source</th>
                  </tr>
                </thead>
                <tbody>
                  {checks.by_school.map((c) => (
                    <tr key={c.school} className="border-b border-border/60 last:border-0">
                      <th scope="row" className="py-2 pr-4 font-medium text-text-primary">{c.school}</th>
                      <td className="py-2 pr-4">{c.own_reports_read ?? "None"}</td>
                      <td className="py-2 pr-4 text-right tabular-nums">
                        {c.yearly_totals_outside} of {c.yearly_totals}
                      </td>
                      <td className="py-2 text-right tabular-nums">
                        {c.sport_totals === null ? "None held" : `${c.sport_totals_second_source} of ${c.sport_totals}`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </Card>

        <Card title="What these figures can't tell you" className="scroll-mt-20" id="limits">
          <ul className="list-disc space-y-3 pl-5 text-sm leading-relaxed text-text-secondary">
            {getCaveats().map((c) => (
              <li key={c.text}>
                {c.text}
                {c.sources.length > 0 && (
                  <span className="mt-1 block">
                    <Sources items={c.sources} inline />
                  </span>
                )}
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Credits and terms" subtitle={meta.license}>
          <ul className="space-y-1.5 text-sm text-text-secondary">
            {meta.credits.map((c) => (
              <li key={c.url} className="flex flex-wrap items-baseline gap-x-2">
                <SourceLink url={c.url} name={c.name} />
                <span className="text-xs text-muted">{c.terms}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs leading-relaxed text-muted">
            Research and drafting used Claude, an AI model, working to the author’s brief.
          </p>
        </Card>
      </div>
    </div>
  );
}

function Sources({ items, inline = false }: { items: SourceRef[]; inline?: boolean }) {
  return (
    <span className={inline ? "flex flex-wrap gap-x-4 gap-y-1" : "flex flex-col gap-1"}>
      {items.map((s) => (
        <SourceLink key={s.url} url={s.url} name={s.name} />
      ))}
    </span>
  );
}
