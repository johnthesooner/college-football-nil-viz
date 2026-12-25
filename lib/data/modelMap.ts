// The data models behind the site, read from dbt's own output by analytics/scripts/export_site_data.py.
import modelMapJson from "@/data/real/model_map.json";

export type Layer = "source" | "staging" | "intermediate" | "marts" | "page";

export interface ModelNode {
  name: string;
  layer: Layer;
  description: string;
  rows: number | null;
  parents: string[];
  columns: { name: string; type: string; description: string; tests: string[] }[];
  /** Tests that check the table as a whole, in plain English. */
  rules: string[];
  sql: string | null;
}

export interface ReportAgreement {
  school: string;
  sports_compared: number;
  sports_within_1_percent: number;
  median_gap: number;
  lowest_gap: number;
  highest_gap: number;
}

interface ModelMapFile {
  tests: number;
  report_agreement: ReportAgreement[];
  nodes: ModelNode[];
}

const file = modelMapJson as ModelMapFile;

export const MODEL_NODES = file.nodes;
export const TEST_COUNT = file.tests;
export const REPORT_AGREEMENT = file.report_agreement;

export const LAYERS: { key: Layer; label: string; note: string }[] = [
  { key: "source", label: "Source files", note: "Published or hand-entered" },
  { key: "staging", label: "Staging", note: "Cleaned, one job each" },
  { key: "intermediate", label: "Intermediate", note: "Shared steps" },
  { key: "marts", label: "Final tables", note: "Ready to read" },
  { key: "page", label: "Pages", note: "What you see" },
];

/** Every table a node is built from, or that is built from it, however far away. */
export function getRelated(name: string): Set<string> {
  const related = new Set([name]);
  const walk = (from: string, next: (n: string) => string[]) => {
    for (const n of next(from)) {
      if (!related.has(n)) related.add(n);
      walk(n, next);
    }
  };
  walk(name, (n) => MODEL_NODES.find((m) => m.name === n)?.parents ?? []);
  walk(name, (n) => MODEL_NODES.filter((m) => m.parents.includes(n)).map((m) => m.name));
  return related;
}

export interface PlacedNode extends ModelNode {
  column: number;
  row: number;
}

/** Columns by layer. Within a column, tables sit near what they are built from, so fewer lines cross. */
export function placeNodes(): PlacedNode[] {
  const children = (name: string) => MODEL_NODES.filter((n) => n.parents.includes(name));
  const placed = new Map<string, PlacedNode>();
  LAYERS.forEach(({ key }, column) => {
    const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / (values.length || 1);
    const order = MODEL_NODES.filter((n) => n.layer === key).map((node, i) => ({
      node,
      // Source files have no parents, so they follow the name order of what they feed.
      at: node.parents.length
        ? mean(node.parents.map((p) => placed.get(p)?.row ?? 0))
        : mean(children(node.name).map((c) => MODEL_NODES.indexOf(c))) + i / 100,
    }));
    order.sort((a, b) => a.at - b.at || a.node.name.localeCompare(b.node.name));
    order.forEach(({ node }, row) => placed.set(node.name, { ...node, column, row }));
  });
  return [...placed.values()];
}
