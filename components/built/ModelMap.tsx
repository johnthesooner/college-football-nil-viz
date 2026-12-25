"use client";

import { useState } from "react";
import { CHART } from "@/components/charts/palette";
import { CopyButton } from "@/components/ui/CopyButton";
import { SqlCode } from "@/components/ui/SqlCode";
import { getRelated, LAYERS, placeNodes, type PlacedNode } from "@/lib/data/modelMap";
import { cn, formatNumber } from "@/lib/utils";

const NODES = placeNodes();
const BOX = { width: 208, height: 34, columnGap: 36, rowGap: 10, top: 48 };
const x = (n: PlacedNode) => n.column * (BOX.width + BOX.columnGap);
const y = (n: PlacedNode) => BOX.top + n.row * (BOX.height + BOX.rowGap);
const WIDTH = LAYERS.length * (BOX.width + BOX.columnGap) - BOX.columnGap;
const HEIGHT = Math.max(...NODES.map(y)) + BOX.height + 4;

/** The dbt project as a map. Pick a table to trace it both ways and read its SQL. */
export function ModelMap() {
  const [picked, setPicked] = useState("fct_team_seasons");
  const node = NODES.find((n) => n.name === picked) ?? NODES[0];
  const related = getRelated(node.name);
  const byName = new Map(NODES.map((n) => [n.name, n]));

  return (
    <div>
      <div className="overflow-x-auto pb-2" tabIndex={0} role="region" aria-label="Map of the data models">
        <div className="relative mx-auto" style={{ width: WIDTH, height: HEIGHT }}>
          <svg width={WIDTH} height={HEIGHT} className="absolute inset-0" aria-hidden>
            {NODES.flatMap((n) =>
              n.parents.map((name) => {
                const parent = byName.get(name);
                if (!parent) return null;
                const on = related.has(n.name) && related.has(name);
                const [x1, y1] = [x(parent) + BOX.width, y(parent) + BOX.height / 2];
                // Two tables in one column are joined around the outside, on the right.
                const sameColumn = parent.column === n.column;
                const [x2, y2] = [sameColumn ? x1 : x(n), y(n) + BOX.height / 2];
                const bend = sameColumn ? 24 : Math.min(60, (x2 - x1) / 2);
                return (
                  <path
                    key={`${name}-${n.name}`}
                    d={`M${x1},${y1} C${x1 + bend},${y1} ${sameColumn ? x2 + bend : x2 - bend},${y2} ${x2},${y2}`}
                    fill="none"
                    stroke={on ? CHART.accent : CHART.border}
                    strokeWidth={on ? 1.75 : 1}
                    opacity={on ? 0.9 : 0.5}
                  />
                );
              }),
            )}
          </svg>
          {LAYERS.map((l, i) => (
            <p
              key={l.key}
              className="absolute top-0 text-xs"
              style={{ left: i * (BOX.width + BOX.columnGap), width: BOX.width }}
            >
              <span className="block font-semibold text-text-primary">{l.label}</span>
              <span className="text-muted">{l.note}</span>
            </p>
          ))}
          {NODES.map((n) => {
            const active = n.name === node.name;
            return (
              <button
                key={n.name}
                type="button"
                aria-pressed={active}
                onClick={() => setPicked(n.name)}
                title={n.name}
                className={cn(
                  "absolute truncate rounded-md border px-2 text-left text-xs transition-colors",
                  n.layer !== "page" && "font-mono text-[11px]",
                  active
                    ? "border-accent bg-surface-2 text-accent"
                    : related.has(n.name)
                      ? "border-accent/50 bg-surface-2 text-text-primary"
                      : "border-border bg-surface text-muted hover:text-text-primary",
                )}
                style={{ left: x(n), top: y(n), width: BOX.width, height: BOX.height }}
              >
                {n.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-6 border-t border-border pt-5" aria-live="polite">
        <h3 className={cn("text-base font-semibold text-text-primary", node.layer !== "page" && "font-mono")}>
          {node.name}
        </h3>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-text-secondary">{node.description}</p>
        {node.rows !== null && (
          <p className="mt-1 text-xs text-muted">
            {formatNumber(node.rows)} rows, {node.columns.length} columns
          </p>
        )}
        {node.rules.length > 0 && (
          <div className="mt-4">
            <h4 className="text-sm font-semibold text-text-primary">Rules it must pass</h4>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-relaxed text-text-secondary">
              {node.rules.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </div>
        )}
        {(node.sql || node.columns.length > 0) && (
          <div className="mt-4 grid gap-6 lg:grid-cols-2">
            {node.sql && (
              <div className="min-w-0">
                <div className="mb-2 flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-text-primary">SQL</h4>
                  <CopyButton key={node.name} label="Copy SQL" getText={() => node.sql ?? ""} />
                </div>
                <SqlCode label={`SQL for ${node.name}`}>{node.sql}</SqlCode>
              </div>
            )}
            <div className="min-w-0">
              <h4 className="mb-2 flex h-8 items-center text-sm font-semibold text-text-primary">Columns</h4>
              <div
                className="max-h-[28rem] overflow-auto rounded-lg border border-border"
                tabIndex={0}
                role="region"
                aria-label={`Columns of ${node.name}`}
              >
                <table className="w-full min-w-[30rem] text-left text-xs">
                  <thead className="sticky top-0 bg-surface-2 text-muted">
                    <tr>
                      <th scope="col" className="px-3 py-2 font-medium">Column</th>
                      <th scope="col" className="px-3 py-2 font-medium">Type</th>
                      <th scope="col" className="px-3 py-2 font-medium">Meaning and tests</th>
                    </tr>
                  </thead>
                  <tbody>
                    {node.columns.map((c) => (
                      <tr key={c.name} className="border-t border-border/60 align-top">
                        <th scope="row" className="px-3 py-1.5 font-mono font-normal text-text-primary">{c.name}</th>
                        <td className="px-3 py-1.5 font-mono text-muted">{c.type}</td>
                        <td className="px-3 py-1.5 text-text-secondary">
                          {c.description}
                          {c.tests.length > 0 && <span className="block text-success">{c.tests.join(". ")}</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
