# NIL in the Books

**College athletes can now be paid. Where does that money show up in the schools' own financial reports?**

**[Open the site](https://nil-in-the-books.vercel.app)** · [Case study](docs/CASE_STUDY.md) · [dbt project](analytics/README.md) · [SQL models](analytics/models)

<p align="center">
  <img src="docs/clip.gif" alt="A tour: Oklahoma's $0 athlete-pay line turns over to show a preliminary $32.0 million, a round of the spot-it game, a drawn guess against the real spending line, and Oklahoma against Texas sport by sport" width="100%">
</p>

Colleges could start paying athletes directly on July 1, 2025. Some schools' costs already included money for athletes' name, image and likeness (NIL) deals. I looked for that money in the yearly reports of 16 schools, covering 261 teams over seven years.

## What I found

- **At least three schools had NIL money on their books, while their athlete-pay line said $0.** The amounts measure different things, so they can't be added.

  | School | Fiscal 2025 | What it is |
  |---|---|---|
  | Missouri | $31.7 million | Invoices from its collective, paid by the athletic department |
  | Oklahoma | $32.0 million | Payments to athletes through its collective. Preliminary and unaudited |
  | Mississippi State | +$24.9 million | The rise in one cost line, which the school says went to fund NIL |

- **You can't reliably spot it from the outside.** General costs jumped at 7 of 15 public schools in 2025, but jumps like that also happened in earlier years. My test for a pattern failed, narrowly.
- **Teams whose budgets grew faster also improved more.** The correlation was 0.35 across 224 teams. That doesn't show that money buys wins.
- **SEC team budgets nearly tripled in 21 years, after inflation.** The average school went from $43.3 million to $122.7 million.

The [case study](docs/CASE_STUDY.md) has the ranges, the decisions and every limit.

## Pages to try

| Page | What you can do |
|---|---|
| [Finding](https://nil-in-the-books.vercel.app/) | Turn over the $0 line, and try to spot the NIL money yourself |
| [Explore](https://nil-in-the-books.vercel.app/explore) | Compare team budgets by sport and school, and read the SQL behind each view |
| [Rivals](https://nil-in-the-books.vercel.app/rivals) | Put any two schools side by side |
| [Forecast](https://nil-in-the-books.vercel.app/forecast) | See next year's forecast, and how the method would have done in the past |
| [How it was built](https://nil-in-the-books.vercel.app/built) | Trace any table from its source file to the page |

## How it works

1. Source files go into dbt: schools' NCAA reports, federal data, public documents and consumer prices.
2. dbt and DuckDB clean them, build the final tables and run 152 tests.
3. A script exports the tables, and a Next.js site draws the pages.
4. Separate scripts recalculate the figures without using the SQL. The checks fail if any figure differs.

## Run it

You need Node 22.12 or later. There are no accounts, keys or settings.

```bash
git clone https://github.com/johnthesooner/college-football-nil-viz.git
cd college-football-nil-viz
npm install
npm run dev
```

Then open http://localhost:3000.

To rebuild the numbers, use Python 3.12:

```bash
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r analytics/requirements.txt
npm run analytics:build
npm run analytics:export
npm run analytics:check
```

The [development guide](docs/DEVELOPMENT.md) covers the other commands and the folders.

## Limits

- This covers one conference, before the first full year of direct pay. Nothing here shows that NIL caused a cost rise or a win.
- Spending is what schools reported. No outside reviewer has checked my work.
- Two parts can't be rebuilt from this repository: the Oklahoma page and the counts under "What a second check confirmed".

## Who did what

John Seals set the questions and the standards: rules before results, a source for every figure, and gaps left as gaps. Claude, an AI model, did most of the research, code and drafting to that brief. The site itself runs no AI.

The code is under the [MIT License](LICENSE). The data in `data/real/` and `analytics/seeds/` is for noncommercial use only, with credit to [its sources](data/real/README.md).
