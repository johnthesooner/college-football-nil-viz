import type { Metadata } from "next";
import Link from "next/link";
import { HIGHLIGHT } from "@/components/charts/palette";
import { ShareButton } from "@/components/ui/ShareButton";
import { SourceLink } from "@/components/ui/SourceLink";
import {
  BUDGET_SEASON,
  CHECKED_ON,
  describeCount,
  describeScoreline,
  getCount,
  getRoundsPlayed,
  sharePlayoff,
  TEAMS,
  type PlayoffGame,
} from "@/lib/playoff/playoff";
import { ordinal } from "@/lib/explore/compute";
import { cn, formatLongDate, formatMillions } from "@/lib/utils";

const TITLE = "Does the bigger football budget win?";
const [BIGGER, SMALLER] = HIGHLIGHT;
const H2 = "font-display text-3xl font-bold leading-none text-text-primary sm:text-4xl";

export const metadata: Metadata = {
  title: TITLE,
  description: `${describeCount()} Every matchup, with what each team reported spending in ${BUDGET_SEASON}.`,
  alternates: { canonical: "/playoff" },
};

/** The playoff, matchup by matchup, by reported football budget. Blue is always the bigger one. */
export default function PlayoffPage() {
  const count = getCount();
  const top = TEAMS[0].spending;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="text-balance font-display text-4xl font-bold leading-none text-text-primary sm:text-6xl">{TITLE}</h1>
      <p className="mt-4 max-w-3xl text-base leading-relaxed text-text-secondary sm:text-lg">{describeCount()}</p>
      <p className="mt-2 max-w-3xl text-base leading-relaxed text-text-secondary">
        Budgets are the football spending each school reported to the federal government for {BUDGET_SEASON}, the newest
        year published. They are not NIL money.
      </p>

      <div className="ledger-paper mt-8 overflow-hidden rounded-md">
        <p className="flex h-10 items-center px-5 text-sm font-medium text-ink-soft sm:px-7">Playoff wins so far</p>
        <div className="grid grid-cols-2 divide-x-4 divide-double divide-paper-red">
          {[
            { label: "Bigger budget", won: count.bigger, color: BIGGER },
            { label: "Smaller budget", won: count.smaller, color: SMALLER },
          ].map((side) => (
            <div key={side.label} className="px-5 pb-5 sm:px-7">
              <p className="flex h-10 items-center gap-2 text-sm font-semibold sm:text-base">
                <span aria-hidden className="h-3 w-3 shrink-0 rounded-sm" style={{ background: side.color }} />
                {side.label}
              </p>
              <p className="font-display text-8xl font-bold leading-[7.5rem] tabular-nums sm:text-9xl">{side.won}</p>
            </div>
          ))}
        </div>
      </div>

      {getRoundsPlayed().map((round) => (
        <section key={round.title} className="mt-12" aria-label={round.title}>
          <h2 className={H2}>{round.title}</h2>
          <ul className="mt-6 grid gap-4 md:grid-cols-2">
            {round.games.map((g) => (
              <Matchup key={g.key} game={g} />
            ))}
          </ul>
        </section>
      ))}

      <div className="mt-8">
        <ShareButton share={sharePlayoff()} label="Share the count" />
      </div>

      <section className="mt-12" aria-labelledby="field">
        <h2 id="field" className={H2}>All 12 teams</h2>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-text-secondary">
          Football spending, {BUDGET_SEASON}, and its rank among the {TEAMS[0].programs} top-division programs in the
          federal file. The middle program spent {formatMillions(TEAMS[0].median)}.
        </p>
        <table className="mt-6 w-full text-left text-sm">
          <thead>
            <tr className="border-b-2 border-border text-text-secondary">
              <th scope="col" className="pb-2 pr-4 font-medium">Team</th>
              <th scope="col" className="pb-2 pr-4 text-right font-medium">Spending</th>
              <th scope="col" className="hidden w-1/2 pb-2 pr-4 sm:table-cell"><span className="sr-only">Bar</span></th>
              <th scope="col" className="pb-2 text-right font-medium">Rank</th>
            </tr>
          </thead>
          <tbody>
            {TEAMS.map((t) => (
              <tr key={t.team} className="border-b border-border/60">
                <th scope="row" className="py-2.5 pr-4 font-medium text-text-primary">
                  {t.team} <span className="font-normal text-muted">No. {t.seed} seed</span>
                </th>
                <td className="py-2.5 pr-4 text-right tabular-nums text-text-primary">{formatMillions(t.spending)}</td>
                <td className="hidden py-2.5 pr-4 sm:table-cell">
                  <span aria-hidden className="block h-3 rounded-r bg-text-secondary" style={{ width: `${(t.spending / top) * 100}%` }} />
                </td>
                <td className="py-2.5 text-right tabular-nums text-text-secondary">{ordinal(t.rank)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="mt-12 max-w-3xl" aria-labelledby="cannot">
        <h2 id="cannot" className={H2}>What this can&apos;t tell you</h2>
        <ul className="mt-4 list-disc space-y-3 pl-5 text-base leading-relaxed text-text-secondary">
          <li>
            <strong className="text-text-primary">What today&apos;s rosters cost.</strong> These budgets are from two
            seasons before the games, and mostly from before July 1, 2025, when colleges could start paying athletes
            directly.
          </li>
          <li>
            <strong className="text-text-primary">Whether money buys wins.</strong> A 12-team playoff has 11 games. That is
            far too few, and every team in it was already good.
          </li>
          <li>
            <strong className="text-text-primary">Who really spends more, when it&apos;s close.</strong> Schools decide which
            costs to assign to football. One may count facilities that another leaves out.
          </li>
        </ul>
        <p className="mt-5 text-base leading-relaxed text-text-secondary">
          For a test with more teams behind it, see{" "}
          <Link href="/results" className="font-semibold text-accent underline-offset-4 hover:underline">
            whether growing budgets go with better finishes
          </Link>
          . For NIL money itself, try{" "}
          <Link href="/play" className="font-semibold text-accent underline-offset-4 hover:underline">
            spotting the NIL money
          </Link>
          .
        </p>
        <p className="mt-5 text-sm leading-relaxed text-text-secondary">
          Scores checked {formatLongDate(CHECKED_ON)}. Sources:{" "}
          <SourceLink url="https://ope.ed.gov/athletics/" name="U.S. Department of Education, Equity in Athletics" />{" "}
          <SourceLink url={getRoundsPlayed()[0].games[0].source_url} name={`${getRoundsPlayed()[0].games[0].source_name}, scores and schedule`} />
        </p>
      </section>
    </div>
  );
}

function Matchup({ game: g }: { game: PlayoffGame }) {
  const score = describeScoreline(g);
  const share = g.bigger_spending / (g.bigger_spending + g.smaller_spending);
  const sides = [
    { team: g.bigger_team, spending: g.bigger_spending, color: BIGGER, won: g.bigger_won === true },
    { team: g.smaller_team, spending: g.smaller_spending, color: SMALLER, won: g.bigger_won === false },
  ];
  return (
    <li className="flex flex-col rounded-md border border-border bg-surface p-5">
      <p className="text-sm text-text-secondary">
        {formatLongDate(g.date)}
        {g.bowl && `, ${g.bowl}`}
      </p>
      <div className="mt-3 flex justify-between gap-4">
        {sides.map((s, i) => (
          <div key={s.team} className={cn(i === 1 && "text-right")}>
            <h3 className="font-display text-2xl font-bold leading-none text-text-primary sm:text-3xl">{s.team}</h3>
            <p className="mt-1 text-lg font-semibold tabular-nums text-text-primary">{formatMillions(s.spending)}</p>
          </div>
        ))}
      </div>
      <div aria-hidden className="mt-3 flex h-3 gap-0.5">
        <span className="rounded-l" style={{ width: `${share * 100}%`, background: BIGGER }} />
        <span className="flex-1 rounded-r" style={{ background: SMALLER }} />
      </div>
      <p className="mt-3 text-sm leading-relaxed text-text-secondary">
        {g.bigger_team} reported {g.ratio.toFixed(1)} times as much.
        {score && (
          <>
            {" "}
            <strong className="text-text-primary">{score}.</strong> The {g.bigger_won ? "bigger" : "smaller"} budget won.
          </>
        )}
      </p>
    </li>
  );
}
