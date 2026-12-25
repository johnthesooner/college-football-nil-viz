import type { SportGrowth } from "@/lib/trends/compute";
import { formatMillions, formatPercent } from "@/lib/utils";

/** How much each sport's average spending grew, and how far its revenue can be trusted. */
export function GrowthTable({ rows }: { rows: SportGrowth[] }) {
  const most = Math.max(...rows.map((r) => r.multiple));
  return (
    <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label="Growth by sport">
      <table className="w-full text-sm">
        <thead className="text-xs text-muted">
          <tr>
            <th scope="col" className="py-1.5 pr-3 text-left font-medium">Sport</th>
            <th scope="col" className="py-1.5 pr-3 text-right font-medium">2003-04</th>
            <th scope="col" className="py-1.5 pr-3 text-right font-medium">2024-25</th>
            <th scope="col" className="py-1.5 pr-3 text-left font-medium sm:w-2/5">Times as much</th>
            <th scope="col" className="py-1.5 text-right font-medium">Teams with matching revenue</th>
          </tr>
        </thead>
        <tbody className="tabular-nums text-text-secondary">
          {rows.map((r) => (
            <tr key={r.key} className="border-t border-border/60">
              <th scope="row" className="py-1.5 pr-3 text-left font-normal">{r.label}</th>
              <td className="py-1.5 pr-3 text-right">{formatMillions(r.from)}</td>
              <td className="py-1.5 pr-3 text-right">{formatMillions(r.to)}</td>
              <td className="py-1.5 pr-3">
                <span className="flex items-center gap-2">
                  <span className="w-7 text-right font-semibold text-text-primary">{r.multiple.toFixed(1)}</span>
                  <span aria-hidden className="hidden h-2.5 rounded-r bg-accent sm:block" style={{ width: `${(r.multiple / most) * 80}%` }} />
                </span>
              </td>
              <td className="py-1.5 text-right">{formatPercent(r.matching)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
