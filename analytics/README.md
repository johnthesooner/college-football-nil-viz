# The dbt project

Everything the charts on Finding, Schools, Rivals, Playoff budgets, Explore, Trends, Forecast and Budget vs. results show is built here, on DuckDB. The site's [How it was built](../app/built/page.tsx) page is a clickable version of this project.

## Build it

Run these from the top of the repository, inside the Python environment described in the [main README](../README.md#run-it).

```bash
npm run analytics:build
npm run analytics:export
npm run analytics:check
```

The warehouse is one local file, `analytics/warehouse.duckdb`. It is not committed.

## Layers

| Folder | What it does |
|---|---|
| `seeds/` | Source files as published, plus files entered by hand from documents, each row with its source, and a list that maps sport names |
| `models/staging/` | One model per source. Cleans names, types and labels, and changes no numbers |
| `models/intermediate/` | The list of sports, and the teams and ranks the budget test uses |
| `models/marts/` | Final tables, which the export reads |
| `tests/` | Rules for whole tables, such as team spending plus unassigned costs equals the school's total |
| `protocol/` | The rules and results of both tests, and the rules for the forecast. The budget test's and the forecast's rules were committed before their results. The cost-line test's were not |
| `scripts/` | The export, the forecast, and seven checks. Five recalculate figures from the source files without using the SQL, and `check_forecast.py` recalculates the forecast in SQL |

## Things to know about the data

- **`documented_nil_money` has no total on purpose.** One row is invoices, one a preliminary total and one a rise in a cost line.
- **Two sets of federal tables.** `raw_federal_team_finances` holds the seven years Explore uses. `raw_federal_history_teams` holds 25 years for Trends. A test fails if they differ in the years they share.
- **The forecast loops back.** `forecast.py` reads the exported `trends.json` and writes three seed files, which dbt then loads. It refuses to overwrite a locked forecast.
- **Track, cross country and swimming change labels** across years. `sport_names` maps the variants to one team.
- **One athlete can be counted up to three times** in track and cross country, so Explore flags spending per athlete there.
- **Federal and NCAA figures by sport disagree** at Kentucky, Oklahoma, Tennessee and Texas. See `report_agreement_by_school`.
- **Directors' Cup standings are not included.** NACDA publishes them for personal use, so `team_results_by_period` holds only averages calculated for this project.

The SQL has been run only on DuckDB. It has not been tested on Snowflake or BigQuery.

## Updating

**After each playoff round:** fill in the scores in `seeds/playoff_games.csv`, add the next games, and change `checked_on`. Then build, export, and run the checks. A test fails if a team plays on after losing.

Fiscal 2026 filings are due January 15, 2027. Replace the source files, build, export, and run the checks. The budget test and the locked forecast stay as they were run. Compare the 2025-26 federal figures with `forecast_locked.csv`. A new test or forecast needs new rules, written first.
