# Case study: NIL in the Books

The full findings, the decisions behind them, and how the numbers are checked. The [README](../README.md) has the short version.

## The question

Schools file a yearly report with the NCAA that has a line for athlete pay. For fiscal 2025 it was nearly empty, because most schools closed their books the day before direct pay began. Was NIL money already in the reports under another name?

## What I found

- **At least three schools had NIL money on their books.** The three amounts measure different things, so they can't be added.

  | School | Fiscal 2025 | What it is |
  |---|---|---|
  | Missouri | $31.7 million | Invoices from its collective, paid by the athletic department |
  | Oklahoma | $32.0 million | Payments to athletes through its collective, listed as a university expense. Preliminary and unaudited |
  | Mississippi State | +$24.9 million | The rise in one cost line, which the school says went to fund NIL |

- **You can't reliably spot it from the outside.** General costs jumped at 7 of 15 public schools in 2025. They also jumped at 6 in 2024, 3 in 2023 and 9 in 2022.
- **Our test of the pattern failed, narrowly.** The rule asked for jumps to be at least twice as common in 2025 as in the two years before. They were 1.6 times as common. Two of the three side checks named in the rules would have passed, so the count of jumps can't settle the question.
- **Teams whose budgets grew faster also improved more.** Across 224 teams in 16 sports, the correlation was 0.35 (95% range 0.18 to 0.53). Two sports point the other way. Budgets and finishes cover the same years, so this doesn't show that money buys wins.
- **SEC team budgets nearly tripled in 21 years, after inflation.** The average school's team spending went from $43.3 million in 2003-04 to $122.7 million in 2024-25. Revenue grew more slowly. By 2024-25, 39% of teams reported revenue equal to spending to the dollar, up from 4% in 2010-11, so revenue by sport can't be read as earnings.
- **Cost jumps are an old habit, and 2025 still stands out.** In federal reports, 11 of 16 schools had a jump in costs not assigned to any team in 2025. That ties 2022 for the most in 21 years. A typical earlier year had about four.
- **The past supports a forecast one year ahead, not ten.** The rules needed 70% of past results to land inside the range. One year ahead, 71% did. Three years ahead, 74 of 106 did, one short of the mark. So the forecast covers 2025-26 only, and the ten-year view is a what-if panel, labeled as arithmetic.

## Decisions that mattered

- **Lead with documents, not the pattern.** An early version led with the empty athlete-pay line and the 2025 jumps. The first was close to true by definition, and the second left out how common jumps are. A review of the project caught both.
- **Let readers test the finding themselves.** The front page asks which of three unnamed schools has documented NIL money before it says that charts can't tell you. The other schools are marked "not explained", "payer unknown" or "outside the books", never as free of NIL money.
- **Rules before results.** The [budget test's rules](../analytics/protocol/budget-vs-results.md) were committed before any spending was compared with results. The [cost-line test's rules](../analytics/protocol/cost-line-jumps.md) were kept in a private file until after the result, so their order can't be checked here. Oklahoma was left out of the budget test because its numbers had already been seen.
- **Keep the pass mark after a near miss.** The forecast's [rules](../analytics/protocol/forecast.md) and code were committed before it was run on real figures. Missing by one result was tempting to argue with, and three of five side checks would have passed. The mark stayed.
- **The same 16 schools in every year.** Oklahoma, Texas, Texas A&M and Missouri joined the SEC later. Counting them throughout keeps new members from looking like growth.
- **Schools, not teams, are the unit for uncertainty.** Teams at one school share donors and a budget office. Treating them as 224 separate cases would make the ranges look tighter than they are.
- **Compare within a sport.** Football and golf budgets can't share a scale, so each team is ranked against its own sport.
- **Keep the gaps visible.** Between 29% and 50% of each school's 2024-25 spending is not assigned to any team. Explore shows that share instead of dropping it.
- **Two official sources disagree.** At 4 of 13 schools, federal and NCAA figures for the same sport differ in most sports. The Oklahoma findings were run on both, and only the ones that held in both are stated with confidence.

## How the numbers are checked

| Check | Result |
|---|---|
| dbt tests, including totals that must match each school's federal report in all 112 school-years | 152 pass |
| Every figure Explore can show, SQL against the page | 57,582 compared, 0 differ |
| The same figures, recalculated in plain Python from the source files | 57,582 compared, 0 differ |
| Every figure calculated for the 16 school pages, redone the same way | 6,713 compared, 0 differ |
| Every figure on the 120 rivals pages, redone the same way | 4,846 compared, 0 differ |
| Every figure on the playoff page, redone the same way | 123 compared, 0 differ |
| The budget test, redone the same way | 56 compared, 0 differ |
| The forecast and its past-data test, recalculated in SQL by a script that shares no code | 1,104 past forecasts and 8 locked figures match |
| Ten school-years before 2017-18, picked at random and traced to the original federal files, outside this repository | 114 figures, all found |
| School reports read a second time, outside this repository | 1,075 of 1,076 matched, and the other is fixed |

`npm run analytics:check` runs all but the first and the last two of these. GitHub is set to run all but the last two on each change to `main`. Many figures are views of the same source values, so these checks show careful copying and arithmetic, not that schools reported correctly. No outside reviewer has checked the work.

The first federal files, from 2000-01, are rough. Two filings cover only part of a school's spending and are left out by a rule that applies to every school.

Two things can't be rebuilt from this repository: the Oklahoma page and the counts under "What a second check confirmed". They come from study files kept elsewhere. Some source files here were also calculated or combined there: `team_results_by_period`, `report_agreement_by_school`, and the three `raw_federal_history` files, which gather 25 yearly federal downloads.

## Limits

- One conference, apart from the playoff page, and no full year of direct pay yet. Nothing here shows that NIL caused a cost rise or a result.
- Spending is what schools reported. Amounts from documents were entered by hand, each with its source.
- The playoff page describes at most 11 games, using budgets from two seasons earlier. It can't show that money wins.
- Viewer figures come from press reports and have gaps. Nielsen changed who it counts in 2020 and 2025, so years on either side don't compare cleanly.
- Twenty-five years hold only two separate ten-year stretches. No method can be well tested at that distance.
- Fiscal 2026, the first full year of direct pay, is not published yet.
