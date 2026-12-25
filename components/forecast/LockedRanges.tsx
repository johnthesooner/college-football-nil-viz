import { DEPARTMENT, LAST, TREND_SEASONS } from "@/lib/trends/data";
import { getGroupLine } from "@/lib/trends/compute";
import { LOCKED, SERIES } from "@/lib/forecast/data";
import { formatMillions } from "@/lib/utils";

/** One row per series: last year's figure and the range for the next, as a change from last year. */
export function LockedRanges() {
  const rows = SERIES.flatMap((s) => {
    const f = LOCKED.find((l) => l.key === s.key && l.money === s.money);
    const last = getGroupLine("SEC", s.key, s.money, true)?.[LAST];
    return f && last ? [{ ...s, ...f, last }] : [];
  });
  const MIN = -0.15;
  const MAX = 0.25;
  const at = (share: number) => `${((share - MIN) / (MAX - MIN)) * 100}%`;
  const percent = (share: number) => `${share > 0 ? "+" : ""}${Math.round(share * 100)}%`;

  return (
    <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label="Forecast for 2025-26">
      <table className="w-full text-sm">
        <caption className="sr-only">Forecast for 2025-26 next to the 2024-25 figure, average SEC school, in 2024-25 dollars</caption>
        <thead className="text-xs text-muted">
          <tr>
            <th scope="col" className="py-1.5 pr-3 text-left font-medium">Per school</th>
            <th scope="col" className="hidden py-1.5 pr-4 text-right font-medium sm:table-cell">{TREND_SEASONS[LAST]}</th>
            <th scope="col" className="hidden w-2/5 py-1.5 font-medium md:table-cell">Change from {TREND_SEASONS[LAST]}</th>
            <th scope="col" className="py-1.5 pl-3 text-right font-medium">2025-26 range</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={`${r.key}${r.money}`} className="border-t border-border/60">
              <th scope="row" className={`py-2 pr-3 text-left ${r.key === DEPARTMENT ? "font-semibold text-text-primary" : "font-normal text-text-secondary"}`}>
                {r.label}
              </th>
              <td className="hidden py-2 pr-4 text-right tabular-nums text-text-secondary sm:table-cell">{formatMillions(r.last)}</td>
              <td aria-hidden className="relative hidden h-9 md:table-cell">
                <span className="absolute inset-y-0 w-px bg-muted" style={{ left: at(0) }} />
                <span
                  className="absolute top-1/2 h-2 -translate-y-1/2 rounded bg-accent/50"
                  style={{ left: at(r.low / r.last - 1), width: `${((r.high - r.low) / r.last / (MAX - MIN)) * 100}%` }}
                />
                <span
                  className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent ring-2 ring-surface"
                  style={{ left: at(r.middle / r.last - 1) }}
                />
              </td>
              <td className="whitespace-nowrap py-2 pl-3 text-right tabular-nums">
                <span className="font-semibold text-text-primary">
                  {formatMillions(r.low)} to {formatMillions(r.high)}
                </span>
              </td>
            </tr>
          ))}
          <tr aria-hidden className="hidden text-xs text-muted md:table-row">
            <td />
            <td />
            <td className="relative h-7">
              {[-0.1, 0, 0.1, 0.2].map((t) => (
                <span key={t} className="absolute -translate-x-1/2" style={{ left: at(t) }}>
                  {t === 0 ? "No change" : percent(t)}
                </span>
              ))}
            </td>
            <td />
          </tr>
        </tbody>
      </table>
    </div>
  );
}
