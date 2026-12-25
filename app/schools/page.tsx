import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { getEarlierJumps } from "@/lib/data/costLines";
import { getRise } from "@/lib/data/finances";
import { formatChange, formatDollars, ordinal } from "@/lib/explore/compute";
import { FIRST_SEASON, LATEST_SEASON } from "@/lib/explore/data";
import { getSchoolProfile, SCHOOL_SLUGS } from "@/lib/schools/school";

export const metadata: Metadata = {
  title: "Find your school",
  description:
    "One page for each of the 16 Southeastern Conference schools: where its athlete pay shows up, and how every team's budget ranks.",
  alternates: { canonical: "/schools" },
};

export default function SchoolsPage() {
  const profiles = SCHOOL_SLUGS.flatMap((slug) => getSchoolProfile(slug) ?? []);
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <PageHeader
        title="Find your school"
        subtitle="Where each Southeastern Conference (SEC) school's athlete pay shows up, and how every team's budget ranks."
      />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {profiles.map(({ school, slug, finance, total, growth, teams }) => {
          const rise = finance ? getRise(finance) : null;
          return (
            <li key={slug}>
              <Link
                href={`/schools/${slug}`}
                className="block h-full rounded-xl border border-border bg-surface p-5 transition-colors hover:border-accent/50"
              >
                <span className="text-base font-semibold text-text-primary">{school}</span>
                <span className="mt-3 grid grid-cols-[1fr_auto] gap-x-3 gap-y-1.5 text-sm">
                  <span className="text-muted">Athlete-pay line</span>
                  <span className="text-right tabular-nums text-text-primary">
                    {!finance ? "Not covered" : finance.athlete_pay_line === 0 ? "$0" : formatDollars(finance.athlete_pay_line)}
                  </span>
                  <span className="text-muted">Cost line jump, 2025</span>
                  <span className="text-right tabular-nums text-text-primary">
                    {!finance ? "Not covered" : rise === null ? "None" : `+${formatDollars(rise)}`}
                  </span>
                  <span className="text-muted">Earlier jumps</span>
                  <span className="text-right tabular-nums text-text-primary">
                    {!finance ? "Not covered" : getEarlierJumps(school).join(", ") || "None"}
                  </span>
                  <span className="text-muted">{teams.length} team budgets</span>
                  <span className="text-right tabular-nums text-text-primary">
                    {formatDollars(total.value)}, {ordinal(total.rank)}
                  </span>
                  <span className="text-muted">Since {FIRST_SEASON}</span>
                  <span className="text-right tabular-nums text-text-primary">{formatChange(growth.value)}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-sm leading-relaxed text-muted">
        Athlete pay and cost lines are from NCAA reports for fiscal 2025. Earlier jumps cover fiscal 2020 to 2024. Vanderbilt is private, so its report is not
        covered. Team budgets are for {LATEST_SEASON}, from federal reports, and leave out costs a school doesn&apos;t
        assign to a team.
      </p>
    </div>
  );
}
