import Link from "next/link";
import { HIGHLIGHT } from "@/components/charts/palette";
import { RivalPicker } from "@/components/rivals/RivalPicker";
import { getEarlierJumps } from "@/lib/data/costLines";
import { formatChange, formatDollars, ordinal } from "@/lib/explore/compute";
import { FIRST_SEASON, LATEST_SEASON } from "@/lib/explore/data";
import { describeDuel, describeGap, FAMOUS, getExtremes, pairSlug, type Duel } from "@/lib/rivals/rivals";
import type { SchoolProfile } from "@/lib/schools/school";
import { cn, formatPercent, joinWords, lowerFirst } from "@/lib/utils";

const LINK = "font-medium text-accent underline-offset-2 hover:underline";
const [COLOR_A, COLOR_B] = HIGHLIGHT;

/** Two schools side by side. The first is always blue and the second orange. */
export function DuelView({ duel }: { duel: Duel }) {
  const { a, b, sports, leads, only } = duel;
  const { widest, closest } = getExtremes(duel);
  const facts: { label: string; of: (p: SchoolProfile) => string }[] = [
    { label: `All team budgets, ${LATEST_SEASON}`, of: (p) => `${formatDollars(p.total.value)}, ${ordinal(p.total.rank)} in the SEC` },
    { label: `Growth since ${FIRST_SEASON}`, of: (p) => formatChange(p.growth.value) },
    { label: "Athletic spending not tied to any team", of: (p) => formatPercent(p.unassigned) },
    {
      label: "Athlete-pay line, fiscal 2025",
      of: (p) => (!p.finance ? "Not covered" : p.finance.athlete_pay_line === 0 ? "$0" : formatDollars(p.finance.athlete_pay_line)),
    },
    {
      label: "Years with a jump in general costs, 2020 to 2025",
      of: (p) =>
        !p.finance
          ? "Not covered"
          : [...getEarlierJumps(p.school), ...(p.finance.nil_link ? [2025] : [])].join(", ") || "None",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="text-balance font-display text-4xl font-bold leading-none text-text-primary sm:text-6xl">
        {a.school} against {b.school}
      </h1>
      <p className="mt-4 max-w-3xl text-base leading-relaxed text-text-secondary sm:text-lg">{describeDuel(duel)}</p>
      <div className="mt-6">
        <RivalPicker a={a.school} b={b.school} />
      </div>

      <div className="ledger-paper mt-8 overflow-hidden rounded-md">
        <p className="flex h-10 items-center px-5 text-sm font-medium text-ink-soft sm:px-7">
          Sports where each reports more, {LATEST_SEASON}
        </p>
        <div className="grid grid-cols-2 divide-x-4 divide-double divide-paper-red">
          {[
            { school: a.school, won: leads.a, color: COLOR_A },
            { school: b.school, won: leads.b, color: COLOR_B },
          ].map((side) => (
            <div key={side.school} className="px-5 pb-5 sm:px-7">
              <p className="flex h-10 items-center gap-2 text-sm font-semibold sm:text-base">
                <span aria-hidden className="h-3 w-3 shrink-0 rounded-sm" style={{ background: side.color }} />
                {side.school}
              </p>
              <p className="font-display text-8xl font-bold leading-[7.5rem] tabular-nums sm:text-9xl">{side.won}</p>
            </div>
          ))}
        </div>
      </div>

      <section className="mt-12" aria-labelledby="by-sport">
        <h2 id="by-sport" className="font-display text-3xl font-bold leading-none text-text-primary sm:text-4xl">
          Sport by sport
        </h2>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-text-secondary">
          Each bar splits what the two schools spent together on that sport. Past the middle mark, that school spent more.
        </p>
        <table className="mt-6 block w-full text-sm sm:table sm:table-fixed">
          <caption className="sr-only">
            Reported spending by sport at {a.school} and {b.school}, {LATEST_SEASON}
          </caption>
          <thead className="block sm:table-header-group">
            <tr className="flex justify-between border-b-2 border-border text-left sm:table-row">
              <Heading color={COLOR_A}>{a.school}</Heading>
              <th scope="col" className="sm:w-1/2">
                <span className="sr-only">Sport</span>
              </th>
              <Heading color={COLOR_B} right>{b.school}</Heading>
            </tr>
          </thead>
          <tbody className="block sm:table-row-group">
            {sports.map((s) => (
              <tr key={s.sport} className="flex flex-wrap border-b border-border/60 py-3 sm:table-row sm:py-0">
                <td className={cn("order-2 w-1/2 pt-1 tabular-nums sm:w-auto sm:py-3", s.a > s.b ? "font-bold text-text-primary" : "text-text-secondary")}>
                  {formatDollars(s.a)}
                </td>
                <th scope="row" className="order-1 w-full font-normal sm:w-auto sm:py-3">
                  <SplitBar label={s.label} share={s.a / (s.a + s.b)} />
                </th>
                <td className={cn("order-3 w-1/2 pt-1 text-right tabular-nums sm:w-auto sm:py-3", s.b > s.a ? "font-bold text-text-primary" : "text-text-secondary")}>
                  {formatDollars(s.b)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {(only.a.length > 0 || only.b.length > 0) && (
          <p className="mt-4 text-sm leading-relaxed text-text-secondary">
            {[
              { school: a.school, list: only.a },
              { school: b.school, list: only.b },
            ]
              .filter((o) => o.list.length > 0)
              .map((o) => `Only ${o.school} has ${joinWords(o.list.map(lowerFirst))}.`)
              .join(" ")}
          </p>
        )}
      </section>

      <div className="mt-12 grid gap-8 md:grid-cols-2">
        <Callout title={`Widest gap: ${lowerFirst(widest.label)}`}>{describeGap(widest, duel)}</Callout>
        <Callout title={`Closest: ${lowerFirst(closest.label)}`}>{describeGap(closest, duel)}</Callout>
      </div>

      <section className="mt-12" aria-labelledby="whole">
        <h2 id="whole" className="font-display text-3xl font-bold leading-none text-text-primary sm:text-4xl">
          The whole department
        </h2>
        <table className="mt-6 w-full text-left text-sm">
          <thead>
            <tr className="border-b-2 border-border">
              <th scope="col" className="pb-2 pr-4"><span className="sr-only">Measure</span></th>
              {[a, b].map((p) => (
                <th key={p.slug} scope="col" className="pb-2 pr-4 font-semibold text-text-primary">
                  <Link href={`/schools/${p.slug}`} className={LINK}>{p.school}</Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {facts.map((f) => (
              <tr key={f.label} className="border-b border-border/60 align-top">
                <th scope="row" className="py-3 pr-4 font-normal text-text-secondary">{f.label}</th>
                {[a, b].map((p) => (
                  <td key={p.slug} className="py-3 pr-4 font-medium tabular-nums text-text-primary">{f.of(p)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-muted">
          Schools decide which costs to assign to a team. One may charge travel or facilities to softball where the other
          keeps them in a general account. So a lead here is a lead in reported spending, not proof that a school cares
          more or gets more. Team budgets are from federal reports. The last two rows are from NCAA reports.
        </p>
      </section>

      <nav className="mt-12 border-t-2 border-border pt-8" aria-label="More matchups">
        <h2 className="font-display text-2xl font-bold leading-none text-text-primary">More matchups</h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {FAMOUS.filter(([x, y]) => pairSlug(x, y) !== duel.slug).map(([x, y]) => (
            <li key={`${x}-${y}`}>
              <Link
                href={`/rivals/${pairSlug(x, y)}`}
                className="block rounded border border-border px-3 py-2 text-sm font-medium text-text-primary transition-colors hover:bg-surface-2 hover:text-accent"
              >
                {x} and {y}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

function Heading({ color, right, children }: { color: string; right?: boolean; children: React.ReactNode }) {
  return (
    <th scope="col" className={cn("pb-2 font-semibold text-text-primary", right && "text-right")}>
      <span className="inline-flex items-center gap-1.5">
        <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: color }} />
        {children}
      </span>
    </th>
  );
}

function SplitBar({ label, share }: { label: string; share: number }) {
  return (
    <>
      <span className="mb-1 block text-center text-sm text-text-primary">{label}</span>
      <span aria-hidden className="relative flex h-3 gap-0.5">
        <span className="rounded-l" style={{ width: `${share * 100}%`, background: COLOR_A }} />
        <span className="flex-1 rounded-r" style={{ background: COLOR_B }} />
        <span className="absolute -inset-y-1 left-1/2 w-0.5 -translate-x-1/2 bg-text-primary" />
      </span>
    </>
  );
}

function Callout({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-l-4 border-accent pl-5">
      <h2 className="font-display text-2xl font-bold leading-tight text-text-primary">{title}</h2>
      <p className="mt-1 text-base leading-relaxed text-text-secondary">{children}</p>
    </div>
  );
}
