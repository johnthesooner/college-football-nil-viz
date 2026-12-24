// Integrity rules for the REAL finance data. Shared by scripts/validate-seed.ts
// (predev/prebuild) and finances.test.ts, like the sample-data rules.
import type { SecFinancesFile, SourceRef } from "@/lib/types";

function isHttpUrl(value: string): boolean {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

/** Every problem in the file, as readable strings. Empty means valid. */
export function collectFinanceErrors(file: SecFinancesFile): string[] {
  const errors: string[] = [];
  const { _meta: meta, schools, jump_test: test, ou_sports: sports, unpaid_index: index } = file;
  const checkSource = (label: string, s: SourceRef) => {
    if (!s.name.trim()) errors.push(`${label}: a source has no name`);
    if (!isHttpUrl(s.url)) errors.push(`${label}: source url is not http(s): "${s.url}"`);
  };

  if (meta.is_sample_data !== false) errors.push("_meta: real data must set is_sample_data to false");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(meta.last_updated)) errors.push("_meta: last_updated must be an ISO date");
  if (!meta.disclaimer.trim()) errors.push("_meta: disclaimer is empty");
  if (!meta.license.trim()) errors.push("_meta: license is empty");
  if (meta.credits.length === 0) errors.push("_meta: credits are required by the data's terms");
  for (const c of meta.credits) checkSource("_meta credits", c);

  if (file.caveats.length === 0) errors.push("caveats: the figures must ship with their limits");
  for (const c of file.caveats) {
    if (!c.text.trim()) errors.push("caveats: empty text");
    for (const ref of c.sources) checkSource("caveats", ref);
  }

  if (schools.length !== 15) errors.push(`schools: need all 15 public SEC schools, found ${schools.length}`);
  if (new Set(schools.map((s) => s.school)).size !== schools.length) errors.push("schools: duplicate school");
  for (const s of schools) {
    if (!Number.isInteger(s.athlete_pay_line) || s.athlete_pay_line < 0) {
      errors.push(`${s.school}: athlete_pay_line must be a whole number of dollars, 0 or more`);
    }
    if (s.sources.length === 0) errors.push(`${s.school}: no source`);
    for (const ref of s.sources) checkSource(s.school, ref);
    if (!s.notes.trim()) errors.push(`${s.school}: empty notes`);
    // A jump needs its line, both amounts and a link rating. Without a jump, none of them.
    const parts = [s.general_line, s.general_line_fy2024, s.general_line_fy2025, s.nil_link];
    const filled = parts.filter((p) => p !== null).length;
    if (filled !== 0 && filled !== parts.length) errors.push(`${s.school}: jump fields are only partly filled`);
    if (s.general_line_fy2024 !== null && s.general_line_fy2025 !== null && s.general_line_fy2025 <= s.general_line_fy2024) {
      errors.push(`${s.school}: a jump must be a rise`);
    }
    if ((s.known_nil_money === null) !== (s.known_nil_money_note === null)) {
      errors.push(`${s.school}: known_nil_money needs a note that says what it counts`);
    }
  }

  if (test.years.length < 3) errors.push("jump_test: need the latest year and the two before it");
  if (test.years.some((y) => y.jumps < 0 || y.jumps > test.schools_tested)) errors.push("jump_test: impossible count");
  if (test.near_miss.rise >= test.cutoff) errors.push("jump_test: a near miss must be under the cutoff");

  if (file.ou_sources.length === 0) errors.push("ou_sources: no source");
  for (const ref of file.ou_sources) checkSource("ou_sources", ref);
  for (const s of sports) {
    if (s.spending_2018_19 <= 0 || s.spending_2024_25 <= 0) errors.push(`${s.sport}: spending must be positive`);
    if ([s.score_before, s.score_2021_25, s.score_2025_26].some((x) => x < 0 || x > 100)) {
      errors.push(`${s.sport}: NCAA score must be 0 to 100`);
    }
    // A median of one or two schools is not a median worth showing.
    if (s.sec_median_growth !== null && s.sec_schools_compared < 3) errors.push(`${s.sport}: too few schools for a median`);
  }

  const first = index[0];
  if (!first || first.ou !== 100 || first.sec_median !== 100 || first.prices !== 100) {
    errors.push("unpaid_index: must start at 100");
  }
  return errors;
}
