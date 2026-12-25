import { describe, expect, it } from "vitest";
import { getRelated, LAYERS, MODEL_NODES, placeNodes, REPORT_AGREEMENT, TEST_COUNT } from "./modelMap";

const node = (name: string) => MODEL_NODES.find((n) => n.name === name)!;

describe("the model map", () => {
  it("links only to tables that exist, and only from left to right", () => {
    const column = new Map(placeNodes().map((n) => [n.name, n]));
    for (const n of MODEL_NODES) {
      for (const parent of n.parents) {
        expect(node(parent), `${n.name} <- ${parent}`).toBeDefined();
        expect(column.get(parent)!.column).toBeLessThanOrEqual(column.get(n.name)!.column);
      }
    }
  });

  it("shows SQL and a description for every model, and explains every page", () => {
    for (const n of MODEL_NODES) {
      expect(n.description, n.name).not.toBe("");
      expect(n.sql !== null, n.name).toBe(!["source", "page"].includes(n.layer));
      if (n.layer === "page") expect(n.parents.length, n.name).toBeGreaterThan(0);
    }
  });

  it("leaves no table unused by a page", () => {
    for (const n of MODEL_NODES) {
      const pages = MODEL_NODES.filter((p) => p.layer === "page" && getRelated(n.name).has(p.name));
      expect(pages.length, n.name).toBeGreaterThan(0);
    }
  });

  it("gives every table its own place", () => {
    const placed = placeNodes();
    expect(placed).toHaveLength(MODEL_NODES.length);
    expect(new Set(placed.map((n) => `${n.column}:${n.row}`)).size).toBe(MODEL_NODES.length);
    expect(new Set(MODEL_NODES.map((n) => n.layer)).size).toBe(LAYERS.length);
  });

  it("traces a table both ways without picking up its neighbors", () => {
    const related = getRelated("fct_team_seasons");
    expect(related.has("raw_federal_team_finances")).toBe(true);
    expect(related.has("Explore")).toBe(true);
    expect(related.has("raw_ncaa_cost_groups")).toBe(false);
    expect(related.has("Budget vs. results")).toBe(false);
  });

  it("matches the numbers written in the README and on the page", () => {
    expect(MODEL_NODES.filter((n) => n.sql !== null)).toHaveLength(30);
    expect(TEST_COUNT).toBe(129);
    expect(node("stg_federal__school_totals").rows).toBe(112);
    const disagree = REPORT_AGREEMENT.filter((r) => r.sports_within_1_percent < r.sports_compared / 2);
    expect(disagree.map((r) => r.school)).toEqual(["Kentucky", "Oklahoma", "Tennessee", "Texas"]);
    expect(REPORT_AGREEMENT).toHaveLength(13);
  });
});
