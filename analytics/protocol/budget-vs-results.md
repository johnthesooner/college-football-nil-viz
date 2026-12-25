# Rules for the budget test

Written December 24, 2026, before any comparison of spending with results, and committed on its own so the history shows the order. Any later change goes in the log at the end, with the reason and whether the result was known.

## Question

Within each sport, did the Southeastern Conference (SEC) teams whose budgets grew fastest also improve the most in national finish?

It is the question a company asks about ad spend: did the places that got more money do better than similar places that got less?

## Data

- **Spending:** team spending from the U.S. Department of Education's Equity in Athletics data.
- **Results:** points by sport in the Learfield Directors' Cup, run by the National Association of Collegiate Directors of Athletics (NACDA). A national title is worth 100 points. A team that does not score gets 0.

The site that hosts the standings allows personal copies but not republishing. The standings tables stay out of this repository, which holds only averages calculated from them.

## Teams

A team is one sport at one school, men's or women's. It is in the test if:

1. The school is in the SEC today and is not Oklahoma.
2. The federal data show spending for the team in all five seasons used below.
3. The Directors' Cup scores its sport.
4. At least five teams in its sport meet the first three rules.

That gives 224 teams: 16 sports at 15 schools. All seasons count, including those before Texas joined the SEC in 2024.

Oklahoma is left out because this study has already compared its spending with its results. It cannot help test an idea it suggested.

## Measures

- **Budget growth:** average spending in 2022-23 to 2024-25, divided by average spending in 2018-19 and 2019-20. The two seasons in between are skipped, because COVID cut spending and then restored it.
- **Change in finish:** average points in 2022-23 to 2024-25, minus average points in 2017-18 and 2018-19. There were no standings for 2019-20.
- **Track and cross country:** the federal data give one spending figure for a sport the standings score three times (cross country, indoor and outdoor). The three scores are averaged.
- **Seasons without points** count as 0. There is one exception. Alabama women's golf finished 55th in 2023-24, but its points were dropped because the school scored in more sports than the standings count. That season is left out of its average.

## The test

1. Rank the teams within each sport, once on budget growth and once on change in finish. Ties share the average rank. Ranks are scaled from 0 to 1, so a sport with 8 teams and a sport with 15 use the same scale.
2. Take the correlation between the two sets of ranks across all 224 teams.
3. Get a 95% range by leaving out one school at a time (a jackknife), with a t multiplier of 2.145 for 15 schools.

The range is built from schools, not teams. Teams at one school share a budget office and donors, so they do not count as 224 separate cases.

## Verdict, fixed now

| Verdict | What it needs |
|---|---|
| Faster growth went with better finishes | Correlation of 0.10 or more, and the whole range above zero |
| Faster growth went with worse finishes | Correlation of -0.10 or less, and the whole range below zero |
| No link shown | Anything else |

"No link shown" does not mean "no link". The report must also give the largest link the range still allows.

If the teams were fully separate cases, the test would have about an 80% chance of catching a true correlation of 0.19. Grouping by school makes it somewhat weaker than that.

## The same result in points

The average change in points for teams in the faster-growing half of their sport, minus the average for the slower half. A team exactly at its sport's median is left out. The range is calculated the same way. This describes the result. It does not decide the verdict.

## Side checks, fixed now

All of them are reported. None can change the verdict.

1. **Results a year later:** 2023-24 to 2025-26 instead of 2022-23 to 2024-25.
2. **Same starting point:** the correlation with starting finish held fixed, because a team near the top has little room to improve.
3. **Without football,** which has by far the largest budgets.
4. **Dollar growth** instead of percentage growth.
5. **With Oklahoma added.**
6. **Without each school in turn:** the lowest and highest correlation.
7. **Without each sport in turn:** the lowest and highest correlation.

## A second question, kept apart

Do teams that spend more finish higher? The method is the same, with average spending and average points for 2022-23 to 2024-25. This is a description. It has no verdict.

## What the test cannot show

- **Cause.** Better results can bring bigger budgets, and new coaches or facilities can move both.
- **The effect of NIL.** Payments to athletes from outside groups are not in these budgets.
- **Movement at the edges.** A team with 0 points cannot fall, and a team with 100 cannot rise.

## What had been seen when these rules were written

- Oklahoma's spending and results by sport, side by side
- Every school's spending by team, and the SEC median growth for each sport
- The standings for all 16 schools, while checking that they were copied correctly

Spending had not been put next to results for any school except Oklahoma.

## Change log

None yet.

## Result

Run once, on December 24, 2026, with no change to the rules above.

**Verdict: faster growth went with better finishes.** The correlation is 0.35, with a 95% range of 0.18 to 0.53. Teams in the faster-growing half of their sport gained 15.7 more points than the slower half (range 2.5 to 28.9).

| Side check | Correlation | 95% range |
|---|---|---|
| Results a year later | 0.31 | 0.13 to 0.49 |
| Same starting point | 0.34 | 0.16 to 0.52 |
| Without football | 0.34 | 0.16 to 0.53 |
| Dollar growth | 0.32 | 0.14 to 0.51 |
| With Oklahoma | 0.31 | 0.12 to 0.49 |
| Without each school in turn | 0.31 to 0.39 | |
| Without each sport in turn | 0.32 to 0.39 | |

Second question: teams that spend more finish higher. The correlation is 0.54, with a range of 0.36 to 0.72.

`scripts/recheck_budget_test.py` recalculates all of this in plain Python and compares it with the SQL.
