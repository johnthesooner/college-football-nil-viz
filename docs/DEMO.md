# The early demo (sample data)

The pages under `/demo` were the first version of this project. They show 20 years of college football transfers and NIL deals **on made-up data**: fictional players, example sources and placeholder amounts. Nothing there is a finding. The demo is out of the menu, tells search engines not to index it, and says "sample data" at the top of every page.

<p align="center">
  <img src="screenshots/demo.gif" alt="Walkthrough of the demo: overview, timeline, flow map, NIL money view and player explorer" width="100%">
</p>

| Route | What it shows |
|---|---|
| `/demo` | Overview and trend chart |
| `/demo/timeline` | Transfers per year, with filters |
| `/demo/flow` | Sankey map of player movement between conferences or schools |
| `/demo/nil` | Deals table and charts, with a confidence badge on every dollar figure |
| `/demo/players` | Search, filters and expandable rows |
| `/demo/methodology` | What each confidence label means, and the data dictionary |

Apparent patterns, such as the top destination conference, come from the `CONFERENCE_PULL` setting in `scripts/generate-seed.ts`. They are not measured results. The 268 player rows are a sample, and each school keeps one conference for all years.

## The data-confidence model

This is the heart of the project.

| Tier | Badge | Meaning | Rule enforced in code |
|---|---|---|---|
| `confirmed` | 🟢 | Primary source, documented figure | **Must** have a valid `source_url` + `source_name` and a non-null amount |
| `reported` | 🔵 | Cited by reporting, not independently confirmed | **Must** cite a `source_url` or `source_name` |
| `estimated` | 🟠 | Modeled/inferred | May be unsourced, but **never** `amount_type: "exact"` |
| `unknown` | ⚪ | Known to exist, no credible amount | `reported_amount: null`, shown as "Not disclosed" |

`npm run validate` (also a `predev`/`prebuild` hook **and** a Vitest test)
enforces these plus counts, enums, referential integrity, valid http(s) URLs, the
`unknown ⇔ null amount` rule, ≤ 5 `confirmed` deals, and that the sample's
per-season distribution tracks the volume table (Pearson ≥ 0.7). A sample row that
credits a real outlet fails, and so does an example source in a file marked real. It
also rejects the real finance file if a school lacks a source, a cost jump lacks a rating for
its link to NIL, the credits or caveats are missing, or the check counts do not add
up. Run `npm run check:data` to see which files are sample and which are real. A test
also fails if the front page reads sample data, or if sample data is charted outside
`/demo`.

On the front page the badge rates how sure we are that a cost rise is NIL money, not
the dollar amount.

## Loading real data

Swapping the four JSON files in `data/seed/` is the only change needed. See [REAL_DATA_IMPORT.md](REAL_DATA_IMPORT.md) for the steps and [DATA_SOURCES.md](../DATA_SOURCES.md) for sources, terms and what can't be verified. An earlier self-critique is in [CRITICAL_REVIEW.md](../CRITICAL_REVIEW.md).
