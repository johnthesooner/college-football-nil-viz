import type { Metadata } from "next";
import Link from "next/link";
import { Boxes, FlaskConical, GitCommitHorizontal, ListChecks } from "lucide-react";
import { ChecksCard } from "@/components/built/ChecksCard";
import { ModelMap } from "@/components/built/ModelMap";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { SourceLink } from "@/components/ui/SourceLink";
import { getLeftOut } from "@/lib/data/budgetTest";
import { getFinancesMeta } from "@/lib/data/finances";
import { MODEL_NODES, REPORT_AGREEMENT, TEST_COUNT } from "@/lib/data/modelMap";
import { formatChange } from "@/lib/explore/compute";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "How it was built",
  description:
    "The SQL models, tests and checks behind the numbers: a dbt project on DuckDB that builds the site's data and fails if the two disagree.",
  alternates: { canonical: "/built" },
};

const STEPS = [
  {
    icon: FlaskConical,
    title: "Rules come first",
    text: "Both tests and the forecast had rules first. One test failed, and the forecast stopped at one year. The code history shows the order for the budget test and the forecast. For the cost-line test, you have only our word.",
  },
  {
    icon: Boxes,
    title: "SQL feeds the charts",
    text: "dbt models turn the source files into tables. The pages read an export of those tables.",
  },
  {
    icon: ListChecks,
    title: "Totals tie out",
    text: "Team budgets plus unassigned costs equal what each school reported, in all 112 school-years.",
  },
  {
    icon: GitCommitHorizontal,
    title: "One command rechecks it all",
    text: "It runs every query Explore can show, recalculates those figures, the school, rivals and playoff pages and the forecast a second way, and fails if one differs. GitHub is set to run it on each change.",
  },
];

export default function BuiltPage() {
  const meta = getFinancesMeta();
  const school = getLeftOut("school");
  const models = MODEL_NODES.filter((n) => n.sql !== null).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <PageHeader
        title="How it was built"
        subtitle={`${models} SQL models with ${TEST_COUNT} tests, written in dbt and run on DuckDB, feed every page but Oklahoma. That page, and the counts under “What a second check confirmed”, come from study files that aren't in this project's code. Amounts from documents were entered by hand, each with its source.`}
      />

      <div className="space-y-6">
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-xl border border-border bg-surface p-5">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-text-primary">
                <Icon className="h-4 w-4 text-accent" aria-hidden />
                {title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-text-secondary">{text}</p>
            </div>
          ))}
        </section>

        <Card
          title="Pick a table to trace it"
          subtitle="Source files are on the left and pages on the right. The map is drawn from dbt's own output."
        >
          <ModelMap />
        </Card>

        <Card
          title="Two official reports, and four schools where they disagree"
          subtitle="Schools report each sport's spending to the federal government and to the NCAA. How far the federal figure sits from the NCAA one, 2024-25."
        >
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Agreement between the two reports">
            <table className="w-full min-w-[36rem] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted">
                  <th scope="col" className="py-2 pr-4 font-medium">School</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Sports within 1%</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Typical gap</th>
                  <th scope="col" className="py-2 text-right font-medium">Lowest to highest</th>
                </tr>
              </thead>
              <tbody>
                {[...REPORT_AGREEMENT]
                  .sort((a, b) => Math.abs(b.median_gap) - Math.abs(a.median_gap) || a.school.localeCompare(b.school))
                  .map((r) => (
                    <tr key={r.school} className="border-b border-border/60 last:border-0">
                      <th scope="row" className="py-2 pr-4 font-medium text-text-primary">{r.school}</th>
                      <td className="py-2 pr-4 text-right tabular-nums text-text-secondary">
                        {r.sports_within_1_percent} of {r.sports_compared}
                      </td>
                      <td className="py-2 pr-4 text-right tabular-nums text-text-primary">{formatChange(r.median_gap)}</td>
                      <td className="py-2 text-right tabular-nums text-text-secondary">
                        {formatChange(r.lowest_gap)} to {formatChange(r.highest_gap)}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-text-secondary">
            The Oklahoma findings were run on both reports. Their direction held, but their size did not. The budget
            test uses federal figures only. Leaving out any one school moves its correlation no further than{" "}
            {school.lowest.toFixed(2)} to {school.highest.toFixed(2)}.{" "}
            <Link href="/results" className="font-medium text-accent underline-offset-2 hover:underline">
              See the budget test
            </Link>
            . Auburn, Florida and Vanderbilt have no NCAA
            figures by sport to compare.
          </p>
        </Card>

        <ChecksCard />

        <div className="grid gap-6 lg:grid-cols-2">
          <Card title="Who did what">
            <p className="text-sm leading-relaxed text-text-secondary">
              {SITE.author} set the questions and the standards: rules before results, a source for every figure, and
              gaps left as gaps. Claude, an AI model, did most of the research, code and drafting to that brief.
            </p>
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
              <li>
                <SourceLink url={SITE.repo} name="Code on GitHub" />
              </li>
              <li>
                <SourceLink url={SITE.linkedin} name="LinkedIn" />
              </li>
            </ul>
          </Card>

          <Card id="credits" className="scroll-mt-20" title="Credits and terms" subtitle={meta.license}>
          <ul className="space-y-1.5 text-sm text-text-secondary">
            {meta.credits.map((c) => (
              <li key={c.url} className="flex flex-wrap items-baseline gap-x-2">
                <SourceLink url={c.url} name={c.name} />
                <span className="text-xs text-muted">{c.terms}</span>
              </li>
            ))}
          </ul>
        </Card>
        </div>
      </div>
    </div>
  );
}
