# Real data

The data behind the site.

| File | Used by | Made by |
|---|---|---|
| `school_records.json` | Finding and Schools | `analytics/scripts/export_site_data.py` |
| `explore.json` | Explore and Schools | The same script |
| `cost_lines.json` | Finding and Schools | The same script |
| `budget_test.json` | Budget vs. results | The same script |
| `trends.json` | Trends and Forecast | The same script |
| `viewers.json` | Trends | The same script |
| `forecast.json` | Forecast | The same script, from the locked forecast |
| `playoff.json` | Playoff budgets | The same script |
| `model_map.json` | How it was built | The same script, from dbt's own output |
| `sec_finances.json` | Oklahoma, the limits and the second check | A script in the study, from its workbook. The study is not in this repository |

Do not edit any of them by hand.

**License:** this folder and `analytics/seeds/` are not covered by the repository's MIT license. The Knight-Newhouse and College Sports Finance figures are free for noncommercial use with credit. Get their permission before any commercial use.

- Knight-Newhouse College Athletics Database, https://knightnewhousedata.org/ ([terms](https://knightnewhousedata.org/privacy-policy-and-terms-of-use))
- Laubenstein, Greg. College Sports Finance: NCAA Athletics Financial Data (FBS). Varsity Ledger, LLC, 2026. https://college-sports-finance.com (CC BY-NC 4.0)
- U.S. Department of Education, Equity in Athletics, https://ope.ed.gov/athletics/
- NACDA, Directors' Cup standings, https://nacda.com/ (only averages calculated for this project, not the standings)
- U.S. Bureau of Labor Statistics, consumer prices, https://www.bls.gov/cpi/
- Playoff scores: ESPN
- Title-game viewers: the network or publication named beside each figure in `viewers.json`

## What is in `sec_finances.json`

| Section | Rows | What it holds |
|---|---|---|
| `_meta` | 1 | Date checked, license and credits |
| `caveats` | 5 | The limits shown on the page. Validation fails without them |
| `ou_sports` | 14 | Spending and NCAA results for every Oklahoma team. Spending is federal; `ncaa_report_growth` is the growth in Oklahoma's NCAA report |
| `ou_sources` | 6 | Sources for the Oklahoma tables |
| `unpaid_index` | 7 | Spending on Oklahoma's 15 teams that get no shared revenue, against the SEC median and prices, with and without track |
| `growth_two_ways` | 6 | The same growth in the federal and NCAA reports, which disagree for Oklahoma |
| `checks` | 1 | What a second check on December 24, 2026 confirmed, in total and for each school |

In `school_records.json`, `nil_link` says how sure we are that a rise is NIL money. It is `null` when no line jumped in 2025. `nil_money` amounts of different kinds must never be added.
