import { CHECKS, METHOD_LABELS, toMiss } from "@/lib/forecast/data";
import { formatPercent } from "@/lib/utils";

const NAMES: Record<string, string> = {
  main: "The main test",
  without_covid_year: "Without 2020-21",
  latest_10_growth_rates: "Only the latest 10 years of growth",
  slowing_at_80_percent: "Growth slows faster, at 80%",
  slowing_at_95_percent: "Growth slows less, at 95%",
  other_fbs_schools: "The other 91 schools",
};

/** The side checks named in the rules, with the chosen method's results. */
export function Checks() {
  return (
    <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label="Side checks">
      <table className="w-full min-w-lg text-right text-sm tabular-nums text-text-secondary">
        <thead className="text-xs text-muted">
          <tr>
            <th scope="col" className="py-1.5 pr-3 text-left font-medium">Check</th>
            <th scope="col" className="py-1.5 pl-3 text-left font-medium">Best method</th>
            <th scope="col" className="py-1.5 pl-3 font-medium">Inside, 1 year</th>
            <th scope="col" className="py-1.5 pl-3 font-medium">Inside, 3 years</th>
            <th scope="col" className="py-1.5 pl-3 font-medium">Average miss, 3 years</th>
          </tr>
        </thead>
        <tbody>
          {Object.entries(NAMES).map(([name, label]) => {
            const rows = CHECKS.filter((c) => c.check_name === name && c.chosen);
            const [one, three] = [1, 3].map((h) => rows.find((c) => c.horizon === h));
            if (!one || !three) return null;
            return (
              <tr key={name} className="border-t border-border/60">
                <th scope="row" className={`py-2 pr-3 text-left ${name === "main" ? "font-semibold text-text-primary" : "font-normal"}`}>{label}</th>
                <td className="py-2 pl-3 text-left">{METHOD_LABELS[one.method]}</td>
                <td className="py-2 pl-3">{(one.share_inside * 100).toFixed(1)}%</td>
                <td className="py-2 pl-3">{(three.share_inside * 100).toFixed(1)}%</td>
                <td className="py-2 pl-3">{formatPercent(toMiss(three.average_error))}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
