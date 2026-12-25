"use client";

import { useState } from "react";
import Link from "next/link";
import { SchoolRecord } from "@/components/finding/SchoolRecord";
import { getSchoolCostLines, JUMP_HISTORY, JUMP_RULE, JUMP_YEARS } from "@/lib/data/costLines";
import { getSchoolFinances } from "@/lib/data/finances";
import { schoolSlug } from "@/lib/explore/view";
import { cn, formatPercent } from "@/lib/utils";

/** Every jump at every school, by year. Picking a school shows its cost lines and what the records say. */
export function SchoolDrilldown() {
  const schools = getSchoolFinances();
  const [picked, setPicked] = useState(schools[0].school);
  const school = schools.find((s) => s.school === picked) ?? schools[0];

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="min-w-0">
        <table className="w-full table-fixed border-separate border-spacing-x-0.5 border-spacing-y-0.5 text-xs">
          <caption className="mb-3 text-left text-xs leading-relaxed text-muted">
            A filled square is a jump: a broad cost group rose by at least {formatPercent(JUMP_RULE.cutoff)} of
            everything the school spent the year before.
          </caption>
          <thead>
            <tr>
              <th scope="col" className="w-28 pb-1 text-left font-medium text-muted sm:w-36">
                School
              </th>
              {JUMP_YEARS.map((y) => (
                <th key={y} scope="col" className="pb-1 text-center font-medium text-muted">
                  {y}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {schools.map((s) => {
              const active = s.school === school.school;
              const rises = getSchoolCostLines(s.school)?.rise_share.slice(1) ?? [];
              return (
                <tr
                  key={s.school}
                  onClick={() => setPicked(s.school)}
                  className={cn("cursor-pointer", active ? "bg-surface-2" : "hover:bg-surface-2")}
                >
                  <th scope="row" className="p-0 text-left font-normal">
                    <button
                      type="button"
                      aria-pressed={active}
                      className={cn(
                        "block min-h-6 w-full truncate rounded px-1.5 text-left",
                        active ? "font-semibold text-accent" : "text-text-secondary",
                      )}
                    >
                      {s.school}
                    </button>
                  </th>
                  {rises.map((rise, i) => {
                    const jumped = (rise ?? 0) >= JUMP_RULE.cutoff;
                    return (
                      <td
                        key={JUMP_YEARS[i]}
                        className={cn(
                          "h-6 rounded-sm text-center tabular-nums",
                          jumped ? "bg-accent font-semibold text-background" : "bg-surface-2/60",
                        )}
                      >
                        {jumped ? formatPercent(rise ?? 0) : <span className="sr-only">No jump</span>}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="text-sm font-semibold text-text-primary">
              <th scope="row" className="px-1.5 pt-2 text-left">
                Schools
              </th>
              {JUMP_HISTORY.map((y) => (
                <td key={y.fiscal_year} className="pt-2 text-center tabular-nums">
                  {y.schools_with_jump}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="min-w-0" aria-live="polite">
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
