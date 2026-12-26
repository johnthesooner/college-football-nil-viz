import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ConfidenceLevel } from "@/lib/types";
import { CutoffTest } from "@/components/finding/CutoffTest";
import { LongJumpHistory } from "@/components/finding/LongJumpHistory";
import { SchoolDrilldown } from "@/components/finding/SchoolDrilldown";
import { DrawGuess } from "@/components/story/DrawGuess";
import { LedgerHero } from "@/components/story/LedgerHero";
import { SpotIt } from "@/components/story/SpotIt";
import { Card } from "@/components/ui/Card";
import { ConfidenceBadge } from "@/components/ui/ConfidenceBadge";
import { SourceLink } from "@/components/ui/SourceLink";
import { Sources } from "@/components/ui/Sources";
import { getEarlierJumps, getNearMiss, JUMP_HISTORY, JUMP_RULE } from "@/lib/data/costLines";
import { getCaveats, getDocumentedMoney, getFinancesMeta, getFinanceSummary, getRise, getSchoolFinances, MONEY_KIND } from "@/lib/data/finances";
import { SCHOOLS } from "@/lib/explore/data";
import { schoolSlug } from "@/lib/explore/view";
import { describeCount } from "@/lib/playoff/playoff";
import { SITE } from "@/lib/site";
import { getRounds } from "@/lib/story/rounds";
import { formatLongDate, formatMillions, formatPercent, joinWords, lowerFirst } from "@/lib/utils";

export const metadata: Metadata = {
  title: { absolute: `${SITE.name}: ${lowerFirst(SITE.finding)}` },
  description:
    "Missouri, Oklahoma and Mississippi State counted money for athletes' deals among their own costs before July 1, 2025. The athlete-pay line in their NCAA reports shows $0.",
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
  const money = getDocumentedMoney();
  const miss = getNearMiss();
  const [before, last, now] = JUMP_HISTORY.slice(-3).map((y) => y.schools_with_jump);
  const rebound = JUMP_HISTORY.find((y) => y.fiscal_year === 2022)!.schools_with_jump;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="grid items-center gap-8 py-8 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:py-16">
        <div>
          <h1 className="text-balance font-display text-5xl font-bold leading-[0.95] text-text-primary sm:text-7xl">
            {SITE.headline}
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-text-secondary sm:text-lg">
            NIL money is what college athletes earn from their name, image and likeness. At least three schools had it on
            their own books before July 1, 2025, the first day colleges could pay athletes directly.
          </p>
          <div className="mt-7 hidden lg:block">
            <Actions />
          </div>
        </div>
        <LedgerHero money={money} />
        <div className="lg:hidden">
          <Actions />
        </div>
      </div>

      <Link
        href="/playoff"
        className="group mb-12 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-l-4 border-accent bg-surface px-5 py-4 transition-colors hover:bg-surface-2"
      >
        <span className="text-base leading-relaxed text-text-primary">
          {describeCount()}
        </span>
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-accent">
          See every matchup
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </span>
      </Link>

      <Chapter
        id="game"
        title="Can you spot the NIL money?"
        lead="Each round shows how three real schools' costs moved. At one of them, documents or the school itself tie NIL money to its books. Pick from the charts alone."
      >
        <SpotIt rounds={getRounds()} money={money} />
      </Chapter>

      <Chapter
        title="Our own test couldn't settle it"
        lead={`We set a rule in advance: among ten schools we hadn't looked at yet, cost jumps had to be at least twice as common in 2025 as in the two years before. They were ${JUMP_RULE.ratio?.toFixed(1)} times as common, so the test failed.`}
      >
        <p className="mb-6 max-w-3xl text-base leading-relaxed text-text-secondary">
          It was close. {miss.school} missed the {formatPercent(JUMP_RULE.cutoff)} cutoff at{" "}
          {(miss.rise * 100).toFixed(2)}%, and counting it would have passed the test. A result this fragile can&apos;t
          settle the question, so this site leads with documents instead. Move the cutoff to see how easily the answer
          changes.
        </p>
        <CutoffTest />
      </Chapter>

      <Chapter
        id="draw"
        title="How much has team spending grown? Draw it"
        lead="NIL is the newest cost, but budgets were climbing long before it. Drag across the chart to draw what you think the average Southeastern Conference (SEC) school spent on its teams, then see the real line."
      >
        <DrawGuess />
      </Chapter>

      <Chapter title="Now find your school" lead="Each page shows what the school reported, what the records say, and how every team's budget ranks.">
        <ul className="grid grid-cols-2 border-l border-t border-border sm:grid-cols-4">
          {SCHOOLS.map((s) => (
            <li key={s} className="border-b border-r border-border">
              <Link
                href={`/schools/${schoolSlug(s)}`}
                className="flex h-full items-center px-4 py-4 font-display text-xl font-semibold leading-none text-text-primary transition-colors hover:bg-surface-2 hover:text-accent sm:text-2xl"
              >
                {s}
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-5 text-base text-text-secondary">
          Got a rival?{" "}
          <Link href="/rivals" className="font-semibold text-accent underline-offset-4 hover:underline">
            Compare any two schools, sport by sport
          </Link>
          .
        </p>
      </Chapter>

      <Chapter
        id="evidence"
        title="The evidence"
        lead="The three documented cases, every school's record, and what these figures can't tell you."
      >
        <div className="space-y-6">
          <section aria-label="Documented NIL money, fiscal 2025">
            <ul className="grid gap-4 md:grid-cols-3">
              {money.map((m) => (
                <li key={m.school} className="flex flex-col rounded-xl border border-border bg-surface p-5">
                  <span className="text-sm font-semibold text-text-primary">{m.school}</span>
                  <span className="mt-2 font-display text-5xl font-bold leading-none tabular-nums text-accent">
                    {m.kind === "cost_rise" && "+"}
                    {formatMillions(m.amount)}
                  </span>
                  <span className="text-sm font-medium text-text-secondary">{MONEY_KIND[m.kind]}</span>
                  <span className="mb-2 mt-2 text-sm leading-relaxed text-text-secondary">{m.note}</span>
                  <span className="mt-auto">
                    <SourceLink url={m.source.url} name={m.source.name} />
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-text-secondary">
              Each amount measures something different, so they can&apos;t be added together.
            </p>
          </section>

          <Card
            title="Every school's record"
            subtitle={`General costs jumped at ${now} of ${summary.schools} public schools in the Southeastern Conference (SEC) in 2025. They also jumped at ${last} in 2024, ${before} in 2023 and ${rebound} in 2022, when spending came back after COVID. Pick a school to see its record.`}
          >
            <SchoolDrilldown />
            <p className="mt-6 border-t border-border pt-4 text-sm leading-relaxed text-text-secondary">
              Only {joinWords(summary.on_pay_line)} used the athlete-pay line, for {formatMillions(summary.pay_line_total)}{" "}
              in July and August 2025. A $0 at the other {summary.schools - summary.on_pay_line.length} doesn&apos;t mean a
              report is wrong. Most of them closed their books on June 30, the day before direct pay began.
            </p>
            <details className="mt-4 text-sm text-text-secondary">
              <summary className="cursor-pointer font-medium text-accent">Show all 15 schools in a table</summary>
              <p className="my-3 text-xs text-muted">
                The badge rates how sure we are that the 2025 rise is NIL money, not the dollar amount.
              </p>
            <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label="All 15 schools">
              <table className="w-full min-w-[52rem] text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
                    <th scope="col" className="py-2 pr-4 font-medium">School</th>
                    <th scope="col" className="py-2 pr-4 text-right font-medium">Athlete-pay line</th>
                    <th scope="col" className="py-2 pr-4 font-medium">Cost line that jumped in 2025</th>
                    <th scope="col" className="py-2 pr-4 font-medium">Earlier jumps</th>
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
                        <td className="py-3 pr-4 tabular-nums text-text-secondary">
                          {getEarlierJumps(s.school).join(", ") || "None"}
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
            title="Twenty-one years of cost jumps"
            subtitle="A longer look with a different measure, from the schools' federal reports. By fiscal year."
          >
            <LongJumpHistory />
          </Card>

          <section aria-label="Go deeper" className="grid gap-4 sm:grid-cols-2">
            <NextStep href="/explore" title="Explore 261 team budgets">
              Compare any team across seven years.
            </NextStep>
            <NextStep href="/trends" title="25 years of trends">
              Spending, revenue and viewers by sport.
            </NextStep>
            <NextStep href="/forecast" title="What comes next?">
              A forecast with its past misses shown, and a what-if panel.
            </NextStep>
            <NextStep href="/results" title="Do growing budgets go with better finishes?">
              A test across 224 teams.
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
      </Chapter>
    </div>
  );
}

function Actions() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <a
        href="#game"
        className="rounded bg-accent px-5 py-3 text-base font-bold text-background transition-colors hover:bg-accent/85"
      >
        Can you spot it?
      </a>
      <Link
        href="/schools"
        className="rounded border border-border px-5 py-3 text-base font-bold text-text-primary transition-colors hover:bg-surface-2"
      >
        Find your school
      </Link>
      <Link href="/built" className="w-full text-sm font-medium text-text-secondary underline underline-offset-4 hover:text-text-primary">
        Hiring? See how it was built
      </Link>
    </div>
  );
}

/** One step of the story: a large heading on a ruled line, a sentence, then something to do. */
function Chapter({ id, title, lead, children }: { id?: string; title: string; lead: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-16 border-t-2 border-border py-12 sm:py-16">
      <h2 className="text-balance font-display text-4xl font-bold leading-none text-text-primary sm:text-5xl">{title}</h2>
      <p className="mb-8 mt-4 max-w-3xl text-base leading-relaxed text-text-secondary sm:text-lg">{lead}</p>
      {children}
    </section>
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
