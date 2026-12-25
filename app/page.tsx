import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Banknote, CircleHelp, Landmark, TrendingUp } from "lucide-react";
import type { ConfidenceLevel } from "@/lib/types";
import { CutoffTest } from "@/components/finding/CutoffTest";
import { SchoolDrilldown } from "@/components/finding/SchoolDrilldown";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { ConfidenceBadge } from "@/components/ui/ConfidenceBadge";
import { Sources } from "@/components/ui/Sources";
import { StatCard } from "@/components/ui/StatCard";
import { getCaveats, getFinancesMeta, getFinanceSummary, getJumpTest, getRise, getSchoolFinances } from "@/lib/data/finances";
import { SITE } from "@/lib/site";
import { formatLongDate, formatMillions, formatPercent, joinWords } from "@/lib/utils";

export const metadata: Metadata = {
  title: { absolute: `${SITE.name}: athlete pay rarely shows in college finance reports` },
  description:
    "Where 15 public Southeastern Conference schools recorded athlete pay in fiscal 2025, from their NCAA financial reports.",
  alternates: { canonical: "/" },
};

/** Hover text for the badge, which on this page rates the link to NIL, not the amount. */
const LINK_MEANING: Record<ConfidenceLevel, string> = {
  confirmed: "A primary document ties the rise to NIL.",
  reported: "The school has tied the rise to NIL, as quoted in the press.",
  estimated: "Our inference. No document names the line.",
  unknown: "We found no explanation from the school.",
};

export default function HomePage() {
  const meta = getFinancesMeta();
  const summary = getFinanceSummary();
  const schools = getSchoolFinances();
  const test = getJumpTest();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <PageHeader
        title="Athlete pay rarely shows in college finance reports"
        subtitle={`Schools file a yearly financial report with the NCAA. It has a line for paying athletes for their name, image and likeness (NIL). In fiscal 2025, ${summary.on_pay_line.length} of ${summary.schools} public schools in the Southeastern Conference (SEC) used it. Meanwhile, a general cost line jumped at ${summary.jumped}.`}
      />

      <div className="space-y-6">
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Used the athlete-pay line"
            value={`${summary.on_pay_line.length} of ${summary.schools}`}
            icon={Landmark}
            caption={`${joinWords(summary.on_pay_line)}, for ${formatMillions(summary.pay_line_total)}. The other ${summary.schools - summary.on_pay_line.length} show $0. Most closed their books the day before direct pay began.`}
          />
          <StatCard
            label="Had a general cost line jump"
            value={`${summary.jumped} of ${summary.schools}`}
            icon={TrendingUp}
            caption={`One line rose in a year by at least ${formatPercent(test.cutoff)} of everything the school spent the year before.`}
          />
          <StatCard
            label="Have tied the jump to NIL"
            value={`${summary.explained.length} of ${summary.jumped}`}
            icon={CircleHelp}
            caption={`${joinWords(summary.explained)}.`}
          />
          <StatCard
            label="NIL money off the line"
            value={`About $${Math.round(summary.off_pay_line / 1e6)}M`}
            icon={Banknote}
            badge={<ConfidenceBadge level="estimated" />}
            caption={`Fiscal 2025, at ${joinWords(summary.off_pay_line_schools)}. A mix of invoices, a cost rise and a preliminary total.`}
          />
        </section>

        <Card title="Where did the money go? Pick a school" subtitle="All 15 public SEC schools, from their NCAA reports.">
          <SchoolDrilldown />
          <details className="mt-6 border-t border-border pt-4 text-sm text-text-secondary">
            <summary className="cursor-pointer font-medium text-accent">Show all 15 schools in a table</summary>
            <p className="my-3 text-xs text-muted">
              The badge rates how sure we are that the rise is NIL money, not the dollar amount.
            </p>
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="All 15 schools">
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
                        {s.athlete_pay_line === 0 ? "$0" : formatMillions(s.athlete_pay_line)}
                      </td>
                      <td className="py-3 pr-4 text-text-secondary">
                        {rise === null ? (
                          "None"
                        ) : (
                          <>
                            <span className="block font-medium tabular-nums text-text-primary">+{formatMillions(rise)}</span>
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
          </details>
        </Card>

        <Card
          title={`Is 2025 really different? ${test.passed ? "Yes, by our rule" : "By our rule, narrowly not"}`}
          subtitle="Move the cutoff to see how much the answer depends on it."
        >
          <p className="mb-6 max-w-3xl text-sm leading-relaxed text-text-secondary">
            If cost lines jump every year, a jump says little. So before comparing {test.schools_tested} more schools we
            set a rule: at a {formatPercent(test.cutoff)} cutoff, jumps had to be at least twice as common in fiscal
            2025 as in the two years before. They were {test.ratio.toFixed(1)} times as common.{" "}
            {test.near_miss.school} just missed the cutoff, at {(test.near_miss.rise * 100).toFixed(2)}%. A result
            this easy to flip can&apos;t settle the question, so we rely on what schools say themselves.
          </p>
          <CutoffTest tested={test.schools_tested} ratioNeeded={test.ratio_needed} />
        </Card>

        <section aria-label="Go deeper" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <NextStep href="/schools" title="Find your school">
            One page for each of the 16 SEC schools, with its athlete-pay record and every team.
          </NextStep>
          <NextStep href="/explore" title="Explore 261 team budgets">
            Compare any team across all 16 SEC schools over seven years, and share the view.
          </NextStep>
          <NextStep href="/results" title="Did bigger budgets buy better finishes?">
            We tested 224 teams under rules set in advance. Faster growth went with better finishes.
          </NextStep>
          <NextStep href="/oklahoma" title="Oklahoma, team by team">
            Budgets for teams that get no shared revenue grew more slowly than at SEC peers.
          </NextStep>
        </section>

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

        <p className="text-xs leading-relaxed text-muted">
          Real figures, checked against their sources on {formatLongDate(meta.last_updated)}. See{" "}
          <Link href="/built#checks" className="font-medium text-accent underline-offset-2 hover:underline">
            what we could confirm
          </Link>
          . School finance data: Knight-Newhouse College Athletics Database and College Sports Finance, for
          noncommercial use with credit.
        </p>
      </div>
    </div>
  );
}

function NextStep({ href, title, children }: { href: string; title: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="group rounded-xl border border-border bg-surface p-5 transition-colors hover:border-accent/50"
    >
      <span className="flex items-center gap-2 text-sm font-semibold text-text-primary">
        {title}
        <ArrowRight className="h-4 w-4 text-accent transition-transform group-hover:translate-x-0.5" aria-hidden />
      </span>
      <span className="mt-1 block text-sm leading-relaxed text-text-secondary">{children}</span>
    </Link>
  );
}
