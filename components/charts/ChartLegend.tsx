export interface LegendItem {
  color: string;
  label: string;
  /** Draw a line key instead of a square, dashed when the series is. */
  line?: "solid" | "dashed";
}

export function ChartLegend({ items }: { items: LegendItem[] }) {
  return (
    <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-secondary">
      {items.map((i) => (
        <li key={i.label} className="inline-flex items-center gap-1.5">
          {i.line ? (
            <span
              aria-hidden
              className="inline-block w-4 border-t-2"
              style={{ borderColor: i.color, borderStyle: i.line }}
            />
          ) : (
            <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: i.color }} />
          )}
          {i.label}
        </li>
      ))}
    </ul>
  );
}
