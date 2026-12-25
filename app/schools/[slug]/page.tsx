import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowDownRight, ArrowUpRight, ChartNoAxesColumn, Landmark, Percent, Rocket, TrendingUp, Wallet } from "lucide-react";
import { SchoolRecord } from "@/components/finding/SchoolRecord";
import { PageHeader } from "@/components/layout/PageHeader";
import { SchoolTools } from "@/components/schools/SchoolTools";
import { TeamTable } from "@/components/schools/TeamTable";
import { Card } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { SourceLink } from "@/components/ui/SourceLink";
import { getRise } from "@/lib/data/finances";
import { formatChange, formatDollars, ordinal } from "@/lib/explore/compute";
import { FIRST_SEASON, LATEST_SEASON } from "@/lib/explore/data";
import {
  describeBudgets,
  describeEarlierJumps,
  describeRecord,
  exploreHref,
  getHighlights,
  getSchoolProfile,
  MIN_SCHOOLS_TO_RANK,
  PRICE_GROWTH,
  SCHOOL_SLUGS,
  type SchoolTeam,
} from "@/lib/schools/school";
import { formatPercent } from "@/lib/utils";

const LINK = "font-medium text-accent underline-offset-2 hover:underline";

type Props = { params: Promise<{ slug: string }> };

/** Only the 16 schools have a page. Any other address is a 404. */
export const dynamicParams = false;
export const generateStaticParams = () => SCHOOL_SLUGS.map((slug) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const profile = getSchoolProfile((await params).slug);
  if (!profile) return {};
  return {
    title: `${profile.school}: athlete pay and team budgets`,
    description: `${describeRecord(profile)} ${profile.finance ? `${describeEarlierJumps(profile.school)} ` : ""}${describeBudgets(profile)}`,
    alternates: { canonical: `/schools/${profile.slug}` },
  };
}

export default async function SchoolPage({ params }: Props) {
  const profile = getSchoolProfile((await params).slug);
  if (!profile) notFound();
  const { school, finance, lines, total, growth, teams } = profile;
  const rise = finance ? getRise(finance) : null;
  const { highest, lowest, fastest } = getHighlights(teams);
  const against = (t: SchoolTeam) =>
    `${formatDollars(t.spending.value)}, ${t.ratio.toFixed(t.ratio < 0.995 ? 2 : 1)} times the SEC median. ${ordinal(t.spending.rank)} of ${t.spending.of}.`;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <PageHeader title={school} subtitle={`${describeRecord(profile)} ${describeBudgets(profile)}`} />
      <SchoolTools slug={profile.slug} />

      <div className="space-y-6">
        <section aria-label="Key figures" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Athlete-pay line"
            icon={Landmark}
            value={!finance ? "Not covered" : finance.athlete_pay_line === 0 ? "$0" : formatDollars(finance.athlete_pay_line)}
            caption={
              finance
                ? "Fiscal 2025, in the school's NCAA report. A $0 does not mean athletes went unpaid or that the report is wrong."
                : "Vanderbilt is private, and we found no public copy of its NCAA report."
            }
          />
          <StatCard
            label="Cost line jump, 2025"
            icon={TrendingUp}
            value={!finance ? "Not covered" : rise === null ? "None" : `+${formatDollars(rise)}`}
            caption={
              rise !== null
                ? `${finance?.general_line}, against fiscal 2024. ${describeEarlierJumps(school)}`
                : finance
                  ? `No general cost rose by 5% or more of the school's spending. ${describeEarlierJumps(school)}`
                  : "This also comes from the NCAA report."
            }
          />
          <StatCard
            label="Team budgets"
            icon={Wallet}
            value={formatDollars(total.value)}
            caption={`${LATEST_SEASON}, ${ordinal(total.rank)} of ${total.of}. The SEC median is ${formatDollars(total.median)}.`}
          />
          <StatCard
            label={`Growth since ${FIRST_SEASON}`}
            icon={Percent}
            value={formatChange(growth.value)}
            caption={`${ordinal(growth.rank)} of ${growth.of}. The SEC median is ${formatChange(growth.median)}, and prices rose ${formatPercent(PRICE_GROWTH)}.`}
          />
        </section>

        {finance && (
          <Card title="Where did the money go?" subtitle={`From ${school}'s yearly report to the NCAA.`}>
            <SchoolRecord school={finance} lines={lines} showAmounts={false} />
            {school === "Oklahoma" && (
              <p className="mt-3 text-sm">
                <Link href="/oklahoma" className={LINK}>
                  Read more on Oklahoma&apos;s teams that get no shared revenue
                </Link>
              </p>
            )}
          </Card>
        )}

        <section aria-label="Teams that stand out" className="grid gap-4 md:grid-cols-3">
          <StandOut icon={ArrowUpRight} label="Highest against SEC rivals" team={highest} text={against(highest)} />
          <StandOut icon={ArrowDownRight} label="Lowest against SEC rivals" team={lowest} text={against(lowest)} />
          <StandOut
            icon={Rocket}
            label="Fastest-growing budget"
            team={fastest}
            text={`${formatChange(fastest.growth.value)} since ${FIRST_SEASON}. The median for the sport is ${formatChange(fastest.growth.median)}.`}
          />
        </section>

        <Card
          title={`All ${teams.length} teams`}
          subtitle="Each dot is a school. Click a heading to sort, or a team to compare it over time."
          action={
            <Link href={exploreHref(school)} className={`inline-flex items-center gap-1.5 text-sm ${LINK}`}>
              <ChartNoAxesColumn className="h-4 w-4" aria-hidden />
              Compare schools
            </Link>
          }
        >
          <TeamTable school={school} teams={teams} />
          <ul className="mt-4 list-disc space-y-1.5 border-t border-border pl-5 pt-4 text-sm leading-relaxed text-text-secondary">
            <li>
              {school} left {formatPercent(profile.unassigned)} of its athletic spending off these teams in{" "}
              {LATEST_SEASON}, so a small budget can be a bookkeeping choice.
            </li>
            {profile.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
            <li>
              Change in finish is the change in average national points, 2022-25 against 2017-19. A national title is
              worth 100. One school has too few teams to show whether money helped, so see{" "}
              <Link href="/results" className={LINK}>
                the test across 224 teams
              </Link>
              . A dash means there were too few results to compare.
            </li>
            <li>
              The federal report counts cross country with track. The three teams above are picked from sports with at
              least {MIN_SCHOOLS_TO_RANK} SEC schools.
            </li>
          </ul>
          <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
            <SourceLink url="https://ope.ed.gov/athletics/" name="U.S. Department of Education, Equity in Athletics" />
            <SourceLink url="https://www.bls.gov/cpi/" name="U.S. Bureau of Labor Statistics, consumer prices" />
            <Link href="/built#credits" className="inline-flex min-h-6 items-center text-xs text-info hover:underline">
              All credits
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}

function StandOut({ icon: Icon, label, team, text }: { icon: typeof Rocket; label: string; team: SchoolTeam; text: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-5">
      <p className="flex items-center gap-2 text-xs text-muted">
        <Icon className="h-4 w-4 text-accent" aria-hidden />
        {label}
      </p>
      <p className="mt-1.5 text-lg font-semibold text-text-primary">{team.label}</p>
      <p className="mt-1 text-sm leading-relaxed text-text-secondary">{text}</p>
    </div>
  );
}
