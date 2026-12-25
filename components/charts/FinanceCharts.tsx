"use client";

import {
  Bar,
  BarChart as ReBarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Line,
  LineChart as ReLineChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ConfidenceLevel, CostJump, SpendingIndexPoint } from "@/lib/types";
import { CHART } from "@/components/charts/palette";
import { AutoSizer } from "@/components/charts/AutoSizer";
import { formatCompactCurrency } from "@/lib/utils";

/** Bar color by how sure we are that the rise is athlete pay. */
const LINK_COLOR: Record<ConfidenceLevel, string> = {
  confirmed: CHART.success,
  reported: CHART.info,
  estimated: CHART.warning,
  unknown: CHART.neutral,
};

/** What each tier means here. The badge rates the link to NIL, not the amount. */
const LINK_LABEL: Record<ConfidenceLevel, string> = {
  confirmed: "Documents tie it to NIL",
  reported: "School ties it to NIL",
  estimated: "Our inference",
  unknown: "Not explained",
};

interface LegendItem {
  color: string;
  label: string;
  /** Draw a line key instead of a square, dashed when the series is. */
  line?: "solid" | "dashed";
}

function ChartLegend({ items }: { items: LegendItem[] }) {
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

function JumpTooltip({ active, payload }: { active?: boolean; payload?: { payload: CostJump }[] }) {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-lg border border-border bg-surface-2 px-3 py-2 shadow-lg">
      <p className="text-sm font-semibold text-text-primary">{d.school}</p>
      <p className="text-sm text-text-secondary">
        <span className="font-bold text-text-primary">+{formatCompactCurrency(d.rise)}</span> in one year
      </p>
      <p className="text-xs text-text-secondary">{d.line}</p>
      <p className="mt-1 text-xs text-text-secondary">{LINK_LABEL[d.nil_link]}</p>
    </div>
  );
}

/** One bar per school whose general cost line jumped, largest first. */
export function CostJumpChart({ data, height = 300 }: { data: CostJump[]; height?: number }) {
  const levels = (Object.keys(LINK_COLOR) as ConfidenceLevel[]).filter((l) =>
    data.some((d) => d.nil_link === l),
  );
  return (
    <div>
      <ChartLegend items={levels.map((l) => ({ color: LINK_COLOR[l], label: LINK_LABEL[l] }))} />
      <AutoSizer height={height}>
        {({ width, height: h }) => (
          <ReBarChart
            width={width}
            height={h}
            data={data}
            layout="vertical"
            margin={{ top: 0, right: 64, bottom: 0, left: 0 }}
          >
            <XAxis type="number" hide domain={[0, "dataMax"]} />
            <YAxis
              type="category"
              dataKey="school"
              tick={{ fill: CHART.textSecondary, fontSize: 12 }}
              tickLine={false}
              axisLine={{ stroke: CHART.border }}
              width={112}
            />
            <Tooltip content={<JumpTooltip />} cursor={{ fill: CHART.surface2, opacity: 0.4 }} />
            <Bar dataKey="rise" barSize={20} radius={[0, 4, 4, 0]} isAnimationActive={false}>
              {data.map((d) => (
                <Cell key={d.school} fill={LINK_COLOR[d.nil_link]} />
              ))}
              <LabelList
                dataKey="rise"
                position="right"
                fill={CHART.textPrimary}
                fontSize={12}
                formatter={(v) => `+$${(Number(v) / 1e6).toFixed(1)}M`}
              />
            </Bar>
          </ReBarChart>
        )}
      </AutoSizer>
    </div>
  );
}

const INDEX_SERIES = [
  { key: "ou", label: "Oklahoma", color: CHART.accent, line: "solid" },
  { key: "sec_median", label: "Median of 14 other SEC schools", color: CHART.info, line: "solid" },
  { key: "prices", label: "Consumer prices", color: CHART.neutral, line: "dashed" },
] as const;

function IndexTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: SpendingIndexPoint }[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-lg border border-border bg-surface-2 px-3 py-2 shadow-lg">
      <p className="text-sm font-semibold text-text-primary">{p.year}</p>
      {INDEX_SERIES.map((s) => (
        <p key={s.key} className="flex items-center gap-1.5 text-sm text-text-secondary">
          <span
            aria-hidden
            className="inline-block w-3 border-t-2"
            style={{ borderColor: s.color, borderStyle: s.line }}
          />
          <span className="font-bold text-text-primary">{Math.round(p[s.key])}</span> {s.label}
        </p>
      ))}
    </div>
  );
}

/** Spending on teams that get no shared revenue, indexed so 2018-19 = 100. */
export function SpendingIndexChart({ data, height = 300 }: { data: SpendingIndexPoint[]; height?: number }) {
  return (
    <div>
      <ChartLegend items={INDEX_SERIES.map((s) => ({ color: s.color, label: s.label, line: s.line }))} />
      <AutoSizer height={height}>
        {({ width, height: h }) => (
          <ReLineChart width={width} height={h} data={data} margin={{ top: 8, right: 20, bottom: 0, left: 0 }}>
            <CartesianGrid stroke={CHART.grid} vertical={false} />
            <XAxis
              dataKey="year"
              stroke={CHART.muted}
              tick={{ fill: CHART.textSecondary, fontSize: 12 }}
              tickLine={false}
              axisLine={{ stroke: CHART.border }}
              minTickGap={8}
            />
            <YAxis
              domain={[80, 160]}
              ticks={[80, 100, 120, 140, 160]}
              stroke={CHART.muted}
              tick={{ fill: CHART.textSecondary, fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              width={36}
            />
            <Tooltip content={<IndexTooltip />} cursor={{ stroke: CHART.border }} />
            {INDEX_SERIES.map((s) => (
              <Line
                key={s.key}
                type="linear"
                dataKey={s.key}
                name={s.label}
                stroke={s.color}
                strokeWidth={2}
                strokeDasharray={s.line === "dashed" ? "5 4" : undefined}
                dot={false}
                activeDot={{ r: 4, fill: s.color, stroke: CHART.surface, strokeWidth: 2 }}
                isAnimationActive={false}
              />
            ))}
          </ReLineChart>
        )}
      </AutoSizer>
    </div>
  );
}
