/**
 * Data validation entrypoint: the sample seed files and the real finance file.
 *
 * Wired into package.json as `predev` and `prebuild`, so an invalid data file
 * blocks both local dev and production builds. Exits non-zero with a descriptive
 * message on failure (the actual rules live in lib/data/validate.ts and
 * lib/data/validateFinances.ts, and are also exercised by Vitest).
 */
import { loadSeed, collectSeedErrors } from "../lib/data/validate";
import { getFinancesFile } from "../lib/data/finances";
import { collectFinanceErrors } from "../lib/data/validateFinances";

function main(): void {
  const bundle = loadSeed();
  const finances = getFinancesFile();
  const errors = [...collectSeedErrors(bundle), ...collectFinanceErrors(finances)];

  if (errors.length > 0) {
    console.error(`\n✖ Data validation FAILED — ${errors.length} problem(s):\n`);
    for (const e of errors) console.error(`  • ${e}`);
    console.error("");
    process.exit(1);
  }

  const counts = {
    schools: bundle.schools.data.length,
    seasons: bundle.seasons.data.length,
    players: bundle.players.data.length,
    nil_deals: bundle.nilDeals.data.length,
    confirmed: bundle.nilDeals.data.filter((d) => d.confidence_level === "confirmed").length,
  };
  console.log("✓ Data validation passed");
  console.log(
    `  schools=${counts.schools}  seasons=${counts.seasons}  players=${counts.players}  ` +
      `nil_deals=${counts.nil_deals} (confirmed=${counts.confirmed})`,
  );
  console.log(
    `  real: sec_schools=${finances.schools.length}  ou_sports=${finances.ou_sports.length}  ` +
      `last_updated=${finances._meta.last_updated}`,
  );
}

main();
