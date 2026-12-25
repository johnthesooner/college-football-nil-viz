"""Recalculate every figure on the 120 rivals pages from the federal source file, without the SQL models.

Usage, from the top of the repository:
    npx tsx scripts/rival-figures.ts | python analytics/scripts/check_rivals.py
"""
import csv
import json
import sys
from collections import defaultdict
from itertools import combinations
from pathlib import Path

SEEDS = Path(__file__).resolve().parents[1] / "seeds"
FIRST, LAST = "2018-19", "2024-25"


def read(name):
    with open(SEEDS / name, newline="") as f:
        return list(csv.DictReader(f))


def main():
    names = {r["source_label"]: r["sport"] for r in read("sport_names.csv")}
    spending = defaultdict(lambda: defaultdict(int))  # (school, season) -> sport -> dollars
    for r in read("raw_federal_team_finances.csv"):
        season = r["year"][:5] + r["year"][-2:]
        for sex in ("men", "women"):
            amount = int(r[f"spending_{sex}"])
            if amount:
                sport = f'{names[r["sport"]].lower().replace(" ", "-")}-{sex}'
                spending[r["school"], season][sport] += amount
    schools = sorted({s for s, _ in spending})
    totals = {s: sum(spending[s, LAST].values()) for s in schools}
    unassigned = {
        r["school"]: int(r["spending_not_by_team"]) / int(r["spending_total"])
        for r in read("raw_federal_school_totals.csv")
        if r["year"].endswith("2025")
    }

    count, wrong, seen = 0, [], set()

    def check(where, shown, expected, tolerance=1e-9):
        nonlocal count
        count += 1
        if abs(shown - expected) > tolerance * max(1, abs(expected)):
            wrong.append((where, shown, expected))

    for line in sys.stdin:
        page = json.loads(line)
        a, b = page["a"]["school"], page["b"]["school"]
        seen.add(frozenset((a, b)))
        for side in (page["a"], page["b"]):
            s = side["school"]
            check(f"{s} total", side["total"], totals[s])
            check(f"{s} rank", side["rank"], 1 + sum(v > totals[s] for v in totals.values()))
            check(f"{s} growth", side["growth"], totals[s] / sum(spending[s, FIRST].values()) - 1)
            check(f"{s} unassigned", side["unassigned"], unassigned[s], 1e-4)
        ours, theirs = spending[a, LAST], spending[b, LAST]
        shown = {r["sport"]: r for r in page["sports"]}
        if shown.keys() != ours.keys() & theirs.keys():
            wrong.append((page["slug"], "different sports", sorted(shown.keys() ^ (ours.keys() & theirs.keys()))))
            continue
        for sport, r in shown.items():
            check(f'{page["slug"]} {sport} {a}', r["a"], ours[sport])
            check(f'{page["slug"]} {sport} {b}', r["b"], theirs[sport])
        check(f'{page["slug"]} leads {a}', page["leads"]["a"], sum(ours[s] > theirs[s] for s in shown))
        check(f'{page["slug"]} leads {b}', page["leads"]["b"], sum(theirs[s] > ours[s] for s in shown))
        check(f'{page["slug"]} only {a}', len(page["only"]["a"]), len(ours.keys() - theirs.keys()))
        check(f'{page["slug"]} only {b}', len(page["only"]["b"]), len(theirs.keys() - ours.keys()))

    missing = {frozenset(p) for p in combinations(schools, 2)} ^ seen
    print(f"{len(seen)} rivals pages, {count:,} figures recalculated, {len(wrong)} different")
    for item in wrong[:10]:
        print("  ", *item)
    if missing:
        print(f"   {len(missing)} pairings missing or extra")
    sys.exit(1 if wrong or missing else 0)


if __name__ == "__main__":
    main()
