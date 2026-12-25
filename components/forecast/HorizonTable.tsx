import { Check, X } from "lucide-react";
import { getHorizonResults, INSIDE_NEEDED, MAIN_CHECKS, METHOD_LABELS, toMiss, type Method } from "@/lib/forecast/data";
import { formatPercent } from "@/lib/utils";

const METHODS: Method[] = ["no_growth", "average_growth", "slowing_growth"];

/** How the range held at each distance, and how far each method missed on average. */
export function HorizonTable() {
  const results = getHorizonResults();
  const firstFailed = results.findIndex((r) => !r.passed);
  return (
    <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label="Past-data test results">
      <table className="w-full min-w-lg text-right text-sm tabular-nums text-text-secondary">
        <thead className="text-xs text-muted">
          <tr>
            <th scope="col" className="py-1.5 pr-3 text-left font-medium">Forecast made</th>
            {results.map((r) => (
              <th key={r.horizon} scope="col" className="py-1.5 pl-3 font-medium">
                {r.horizon} {r.horizon === 1 ? "year" : "years"} ahead
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr className="border-t border-border/60">
            <th scope="row" className="py-2 pr-3 text-left font-normal">Landed inside the range</th>
            {results.map((r) => (
              <td key={r.horizon} className="py-2 pl-3">
                {r.inside} of {r.tests}
              </td>
            ))}
          </tr>
          <tr className="border-t border-border/60">
            <th scope="row" className="py-2 pr-3 text-left font-semibold text-text-primary">
              Share, {formatPercent(INSIDE_NEEDED)} needed
            </th>
            {results.map((r) => (
              <td key={r.horizon} className="py-2 pl-3 font-semibold text-text-primary">
                {((r.inside / r.tests) * 100).toFixed(1)}%
              </td>
            ))}
          </tr>
          <tr className="border-t border-border/60">
            <th scope="row" className="py-2 pr-3 text-left font-normal">Forecast allowed</th>
            {results.map((r, i) => (
              <td key={r.horizon} className="py-2 pl-3">
                <span className={`inline-flex items-center gap-1 ${i < firstFailed ? "text-success" : "text-muted"}`}>
                  {i < firstFailed ? <Check className="h-3.5 w-3.5" aria-hidden /> : <X className="h-3.5 w-3.5" aria-hidden />}
                  {i < firstFailed ? "Yes" : i === firstFailed ? "No" : "No, stopped earlier"}
                </span>
              </td>
            ))}
          </tr>
          <tr>
            <th scope="colgroup" colSpan={5} className="pb-1 pt-5 text-left text-xs font-medium text-muted">
              Average miss by method
            </th>
          </tr>
          {METHODS.map((m) => {
            const rows = MAIN_CHECKS.filter((c) => c.method === m);
            return (
              <tr key={m} className="border-t border-border/60">
                <th scope="row" className={`py-2 pr-3 text-left ${rows[0].chosen ? "font-semibold text-text-primary" : "font-normal"}`}>
                  {METHOD_LABELS[m]}
                  {rows[0].chosen && ", chosen"}
                </th>
                {rows.map((c) => (
                  <td key={c.horizon} className={`py-2 pl-3 ${c.chosen ? "font-semibold text-text-primary" : ""}`}>
                    {formatPercent(toMiss(c.average_error))}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
