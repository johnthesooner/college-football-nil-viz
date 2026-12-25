"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ChevronRight, Download, Info } from "lucide-react";
import { RankingBars } from "@/components/explore/RankingBars";
import { SchoolPicker } from "@/components/explore/SchoolPicker";
import { SeasonTable } from "@/components/explore/SeasonTable";
import { TrendChart } from "@/components/explore/TrendChart";
import { FilterBar, FilterGroup } from "@/components/filters/FilterBar";
import { Select } from "@/components/filters/Select";
import { Card } from "@/components/ui/Card";
import { CopyButton } from "@/components/ui/CopyButton";
import { SqlCode } from "@/components/ui/SqlCode";
import { StatCard } from "@/components/ui/StatCard";
import { describeView, getTiles, getViewData, getViewNotes, rankSchools, toCsv } from "@/lib/explore/compute";
import { ALL_TEAMS, EXPLORE, FIRST_SEASON, SEASONS } from "@/lib/explore/data";
import { PRESETS, presetHref } from "@/lib/explore/presets";
import { toSql } from "@/lib/explore/sql";
import {
  DEFAULT_VIEW,
  getMeasure,
  getSportLabel,
  MAX_SCHOOLS,
  MEASURES,
  normalizeView,
  parseView,
  serializeView,
  toggleSchool,
  type MeasureKey,
  type View,
} from "@/lib/explore/view";
import { cn, lowerFirst } from "@/lib/utils";

const SPORT_OPTIONS = [
  { value: ALL_TEAMS, label: "All teams together" },
  ...EXPLORE.sports.map((s) => ({
    value: s.key,
    label: s.label,
    group: s.sex === "men" ? "Men's teams" : "Women's teams",
  })),
];

/** The page address holds the whole view, so any view can be shared or bookmarked. */
export function Explorer() {
  const query = useSearchParams().toString();
  const view = useMemo(() => parseView(new URLSearchParams(query)), [query]);
  const data = useMemo(() => getViewData(view), [view]);
  const ranked = rankSchools(data, view.season);
  const measure = getMeasure(view.measure);
  const sport = getSportLabel(view.sport);
  const dollars = !measure.dollars
    ? undefined
    : view.real
      ? "In 2024-25 dollars"
      : "Not adjusted for inflation";

  function update(change: Partial<View>) {
    const next = serializeView(normalizeView({ ...view, ...change }));
    window.history.replaceState(null, "", next ? `?${next}` : window.location.pathname);
  }
  const toggle = (school: string) => update({ schools: toggleSchool(view.schools, school) });

  function downloadCsv() {
    const url = URL.createObjectURL(new Blob([toCsv(view, data)], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `sec-${view.sport}-${view.measure}${view.real ? "-2025-dollars" : ""}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Example questions" className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted">Try a question:</span>
        {PRESETS.map((p) => {
          const href = presetHref(p);
          const active = serializeView(p.view) === serializeView(view);
          return (
            <Link
              key={p.question}
              href={href}
              prefetch={false}
              aria-current={active ? "true" : undefined}
              onNavigate={(e) => {
                // The data is already here, so skip the trip to the server.
                e.preventDefault();
                window.history.pushState(null, "", href);
              }}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                active
                  ? "border-accent/50 bg-accent/15 text-accent"
                  : "border-border text-text-secondary hover:border-muted hover:text-text-primary",
              )}
            >
              {p.question}
            </Link>
          );
        })}
      </nav>

      <FilterBar onReset={() => update(DEFAULT_VIEW)} active={serializeView(view) !== ""}>
        <FilterGroup label="Team">
          <Select
            ariaLabel="Team"
            value={view.sport}
            onChange={(value) => update({ sport: value })}
            options={SPORT_OPTIONS}
          />
        </FilterGroup>
        <FilterGroup label="Measure">
          <Select
            ariaLabel="Measure"
            value={view.measure}
            onChange={(value) => update({ measure: value as MeasureKey })}
            options={MEASURES.filter((m) => view.sport !== ALL_TEAMS || m.key !== "share").map((m) => ({
              value: m.key,
              label: m.label,
            }))}
          />
        </FilterGroup>
        <FilterGroup label="Season to rank">
          <Select
            ariaLabel="Season to rank"
            value={view.season}
            onChange={(value) => update({ season: value })}
            options={[...SEASONS]
              .reverse()
              .filter((s) => view.measure !== "growth" || s !== FIRST_SEASON)
              .map((s) => ({ value: s, label: s }))}
          />
        </FilterGroup>
        <FilterGroup label="Dollars">
          <label
            className={cn(
              "inline-flex items-center gap-2 py-1.5 text-sm",
              measure.dollars ? "cursor-pointer text-text-primary" : "cursor-not-allowed text-muted",
            )}
          >
            <input
              type="checkbox"
              className="h-4 w-4 accent-accent"
              checked={view.real && measure.dollars}
              disabled={!measure.dollars}
              onChange={(e) => update({ real: e.target.checked })}
            />
            Adjust for inflation
          </label>
        </FilterGroup>
        <div className="sm:col-span-2 lg:col-span-4">
          <FilterGroup label={`Highlight up to ${MAX_SCHOOLS} schools`}>
            <SchoolPicker
              picked={view.schools}
              available={new Set(data.series.map((s) => s.school))}
              onToggle={toggle}
            />
          </FilterGroup>
        </div>
      </FilterBar>

      <div aria-live="polite">
        <p className="max-w-4xl text-lg leading-relaxed text-text-primary">{describeView(view, data)}</p>
        {getViewNotes(view).map((note) => (
          <p key={note} className="mt-2 flex max-w-4xl gap-2 text-sm leading-relaxed text-text-secondary">
            <Info className="mt-1 h-3.5 w-3.5 shrink-0 text-info" aria-hidden />
            {note}
          </p>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {getTiles(view, data).map((t) => (
          <StatCard key={t.label} label={t.label} value={t.value} caption={t.caption} />
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card
          title={`${sport}: ${lowerFirst(measure.label)}`}
          subtitle={[dollars, "Click a season to rank it"].filter(Boolean).join(". ")}
          className="min-w-0 lg:col-span-3"
        >
          <TrendChart view={view} data={data} onSeason={(season) => update({ season })} />
        </Card>
        <Card
          title={`Ranked for ${view.season}`}
          subtitle="Click a school to highlight it"
          className="min-w-0 lg:col-span-2"
        >
          <RankingBars
            view={view}
            ranked={ranked}
            median={data.median[SEASONS.indexOf(view.season)]}
            onToggle={toggle}
          />
        </Card>
      </div>

      <Card
        title="Every season"
        subtitle="Click a heading to sort"
        action={
          <div className="flex flex-wrap justify-end gap-2">
            <CopyButton label="Copy link to this view" getText={() => window.location.href} />
            <button
              type="button"
              onClick={downloadCsv}
              className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:bg-surface-2 hover:text-text-primary"
            >
              <Download className="h-3.5 w-3.5" aria-hidden />
              Download CSV
            </button>
          </div>
        }
      >
        <SeasonTable view={view} data={data} />
      </Card>

      <details className="group rounded-xl border border-border bg-surface">
        <summary className="flex cursor-pointer list-none items-center gap-2 p-5 text-sm font-semibold text-text-primary [&::-webkit-details-marker]:hidden">
          <ChevronRight className="h-4 w-4 text-accent transition-transform group-open:rotate-90" aria-hidden />
          See the SQL behind this view
        </summary>
        <div className="px-5 pb-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-2xl text-sm text-muted">
              It runs on the project&apos;s DuckDB tables. An automated check runs every query this page
              can show and compares the result with the numbers above.
            </p>
            <CopyButton label="Copy SQL" getText={() => toSql(view)} />
          </div>
          <SqlCode label="SQL for this view">{toSql(view)}</SqlCode>
        </div>
      </details>
    </div>
  );
}
