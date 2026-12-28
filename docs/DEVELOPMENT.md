# Working on the code

Setup is in the [README](../README.md#run-it).

## Commands

| Command | What it does |
|---|---|
| `npm run analytics:build` | Builds and tests every table |
| `npm run analytics:export` | Writes the site's data from those tables |
| `npm run analytics:check` | Rechecks the budget test, the forecast, the site's data, and every Explore, school-page, rivals and playoff figure |
| `npm test` | Runs the app's unit tests |
| `npm run validate` | Checks the site's data files |
| `npm run check:pages` | Opens every page in Chrome at four widths and checks accessibility, links, keyboard use and errors. Start the app on port 3010 first (`npm run dev -- -p 3010`) |
| `npm run screenshots` | Retakes the page pictures in `docs/`, also from port 3010 |
| `npm run clip` | Records the clip in the README. Needs Chrome and ffmpeg |

## How the data flows

```mermaid
flowchart LR
  A["Source files<br/>schools' NCAA reports, documents,<br/>federal data, standings, viewers, prices"] --> B["Staging<br/>clean names, types and labels"]
  B --> C["Intermediate<br/>sport list, budget test ranks"]
  B --> D["Final tables<br/>teams, cost lines, tests, trends"]
  C --> D
  D --> E["Export script"]
  E --> F["Site data (JSON)"]
  F --> G["Next.js pages"]
  D -. "Checks fail if they differ" .-> F
```

The dbt project has [its own guide](../analytics/README.md).

## Where things are

```
analytics/        dbt project: source files, models, tests, test rules, export and check scripts
app/              pages
components/       charts and controls (story, rivals, explore, trends, forecast, finding, schools, results, built)
lib/explore/      Explore's filters, links, calculations and SQL, as plain tested functions
lib/trends/       averages, views and downloads for Trends
lib/forecast/     the locked forecast and the what-if arithmetic
lib/schools/      what each school page shows
lib/story/        the spot-it game and draw-your-guess, as plain tested functions
lib/share.ts      the words a reader can post after the game, the guess or the playoff page
lib/playoff/      the playoff teams' budgets and the running count
lib/rivals/       pairings, addresses and sport-by-sport comparisons
lib/data/         typed access to the site's data
data/real/        the site's data, with its own license
```

## Deploying

Import the repository into Vercel and accept the defaults. The build fails if the data does not pass validation. Set `NEXT_PUBLIC_SITE_URL` only if you use a custom domain.
