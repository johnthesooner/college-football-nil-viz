import { SourceLink } from "@/components/ui/SourceLink";
import { EVENTS, TITLE_GAMES } from "@/lib/trends/data";
import { getTitleGames } from "@/lib/trends/compute";

const millions = (v: number) => `${(v / 1e6).toFixed(1)}M`;

/** Every audience figure with where it came from, newest first. */
export function ViewerTable() {
  const found = TITLE_GAMES.filter((g) => g.viewers !== null).length;
  return (
    <details className="mt-6 border-t border-border pt-4 text-sm">
      <summary className="cursor-pointer font-medium text-text-primary">See all {found} figures with sources</summary>
      <div className="mt-3 space-y-6">
        {EVENTS.map((e) => (
          <div key={e.sport} className="relative overflow-x-auto" tabIndex={0} role="region" aria-label={`${e.label} audiences`}>
            <table className="w-full min-w-xl">
              <caption className="mb-1 text-left font-semibold text-text-primary">{e.label}</caption>
              <thead className="text-left text-xs text-muted">
                <tr>
                  <th scope="col" className="w-14 py-1.5 pr-3 font-medium">Year</th>
                  <th scope="col" className="w-20 py-1.5 pr-3 font-medium">Viewers</th>
                  <th scope="col" className="w-28 py-1.5 pr-3 font-medium">Network</th>
                  <th scope="col" className="w-48 py-1.5 pr-3 font-medium">Source</th>
                  <th scope="col" className="py-1.5 font-medium">Second count or note</th>
                </tr>
              </thead>
              <tbody className="text-text-secondary">
                {getTitleGames(e.sport)
                  .filter((g) => g.viewers !== null)
                  .reverse()
                  .map((g) => (
                    <tr key={g.year} className="border-t border-border/60 align-baseline">
                      <th scope="row" className="py-1 pr-3 text-left font-normal tabular-nums">{g.year}</th>
                      <td className="py-1 pr-3 font-semibold tabular-nums text-text-primary">{millions(g.viewers as number)}</td>
                      <td className="py-1 pr-3">{g.network}</td>
                      <td className="py-1 pr-3">{g.source_url && <SourceLink url={g.source_url} name={g.source_name ?? "Source"} />}</td>
                      <td className="py-1 text-xs">
                        {g.other_count !== null && g.other_source_url && (
                          <>
                            {millions(g.other_count)} from <SourceLink url={g.other_source_url} name={g.other_source_name ?? "Source"} />{" "}
                          </>
                        )}
                        {g.note}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </details>
  );
}
