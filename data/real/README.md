# Real data

Everything here is real. Everything in `data/seed/` is sample data. Keep the two apart.

| File | Used by | Made by |
|---|---|---|
| `sec_finances.json` | Finding and Oklahoma | A script in the study, from its workbook |
| `explore.json` | Explore | `analytics/scripts/export_site_data.py` |
| `cost_lines.json` | Finding | The same script |
| `budget_test.json` | Budget vs. results | The same script |
| `model_map.json` | How it was built | The same script, from dbt's own output |

Do not edit any of them by hand.

**License:** this folder and `analytics/seeds/` are not covered by the repository's MIT license. The Knight-Newhouse and College Sports Finance figures are free for noncommercial use with credit. Get their permission before any commercial use.

- Knight-Newhouse College Athletics Database, https://knightnewhousedata.org/ ([terms](https://knightnewhousedata.org/privacy-policy-and-terms-of-use))
- Laubenstein, Greg. College Sports Finance: NCAA Athletics Financial Data (FBS). Varsity Ledger, LLC, 2026. https://college-sports-finance.com (CC BY-NC 4.0)
- U.S. Department of Education, Equity in Athletics, https://ope.ed.gov/athletics/
- NACDA, Directors' Cup standings, https://nacda.com/ (only averages calculated for this project, not the standings)
- U.S. Bureau of Labor Statistics, consumer prices, https://www.bls.gov/cpi/

## What is in `sec_finances.json`

| Section | Rows | What it holds |
|---|---|---|
| `_meta` | 1 | Date checked, license and credits |
| `caveats` | 6 | The limits shown on the page. Validation fails without them |
| `schools` | 15 | Each public SEC school's athlete-pay line for fiscal 2025, any general cost line that jumped, what documents say, and sources |
| `jump_test` | 1 | A test set before the ten new schools were compared, and its result |
| `ou_sports` | 14 | Spending and NCAA results for every Oklahoma team. Spending is federal; `ncaa_report_growth` is the growth in Oklahoma's NCAA report |
| `ou_sources` | 6 | Sources for the Oklahoma tables |
| `unpaid_index` | 7 | Spending on Oklahoma's 15 teams that get no shared revenue, against the SEC median and prices, with and without track |
| `growth_two_ways` | 6 | The same growth in the federal and NCAA reports, which disagree for Oklahoma |
| `checks` | 1 | What a second check on December 24, 2026 confirmed, in total and for each school |

`nil_link` says how sure we are that a rise is athlete pay. It is `null` when no line jumped.
