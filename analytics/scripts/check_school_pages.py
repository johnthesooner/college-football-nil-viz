"""Recalculate every figure on the school pages from the source files, without the SQL models.

Reads the seed files directly, so a mistake in a model, the export or the page shows up here.

Usage, from the top of the repository:
    npx tsx scripts/school-figures.ts | python analytics/scripts/check_school_pages.py
"""
import csv
import json
import sys
from collections import defaultdict
from pathlib import Path
from statistics import mean, median

SEEDS = Path(__file__).resolve().parents[1] / "seeds"
FIRST, LAST = "2018-19", "2024-25"


def read(name):
    with open(SEEDS / name, newline="") as f:
        return list(csv.DictReader(f))


def standings(values):
    """School -> value, rank, schools ranked and median. Ties share a rank."""
    middle = median(values.values())
    return {
        s: {"value": v, "rank": 1 + sum(o > v for o in values.values()), "of": len(values), "median": middle}
        for s, v in values.items()
    }


def load_expected():
    names = {r["source_label"]: r["sport"] for r in read("sport_names.csv")}
    spending = defaultdict(int)
    for r in read("raw_federal_team_finances.csv"):
        season = r["year"][:5] + r["year"][-2:]
        for sex in ("men", "women"):
            # The source writes 0 where a school has no team, and lists sports nobody plays.
            if int(r[f"spending_{sex}"]) == 0:
                continue
            sport = f'{names[r["sport"]].lower().replace(" ", "-")}-{sex}'
            spending[r["school"], sport, season] += int(r[f"spending_{sex}"])

    sports = {sport for _, sport, _ in spending}
    by_sport = {}
    for sport in sports:
        now = {s: v for (s, sp, y), v in spending.items() if sp == sport and y == LAST}
        grown = {
            s: v / spending[s, sport, FIRST] - 1
            for (s, sp, y), v in spending.items()
            if sp == sport and y == LAST and (s, sport, FIRST) in spending
        }
        if now:
            by_sport[sport] = (standings(now), standings(grown) if grown else {})

    schools = {s for s, _, _ in spending}
    total = {s: {y: sum(v for (a, _, b), v in spending.items() if a == s and b == y) for y in (FIRST, LAST)} for s in schools}
    totals = standings({s: t[LAST] for s, t in total.items()})
    growth = standings({s: t[LAST] / t[FIRST] - 1 for s, t in total.items()})

    points = {
        (r["school"], f'{r["sport"].lower().replace(" ", "-")}-{r["sex"]}'): round(float(r["points_2022_25"]) - float(r["points_2017_19"]), 2)
        for r in read("team_results_by_period.csv")
    }
    unassigned = {
        r["school"]: int(r["spending_not_by_team"]) / int(r["spending_total"])
        for r in read("raw_federal_school_totals.csv")
        if r["year"].endswith("2025")
    }
    groups = {
        "Facilities, Debt Service, and Equipment": "facilities",
        "Other Expenses": "other",
        "Institutional NIL Revenue Share": "athlete_pay",
    }
    lines = defaultdict(lambda: defaultdict(list))
    for r in sorted(read("raw_ncaa_cost_groups.csv"), key=lambda r: r["fiscal_year"]):
        if r["cost_group"] in groups:
            lines[r["school"]][groups[r["cost_group"]]].append(float(r["amount"]) if r["amount"] else None)
    return by_sport, totals, growth, points, unassigned, lines


def main():
    by_sport, totals, growth, points, unassigned, lines = load_expected()
    count, wrong, pages = 0, [], 0

    def check(where, shown, expected, tolerance=1e-9):
        nonlocal count
        count += 1
        if shown is None or expected is None:
            same = shown is expected
        else:
            same = abs(shown - expected) <= tolerance * max(1, abs(expected))
        if not same:
            wrong.append((where, shown, expected))

    def check_standing(where, shown, expected):
        for key in ("value", "rank", "of", "median"):
            check(f"{where} {key}", shown and shown[key], expected and expected[key])

    for line in sys.stdin:
        page = json.loads(line)
        s = page["school"]
        pages += 1
        check_standing(f"{s} total", page["total"], totals[s])
        check_standing(f"{s} growth", page["growth"], growth[s])
        check(f"{s} unassigned", page["unassigned"], unassigned[s], 1e-4)
        if (page["cost_lines"] is None) != (s not in lines):
            wrong.append((s, "cost lines", "missing on one side"))
        for group, amounts in (page["cost_lines"] or {}).items():
            for i, amount in enumerate(amounts):
                check(f"{s} {group} {2019 + i}", amount, lines[s][group][i])
        shown = {t["sport"]: t for t in page["teams"]}
        expected = {sport for sport, (now, _) in by_sport.items() if s in now}
        if shown.keys() != expected:
            wrong.append((s, "different teams", sorted(shown.keys() ^ expected)))
            continue
        for sport, team in shown.items():
            now, grown = by_sport[sport]
            check_standing(f"{s} {sport}", team["spending"], now[s])
            check_standing(f"{s} {sport} growth", team["growth"], grown.get(s))
            check(f"{s} {sport} ratio", team["ratio"], now[s]["value"] / now[s]["median"])
            field = {f["school"]: f["ratio"] for f in team["field"]}
            for other, standing in now.items():
                check(f"{s} {sport} dot for {other}", field.get(other), standing["value"] / standing["median"])
            # A dash is right only where the team is outside the budget test, which has its own check.
            if team["points_change"] is not None:
                check(f"{s} {sport} finish", team["points_change"], points[s, sport])

    print(f"{pages} school pages, {count:,} figures recalculated, {len(wrong)} different")
    for item in wrong[:10]:
        print("  ", *item)
    sys.exit(1 if wrong or pages != 16 else 0)


if __name__ == "__main__":
    main()
