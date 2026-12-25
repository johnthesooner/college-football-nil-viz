import { cn } from "@/lib/utils";

export interface RangeRow {
  label: string;
  low: number;
  high: number;
  /** The estimate. Left out for a plain lowest-to-highest range. */
  value?: number;
  main?: boolean;
}

const MIN = -0.04;
const MAX = 0.62;
const at = (v: number) => `${((v - MIN) / (MAX - MIN)) * 100}%`;

/** One line per check: a dot for the correlation and a bar for its range. */
export function RangeChart({ rows, needed }: { rows: RangeRow[]; needed: number }) {
  return (
    <table className="w-full text-sm">
      <caption className="mb-3 text-left text-xs text-muted">
        Correlation and 95% range. The test needed {needed.toFixed(2)} or more, with the whole range above zero.
      </caption>
      <thead className="sr-only">
        <tr>
          <th scope="col">Check</th>
          <th scope="col">Chart</th>
          <th scope="col">Correlation</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.label}>
            <th
              scope="row"
              className={cn(
                "w-28 py-2 pr-3 text-left text-xs leading-tight sm:w-52 sm:text-sm",
                r.main ? "font-semibold text-text-primary" : "font-normal text-text-secondary",
              )}
            >
              {r.label}
            </th>
            <td aria-hidden className="relative h-9">
              <span className="absolute inset-y-0 w-px bg-muted" style={{ left: at(0) }} />
              <span className="absolute inset-y-0 border-l border-dashed border-muted/60" style={{ left: at(needed) }} />
              <span
                className={cn("absolute top-1/2 h-0.5 -translate-y-1/2", r.main ? "bg-accent" : "bg-muted")}
                style={{ left: at(r.low), width: `${((r.high - r.low) / (MAX - MIN)) * 100}%` }}
              />
              {r.value !== undefined && (
                <span
                  className={cn(
                    "absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface",
                    r.main ? "bg-accent" : "bg-muted",
                  )}
                  style={{ left: at(r.value) }}
                />
              )}
            </td>
            <td className="w-24 py-2 pl-3 text-right text-xs tabular-nums sm:w-36 sm:text-sm">
              {r.value !== undefined && <span className="font-semibold text-text-primary">{r.value.toFixed(2)} </span>}
              <span className="whitespace-nowrap text-muted">
                {r.low.toFixed(2)} to {r.high.toFixed(2)}
              </span>
            </td>
          </tr>
        ))}
        <tr aria-hidden className="text-xs text-muted">
          <td />
          <td className="relative h-5">
            {[0, 0.2, 0.4, 0.6].map((t) => (
              <span key={t} className="absolute -translate-x-1/2" style={{ left: at(t) }}>
                {t}
              </span>
            ))}
          </td>
          <td />
        </tr>
      </tbody>
    </table>
  );
}
