# Forecast to 2034-35: the rules

Written December 25, 2026, before any forecast or past-data test was run on real figures. The code in `scripts/forecast.py` was committed with these rules after being tried only on made-up series.

**What we had already seen.** We had looked at charts and tables of the history, so these rules are not blind to it. We had not compared the methods or measured any error.

## The question

If the old pattern continued, what would the average SEC school spend and take in through 2034-35?

No past year included direct pay to athletes, so this can't show its effect. That goes only in the separate what-if panel.

## What is forecast

Eight series, all averages for the 16 schools now in the SEC, in 2024-25 dollars:

- The whole department: spending and revenue, from 2003-04.
- Average spending per team, from 2000-01: football, men's basketball, women's basketball, baseball and softball.
- All teams together: spending per school, from 2000-01.

No forecast is made for one school, for sport revenue, for viewers, for wins or for athletes.

## The three methods

All work on yearly growth, as a difference in logs. From simplest to least simple:

1. **No growth.** Next year equals this year, after inflation.
2. **Average growth.** The average yearly growth so far continues.
3. **Slowing growth.** Next year grows at 90% of that average, and each later year at 90% of the year before.

## The range

An 80% range. Its half-width in logs, h years ahead with n past growth rates, is 1.2816 x s x sqrt(h x (1 + h / n)). For methods 2 and 3, s is the standard deviation of past growth. For method 1 it is the root mean square of past growth.

## The past-data test

Stand in each earlier year that has at least 8 past growth rates. Use only figures up to that year. Forecast 1, 3, 5 and 10 years ahead and compare with what happened. The error is the absolute difference in logs.

**Choosing the method.** Average the errors within each series and horizon, then across series, then across the four horizons. Start with method 1. A later method replaces the current choice only if its average error is at least 10% lower and it is lower at three or more of the four horizons.

**How far ahead the forecast goes.** A horizon passes if both hold:

- At least 70% of past results, across all eight series, landed inside the 80% range.
- For that series, the top of the final range is no more than twice the bottom.

A series stops at the longest of 1, 3, 5 and 10 years that passes along with every shorter one. The page says where it stopped and why.

## Side checks, reported whatever they show

- Leave out every test that starts or ends in 2020-21, the COVID year.
- Use only the latest 10 growth rates.
- Slow growth at 80% and at 95% instead of 90%.
- Run the same test on the 91 other FBS schools, for the six spending-by-team series.

They don't change the choice.

## Limits stated in advance

- Twenty-five years hold only two separate ten-year stretches. The ten-year tests overlap heavily, so they count for much less than their number suggests.
- The series move together. Eight series are not eight separate tests.
- 2024-25 is the last year before direct pay. If schools cut team budgets to fund it, or add it on top, the forecast will miss.

## After the run

The test is run once. The forecast is saved with its date in `seeds/forecast_locked.csv` and is not changed later. When the federal figures for 2025-26 arrive, they are compared with it. A new method would be a new forecast with its own rules and its own file.

## Result

Added December 25, 2026, after the run. Nothing above this line was changed.

- **Method chosen:** slowing growth. Its average error was 0.082 in logs, against 0.143 for average growth and 0.197 for no growth. It was lower at all four horizons.
- **One year ahead passed:** 87 of 122 past results landed inside the range, 71.3%.
- **Three years ahead failed:** 74 of 106, 69.8%. One more would have passed.
- **Five and ten years ahead** held at 85.6% and 96.0%, but the rule needs every shorter horizon to pass.
- **So the forecast covers 2025-26 only.**
- **Side checks:** slowing growth was chosen in all five. Three of the five cleared 70% at three years: without 2020-21, with only the latest 10 growth rates, and with growth slowing at 80%. Two did not: slowing at 95%, and the 91 other schools.
