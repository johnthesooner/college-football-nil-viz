"use client";

import { useState } from "react";
import Link from "next/link";
import { ChartLegend } from "@/components/charts/ChartLegend";
import { LINK, SchoolRecord } from "@/components/finding/SchoolRecord";
import { getSchoolCostLines } from "@/lib/data/costLines";
import { getRise, getSchoolFinances } from "@/lib/data/finances";
import { formatDollars } from "@/lib/explore/compute";
import { schoolSlug } from "@/lib/explore/view";
import type { ConfidenceLevel } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Pick a school on the left, see its cost lines and what the records say on the right. */
export function SchoolDrilldown() {
  const schools = getSchoolFinances();
  const [picked, setPicked] = useState(schools[0].school);
  const school = schools.find((s) => s.school === picked) ?? schools[0];
  const largest = Math.max(...schools.map((s) => getRise(s) ?? 0));
  const levels = (Object.keys(LINK) as ConfidenceLevel[]).filter((l) => schools.some((s) => s.nil_link === l));

  return (
    <div className="grid gap-8 lg:grid-cols-5">
      <div className="min-w-0 lg:col-span-2">
        <h3 className="mb-2 text-sm font-semibold text-text-primary">Rise in one general cost line, fiscal 2025</h3>
        <ChartLegend items={levels.map((l) => LINK[l])} />
        <ul>
          {schools.map((s) => {
            const rise = getRise(s);
            const active = s.school === school.school;
            return (
              <li key={s.school}>
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => setPicked(s.school)}
                  className={cn(
                    "grid w-full grid-cols-[7.5rem_1fr_4rem] items-center gap-2 rounded px-2 text-left text-xs transition-colors",
                    active ? "bg-surface-2 text-text-primary" : "text-text-secondary hover:bg-surface-2",
                  )}
                >
                  <span className={cn("truncate", active && "font-semibold")}>{s.school}</span>
                  <span className="relative block h-6" aria-hidden>
                    {rise !== null && s.nil_link && (
                      <span
                        className="absolute inset-y-1 left-0 rounded-r"
                        style={{ width: `${(rise / largest) * 100}%`, background: LINK[s.nil_link].color }}
                      />
                    )}
                  </span>
                  <span className={cn("text-right tabular-nums", rise === null && "text-muted")}>
                    {rise === null ? "no jump" : `+${formatDollars(rise)}`}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="min-w-0 lg:col-span-3" aria-live="polite">
        <h3 className="mb-2 text-lg font-semibold text-text-primary">{school.school}</h3>
        <SchoolRecord school={school} lines={getSchoolCostLines(school.school)} />
        <p className="mt-3 text-sm">
          <Link
            href={`/schools/${schoolSlug(school.school)}`}
            className="font-medium text-accent underline-offset-2 hover:underline"
          >
            See {school.school}&apos;s own page, with every team
          </Link>
        </p>
      </div>
    </div>
  );
}
