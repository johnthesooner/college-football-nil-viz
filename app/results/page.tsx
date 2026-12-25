import type { Metadata } from "next";
import { Gauge, ShieldCheck, Trophy, Users } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { RangeChart, type RangeRow } from "@/components/results/RangeChart";
import { TeamScatter } from "@/components/results/TeamScatter";
import { Card } from "@/components/ui/Card";
import { SourceLink } from "@/components/ui/SourceLink";
import { StatCard } from "@/components/ui/StatCard";
import { SportBars } from "@/components/results/SportBars";
import { BY_SPORT, getCheck, getLeftOut, SIDE_CHECKS } from "@/lib/data/budgetTest";
import { SITE } from "@/lib/site";
import { joinWords, lowerFirst } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Do growing budgets go with better finishes?",
  description:
    "Across 224 Southeastern Conference teams, teams whose budgets grew faster improved more in national finish. The rules were fixed before the test was run. It shows a link, not a cause.",
  alternates: { canonical: "/results" },
};

const NEEDED = 0.1;

export default function ResultsPage() {
  const main = getCheck("main");
  const level = getCheck("spending_level");
  const school = getLeftOut("school");
  const sport = getLeftOut("sport");
  const range = (name: string, label: string, isMain = false): RangeRow => {
    const c = getCheck(name);
    return { label, value: c.correlation, low: c.correlation_low, high: c.correlation_high, main: isMain };
  };
  const gap = main.points_gap ?? 0;
  const opposite = BY_SPORT.filter((s) => s.correlation < 0);
  const sizes = BY_SPORT.map((s) => s.teams);
  const [fewest, most] = [Math.min(...sizes), Math.max(...sizes)];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <PageHeader
        title="Teams whose budgets grew faster also improved more"
        subtitle="Did the college teams that got more money improve more than rivals in the same sport? Companies ask the same thing about ad spend. We committed the rules before comparing any spending with results."
      />

      <div className="space-y-6">
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Correlation"
            icon={Gauge}
            value={main.correlation.toFixed(2)}
            caption={`95% range ${main.correlation_low.toFixed(2)} to ${main.correlation_high.toFixed(2)}. 0 is no link and 1 is a perfect one.`}
          />
          <StatCard
            label="Faster half gained"
            icon={Trophy}
            value={`+${gap.toFixed(1)} points`}
            caption={`More than the slower half (range ${main.points_gap_low?.toFixed(1)} to ${main.points_gap_high?.toFixed(1)}). A national title is worth 100.`}
          />
          <StatCard
            label="Teams tested"
            icon={Users}
            value={main.teams}
            caption={`${main.sports} sports at ${main.schools} schools. Oklahoma is left out, because its numbers suggested the idea.`}
          />
          <StatCard
            label="Variations that agree"
            icon={ShieldCheck}
            value={`${SIDE_CHECKS.filter((c) => getCheck(c.name).correlation_low > 0).length} of ${SIDE_CHECKS.length}`}
            caption="All were chosen in advance. They reuse mostly the same teams, so they aren't separate confirmations."
          />
        </section>

        <Card title="This is a link, not proof that money wins" className="border-accent/40">
          <ul className="grid gap-x-8 gap-y-3 text-sm leading-relaxed text-text-secondary md:grid-cols-2">
            <li>
              <strong className="text-text-primary">We can&apos;t say which came first.</strong> Spending and
              finishes were measured over the same years.
            </li>
            <li>
              <strong className="text-text-primary">Winning costs money.</strong> Deep postseason runs bring travel and
              bonuses, so better results can raise a budget too.
            </li>
            <li>
              <strong className="text-text-primary">Something else can move both.</strong> A new coach or a new building
              can lift spending and results together.
            </li>
            <li>
              <strong className="text-text-primary">It isn&apos;t the effect of NIL.</strong> Payments to athletes from
              outside groups are not in these budgets.
            </li>
          </ul>
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card
            title="Each dot is a team, ranked within its sport"
            subtitle="Budget: 2022-25 average against 2018-20. Finish: average national points, 2022-25 against 2017-19."
            className="min-w-0"
          >
            <TeamScatter />
          </Card>
          <Card title="The result holds in every variation" className="min-w-0">
            <RangeChart
              needed={NEEDED}
              rows={[
                range("main", "Main test", true),
                ...SIDE_CHECKS.map((c) => range(c.name, c.label)),
                { label: "Dropping each school", low: school.lowest, high: school.highest },
                { label: "Dropping each sport", low: sport.lowest, high: sport.highest },
              ]}
            />
            <p className="mt-4 text-xs leading-relaxed text-muted">
              The last two rows show the lowest and highest correlation, not a 95% range.
            </p>
            <p className="mt-4 border-t border-border pt-4 text-sm leading-relaxed text-text-secondary">
              <strong className="text-text-primary">A separate look at size, not growth:</strong> teams that spend the
              most also finish higher, with a correlation of {level.correlation.toFixed(2)} (range{" "}
              {level.correlation_low.toFixed(2)} to {level.correlation_high.toFixed(2)}). That describes the
              conference. It wasn&apos;t a test.
            </p>
          </Card>
        </div>

        <Card
          title={`${opposite.length} of ${BY_SPORT.length} sports point the other way`}
          subtitle={`They are ${joinWords(opposite.map((s) => lowerFirst(s.label)))}. Each sport has only ${fewest} to ${most} teams, too few to judge on its own.`}
        >
          <SportBars rows={BY_SPORT} />
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card title="What to do with this">
            <p className="text-sm leading-relaxed text-text-secondary">
              Don&apos;t raise a budget on this result alone. A link this size is a reason to run a better test: compare
              teams whose budgets rose for an outside reason, such as a new media deal, with similar teams whose
              budgets didn&apos;t. Ad spend works the same way. Channels that got more money often look better because
              they were already growing.
            </p>
          </Card>
          <Card title="How the test was set up">
            <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-text-secondary">
              <li>A budget here is what the school reported spending on the team.</li>
              <li>
                Teams are ranked only against rivals in the same sport, so football&apos;s budget never meets
                golf&apos;s.
              </li>
              <li>
                The range comes from leaving out one school at a time, because teams at one school share a budget
                office.
              </li>
              <li>
                The test needed a correlation of {NEEDED.toFixed(2)} or more, with the whole range above zero. It was
                run once.
              </li>
            </ul>
            <p className="mt-3">
              <SourceLink
                url={`${SITE.repo}/blob/main/analytics/protocol/budget-vs-results.md`}
                name="Read the rules and the full result"
              />
            </p>
          </Card>
        </div>

        <p className="text-xs leading-relaxed text-muted">
          Sources: team spending from the{" "}
          <SourceLink url="https://ope.ed.gov/athletics/" name="U.S. Department of Education" />. Finishes from the{" "}
          <SourceLink url="https://nacda.com/sports/2018/7/17/directorscup-nacda-directorscup-previous-standings-html.aspx" name="Learfield Directors' Cup" />, run by the
          National Association of Collegiate Directors of Athletics. The points shown are averages this project
          calculated. The standings themselves aren&apos;t republished here.
        </p>
      </div>
    </div>
  );
}
