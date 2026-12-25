"""Recalculate the budget test a second way and compare it with the warehouse.

This uses plain Python and the source tables only, and shares no code with the SQL. It
exits with an error if any figure differs.

Usage: python analytics/scripts/recheck_budget_test.py [warehouse.duckdb] [seeds folder]
"""
import csv
import math
import statistics as st
import sys
from collections import defaultdict
from pathlib import Path

import duckdb

HERE = Path(__file__).resolve().parent.parent
WAREHOUSE = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE / "warehouse.duckdb"
SEEDS = Path(sys.argv[2]) if len(sys.argv) > 2 else HERE / "seeds"

BEFORE = ("2018-2019", "2019-2020")
AFTER = ("2022-2023", "2023-2024", "2024-2025")
T_95 = {15: 2.145, 16: 2.131}


def read(name):
    with open(SEEDS / f"{name}.csv", newline="") as f:
        return list(csv.DictReader(f))


def average_ranks(values):
    """1 for the lowest. Ties share the average of the ranks they cover."""
    ordered = sorted(values)
    return [ordered.index(v) + (ordered.count(v) + 1) / 2 for v in values]


def pearson(x, y):
    mx, my = st.mean(x), st.mean(y)
    top = sum((a - mx) * (b - my) for a, b in zip(x, y))
    return top / math.sqrt(sum((a - mx) ** 2 for a in x) * sum((b - my) ** 2 for b in y))


def load_teams():
    names = {r["source_label"]: r["sport"] for r in read("sport_names")}
    spending = defaultdict(lambda: defaultdict(int))
    for r in read("raw_federal_team_finances"):
        for sex in ("men", "women"):
            if int(r[f"spending_{sex}"]) > 0:
                spending[(r["school"], names[r["sport"]], sex)][r["year"]] += int(r[f"spending_{sex}"])
    points = {(r["school"], r["sport"], r["sex"]): r for r in read("team_results_by_period")}

    teams = []
    for key, by_year in spending.items():
        if key not in points or not all(y in by_year for y in BEFORE + AFTER):
            continue
        before = st.mean(by_year[y] for y in BEFORE)
        after = st.mean(by_year[y] for y in AFTER)
        p = points[key]
        start, end, later = (float(p[c]) for c in ("points_2017_19", "points_2022_25", "points_2023_26"))
        teams.append({
            "school": key[0], "sport": key[1:], "growth": after / before - 1, "dollars": after - before, "level": after,
            "start": start, "end": end, "change": round(end - start, 2), "change_later": round(later - start, 2),
        })
    count = defaultdict(int)
    for t in teams:
        count[t["sport"]] += t["school"] != "Oklahoma"
    return [t for t in teams if count[t["sport"]] >= 5]


def measure(teams, budget, finish, partial=False):
    """Correlation of within-sport ranks, and the gap in points between the two halves of each sport."""
    by_sport = defaultdict(list)
    for t in teams:
        by_sport[t["sport"]].append(t)
    b, f, s, fast, slow = [], [], [], [], []
    for group in by_sport.values():
        n = len(group)
        for column, out in ((budget, b), (finish, f), ("start", s)):
            out += [(r - 1) / (n - 1) for r in average_ranks([t[column] for t in group])]
        middle = st.median(t[budget] for t in group)
        fast += [t[finish] for t in group if t[budget] > middle]
        slow += [t[finish] for t in group if t[budget] < middle]
    r = pearson(b, f)
    if partial:
        bs, fs = pearson(b, s), pearson(f, s)
        return (r - bs * fs) / math.sqrt((1 - bs**2) * (1 - fs**2)), None
    return r, st.mean(fast) - st.mean(slow)


def with_range(teams, *how, **options):
    estimate = measure(teams, *how, **options)
    schools = sorted({t["school"] for t in teams})
    without = [measure([t for t in teams if t["school"] != s], *how, **options) for s in schools]
    out = []
    for i, value in enumerate(estimate):
        if value is None:
            out += [None, None, None]
            continue
        copies = [w[i] for w in without]
        middle, n = st.mean(copies), len(copies)
        error = math.sqrt((n - 1) / n * sum((c - middle) ** 2 for c in copies))
        out += [value, value - T_95[n] * error, value + T_95[n] * error]
    return len(teams), len(schools), *out


def main():
    everyone = load_teams()
    main_sample = [t for t in everyone if t["school"] != "Oklahoma"]
    second = {
        "main": with_range(main_sample, "growth", "change"),
        "year_later": with_range(main_sample, "growth", "change_later"),
        "same_starting_point": with_range(main_sample, "growth", "change", partial=True),
        "without_football": with_range([t for t in main_sample if t["sport"][0] != "Football"], "growth", "change"),
        "dollar_growth": with_range(main_sample, "dollars", "change"),
        "with_oklahoma": with_range(everyone, "growth", "change"),
        "spending_level": with_range(main_sample, "level", "end"),
    }
    first = {
        r[0]: r[1:]
        for r in duckdb.connect(str(WAREHOUSE), read_only=True).execute(
            "select check_name, teams, schools, correlation, correlation_low, correlation_high, "
            "points_gap, points_gap_low, points_gap_high from marts.mart_budget_test"
        ).fetchall()
    }
    assert first.keys() == second.keys(), (sorted(first), sorted(second))
    compared, wrong = 0, []
    for name in second:
        for a, b in zip(first[name], second[name]):
            compared += 1
            if (a is None) != (b is None) or (a is not None and abs(a - b) > 1e-9):
                wrong.append((name, a, b))
    print(f"{compared} figures compared, {len(wrong)} different")
    for item in wrong:
        print("  ", *item)
    sys.exit(1 if wrong else 0)


if __name__ == "__main__":
    main()
