// Axis and label helpers for the charts.

export interface Axis {
  min: number;
  max: number;
  ticks: number[];
}

/** Round axis ends and steps that cover the values, with about `count` steps. */
export function niceAxis(values: number[], { zero = true, count = 5 } = {}): Axis {
  const lowest = Math.min(...values, ...(zero ? [0] : []));
  const highest = Math.max(...values, ...(zero ? [0] : []));
  const span = highest - lowest || Math.abs(highest) || 1;
  const rough = span / count;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= rough) ?? 10 * power;
  const first = Math.floor(lowest / step + 1e-9);
  const last = Math.ceil(highest / step - 1e-9);
  const ticks = [];
  for (let i = first; i <= last; i++) ticks.push(Number((i * step).toPrecision(12)));
  return { min: ticks[0], max: ticks[ticks.length - 1], ticks };
}

/**
 * Spread labels that would overlap. Takes the wanted positions in pixels and returns
 * new ones, in the same order, at least `gap` apart and inside [low, high].
 */
export function spreadLabels(positions: number[], gap: number, low: number, high: number): number[] {
  const order = positions.map((p, i) => ({ p: Math.min(Math.max(p, low), high), i })).sort((a, b) => a.p - b.p);
  for (let k = 1; k < order.length; k++) order[k].p = Math.max(order[k].p, order[k - 1].p + gap);
  const over = order.length > 0 ? order[order.length - 1].p - high : 0;
  if (over > 0) {
    order[order.length - 1].p -= over;
    for (let k = order.length - 2; k >= 0; k--) order[k].p = Math.min(order[k].p, order[k + 1].p - gap);
  }
  const out = new Array<number>(positions.length);
  for (const { p, i } of order) out[i] = p;
  return out;
}
