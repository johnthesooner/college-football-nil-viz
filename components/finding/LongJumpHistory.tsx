import { SourceLink } from "@/components/ui/SourceLink";
import { UNASSIGNED_HISTORY } from "@/lib/data/costLines";
import { cn } from "@/lib/utils";

/** How many schools had a jump each year, from the federal reports. */
export function LongJumpHistory() {
  const latest = UNASSIGNED_HISTORY[UNASSIGNED_HISTORY.length - 1];
  const most = Math.max(...UNASSIGNED_HISTORY.map((y) => y.schools_with_jump));
  const earlier = UNASSIGNED_HISTORY.slice(0, -1);
  const usual = earlier.reduce((sum, y) => sum + y.schools_with_jump, 0) / earlier.length;

  return (
    <>
      <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label="Schools with a jump in unassigned costs, by year">
        <table className="w-full min-w-[40rem] table-fixed text-sm">
          <caption className="mb-3 text-left text-xs text-muted">
            Schools where spending not assigned to any team rose by 5% or more of the year before&apos;s total. 16 schools,
            and 15 in 2005.
          </caption>
          <thead>
            <tr>
              {UNASSIGNED_HISTORY.map((y) => (
                <th key={y.fiscal_year} scope="col" className="pb-2 text-center text-xs font-medium tabular-nums text-muted">
                  <span className="sr-only">{y.fiscal_year}</span>
                  <span aria-hidden>&rsquo;{String(y.fiscal_year).slice(2)}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              {UNASSIGNED_HISTORY.map((y) => (
                <td key={y.fiscal_year} className="h-32 px-0.5 align-bottom">
                  <span className="flex flex-col items-center gap-1">
                    <span className="text-xs tabular-nums text-text-primary">{y.schools_with_jump}</span>
                    <span
                      aria-hidden
                      className={cn("w-full rounded-t", y === latest ? "bg-accent" : "bg-muted/50")}
                      style={{ height: (y.schools_with_jump / most) * 96 + 1 }}
                    />
                  </span>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <ul className="mt-5 grid gap-x-8 gap-y-3 text-sm leading-relaxed text-text-secondary md:grid-cols-2">
        <li>
          <strong className="text-text-primary">2025 was unusual.</strong> {latest.schools_with_jump} of {latest.schools} schools
          had a jump, against about {Math.round(usual)} in a typical earlier year. Only 2022 matched it, when spending came back after COVID.
        </li>
        <li>
          <strong className="text-text-primary">Jumps are also an old habit.</strong> Nine schools had one in 2008, and seven did
          in 2005 and in 2015, long before NIL. A jump alone still doesn&apos;t point to athlete pay.
        </li>
      </ul>
      <p className="mt-4 text-xs leading-relaxed text-muted">
        We looked at this after our own test had failed. It is background, not a second try at the test. The measure is broader:
        it includes every cost a school doesn&apos;t assign to a team, such as buildings, debt and staff. Source:{" "}
        <SourceLink url="https://ope.ed.gov/athletics/" name="U.S. Department of Education, Equity in Athletics" />
      </p>
    </>
  );
}
