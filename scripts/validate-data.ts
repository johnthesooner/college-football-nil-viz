/**
 * Checks the school finance data before every dev start and build, so a broken file stops
 * both. The rules are in lib/data/validateFinances.ts, which the unit tests also run.
 */
import { getFinancesFile } from "../lib/data/finances";
import { collectFinanceErrors } from "../lib/data/validateFinances";

const file = getFinancesFile();
const errors = collectFinanceErrors(file);
if (errors.length > 0) {
  console.error(`Data validation failed with ${errors.length} problem(s):`);
  for (const e of errors) console.error(`  ${e}`);
  process.exit(1);
}
console.log(`Data validation passed: ${file.schools.length} schools, checked ${file._meta.last_updated}`);
