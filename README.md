# NIL in the Books

**College athletes can now be paid. Where does that money show up in the schools' own financial reports?**

In fiscal 2025, 1 of the 15 public Southeastern Conference (SEC) schools used the athlete-pay line in its yearly NCAA report. At 7 of the 15, a general cost line such as marketing or overhead jumped instead. Two of those schools have tied the jump to NIL (name, image and likeness) money.

This is an interactive analysis built on dbt, SQL and Next.js. It covers 261 teams at 16 schools over seven years.

<p align="center">
  <img src="docs/screenshots/explore.png" alt="The Explore page: filters for sport, schools and measure above a trend chart and a ranking" width="100%">
</p>

| Page | What you can do there |
|---|---|
| **Finding** `/` | See the answer, open any school's cost lines, and move the cutoff to see whether the result holds |
| **Schools** `/schools` | Open a page for any of the 16 schools: its athlete-pay record, its cost lines, and how every team's budget ranks |
| **Explore** `/explore` | Compare team budgets by sport, school and measure. Read the SQL behind the view, share it as a link, or download the data |
| **Budget vs. results** `/results` | See whether teams whose budgets grew faster also finished higher |
| **How it was built** `/built` | Trace any table from source file to page, and read its SQL and tests |
| **Oklahoma** `/oklahoma` | One school in depth: every team, and spending on the teams that get no shared revenue |

## How the data flows

```mermaid
flowchart LR
  A["Source files<br/>schools' NCAA reports, federal data,<br/>national standings, prices"] --> B["Staging<br/>clean names, types and labels"]
  B --> C["Intermediate<br/>sport list, budget test ranks"]
  B --> D["Final tables<br/>teams, cost lines, tests"]
  C --> D
  D --> E["Export script"]
  E --> F["Site data (JSON)"]
  F --> G["Next.js pages"]
  D -. "CI fails if they differ" .-> F
```

The dbt project is in [`analytics/`](analytics/README.md). It runs on DuckDB, so it needs no server, account or password.

## Case study

### The question

Schools could begin paying athletes directly on July 1, 2025, and many were already spending on NIL. Schools file a yearly report with the NCAA that has a line for athlete pay. If the line is empty, the money may sit somewhere else.

### What I found

- **The athlete-pay line is nearly empty.** Only Texas used it, for $3.2 million. A $0 elsewhere does not mean a school reported wrongly, because most closed their books the day before direct pay began.
- **General cost lines jumped at 7 of 15 schools.** Missouri and Mississippi State tied theirs to NIL. With Oklahoma, that is about $89 million outside the athlete-pay line. This is an estimate, and Oklahoma's link is our inference.
- **The main test failed, and the site says so.** The rule, set in advance, asked for jumps to be at least twice as common in 2025 as in the two years before. They were 1.6 times as common. The slider on the front page shows how much that answer depends on the cutoff.
- **Faster budget growth went with better finishes.** Across 224 teams in 16 sports, the correlation was 0.35 (95% range 0.18 to 0.53). It does not show that money buys wins. Deep postseason runs also cost money.

### Decisions that mattered

- **Rules before results.** The [rules for the budget test](analytics/protocol/budget-vs-results.md) were committed before any spending was compared with results. Oklahoma was left out of the main test because its numbers had already been seen.
- **Schools, not teams, are the unit for uncertainty.** Teams at one school share donors and a budget office. Treating them as 224 separate cases would make the ranges look tighter than they are.
- **Compare within a sport.** Football and golf budgets can't share a scale, so each team is ranked against its own sport.
- **Keep the gaps visible.** Between 29% and 50% of each school's 2024-25 spending is not assigned to any team. Explore shows that share instead of dropping it.
- **Two official sources disagree.** At 4 of 13 schools, federal and NCAA figures for the same sport differ in most sports. The Oklahoma findings were run on both, and only the ones that held in both are stated with confidence.

### How the numbers are checked

| Check | Result |
|---|---|
| dbt tests, including totals that must match each school's federal report in all 112 school-years | 64 pass |
| Every figure Explore can show, SQL against the page | 57,582 compared, 0 differ |
| The same figures, recalculated from the original files | 57,582 compared, 0 differ |
| Every figure calculated for the 16 school pages, redone in plain Python from the source files | 6,713 compared, 0 differ |
| The budget test, recalculated in plain Python | 56 compared, 0 differ |
| School reports read a second time | 1,075 of 1,076 matched, and the other is fixed |

CI rebuilds every table on each change and fails if the site's data no longer matches the SQL. No outside reviewer has checked the work.

### Limits

- One conference, and one year of data since the jump. Nothing here shows that NIL caused a cost rise or a result.
- Spending is what schools reported. The checks show it was copied correctly, not that it was reported correctly.
- Fiscal 2026, the first full year of direct pay, is not published yet.

## Run it

You need Node 20 or later. There are no environment variables to set and no secrets.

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

| Command | What it does |
|---|---|
| `npm run analytics:build` | Builds and tests every table |
| `npm run analytics:export` | Writes the site's data from those tables |
| `npm run analytics:check` | Rechecks the budget test, the site's data, every Explore query and every school page |
| `npm test` | Runs the app's unit tests |
| `npm run validate` | Checks the real and sample data files |
| `npm run check:pages` | Opens every page in Chrome at four widths and checks accessibility, links, keyboard use and errors. Start the app on port 3010 first (`npm run dev -- -p 3010`) |
| `npm run screenshots` | Retakes the pictures in this README, also from port 3010 |

## Where things are

```
analytics/        dbt project: source files, models, tests, test rules, export and check scripts
app/              pages
components/       charts and controls (explore, finding, schools, results, built)
lib/explore/      Explore's filters, links, calculations and SQL, as plain tested functions
lib/schools/      what each school page shows
lib/data/         typed access to the site's data
data/real/        the site's data, with its own license
data/seed/, app/demo/   an early demo on made-up data (see docs/DEMO.md)
```

Built with Next.js 16, React 19, TypeScript, Tailwind CSS 4, Recharts, dbt and DuckDB.

To deploy, import the repository into Vercel and accept the defaults. The build fails if the data does not pass validation. Set `NEXT_PUBLIC_SITE_URL` only if you use a custom domain.

## Who did what

John Seals set the questions and the standards: rules before results, a source for every figure, and gaps left as gaps. Claude, an AI model, did most of the research, code and drafting to that brief. The site itself runs no AI.

## License and credits

The code is under the [MIT License](LICENSE). The data in `data/real/` and `analytics/seeds/` is not. It is for noncommercial use only, with credit to its sources, which are listed in [`data/real/README.md`](data/real/README.md).
