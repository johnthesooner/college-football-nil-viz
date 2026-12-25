import { Card } from "@/components/ui/Card";
import { getChecks } from "@/lib/data/finances";
import { formatLongDate, joinWords } from "@/lib/utils";

/** What the second pass over every source confirmed, and what it could not. */
export function ChecksCard() {
  const checks = getChecks();
  const yearly = checks.yearly_totals;
  return (
    <Card
      title="What a second check confirmed"
      subtitle={`${formatLongDate(checks.checked_on)}. A match shows that we copied the reports correctly, not that schools reported correctly.`}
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
          {joinWords(checks.single_source.map((s) => `${s.count} at ${s.school}`))}.
        </li>
      </ul>
      <details className="mt-4 text-sm text-text-secondary">
        <summary className="cursor-pointer font-medium text-accent">Show each school</summary>
        <div className="mt-2 overflow-x-auto" tabIndex={0} role="region" aria-label="Checks for each school">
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
  );
}
