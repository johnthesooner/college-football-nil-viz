import type { SportCorrelation } from "@/lib/data/budgetTest";
import { cn } from "@/lib/utils";

const MIN = -0.3;
const MAX = 0.9;
const at = (v: number) => ((v - MIN) / (MAX - MIN)) * 100;

/** The correlation inside each sport, as a bar from zero. */
export function SportBars({ rows }: { rows: SportCorrelation[] }) {
  return (
    <table className="w-full text-sm">
      <caption className="sr-only">Correlation between budget growth and change in finish, by sport</caption>
      <thead className="sr-only">
        <tr>
          <th scope="col">Sport</th>
          <th scope="col">Teams</th>
          <th scope="col">Chart</th>
          <th scope="col">Correlation</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.sport}>
            <th scope="row" className="w-32 py-1 pr-3 text-left text-xs font-normal leading-tight text-text-secondary sm:w-60 sm:text-sm">
              {r.label}
            </th>
            <td className="hidden w-20 py-1 pr-3 text-right text-xs tabular-nums text-muted sm:table-cell">{r.teams} teams</td>
            <td aria-hidden className="relative h-6">
              <span
                className={cn("absolute inset-y-1.5", r.correlation < 0 ? "rounded-l bg-info" : "rounded-r bg-muted")}
                style={{ left: `${at(Math.min(0, r.correlation))}%`, width: `${at(Math.abs(r.correlation) + MIN)}%` }}
              />
              <span className="absolute inset-y-0 w-px bg-text-secondary" style={{ left: `${at(0)}%` }} />
            </td>
            <td className="w-14 py-1 pl-3 text-right tabular-nums text-text-primary">{r.correlation.toFixed(2)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
