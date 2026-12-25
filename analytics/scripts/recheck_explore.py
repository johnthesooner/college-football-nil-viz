"""Recalculate every Explore figure from the source files, without dbt, SQL or the page's code.

Usage, from the top of the repository:
    npx tsx scripts/explore-queries.ts | python analytics/scripts/recheck_explore.py
"""
import collections
import csv
import json
import statistics
import sys
from pathlib import Path

SEEDS = Path(__file__).resolve().parents[1] / "seeds"
SEASONS = {f"{end - 1}-{str(end)[2:]}": end for end in range(2019, 2026)}
FIRST = "2018-19"


def rows(name):
    with open(SEEDS / f"{name}.csv", encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def sport_name(label):
    """The federal files changed their track and swimming labels in 2021-22."""
    if "Track" in label or label == "Cross Country":
        return "track-and-cross-country"
    if label.startswith(("Swimming", "Diving")):
        return "swimming-and-diving"
    return label.lower().replace(" ", "-")


def load_teams():
    """(school, sport, season) -> [spending, revenue, athletes]"""
    teams = collections.defaultdict(lambda: [0, 0, 0])
    for r in rows("raw_federal_team_finances"):
        season = f"{r['year'][:4]}-{r['year'][-2:]}"
        for sex in ("men", "women"):
            spending = int(r[f"spending_{sex}"] or 0)
            if not spending:
                continue
            team = teams[r["school"], f"{sport_name(r['sport'])}-{sex}", season]
            team[0] += spending
            team[1] += int(r[f"revenue_{sex}"] or 0)
            team[2] += int(r[f"athletes_{sex}"] or 0)
    return teams


def load_price_factors():
    """What a dollar in each July-to-June school year is worth in 2024-25 dollars."""
    monthly = {(int(r["year"]), int(r["month"])): float(r["cpi_u"]) for r in rows("raw_consumer_prices")}

    def average(end):
        return statistics.mean([monthly[end - 1, m] for m in range(7, 13)] + [monthly[end, m] for m in range(1, 7)])

    return {season: average(2025) / average(end) for season, end in SEASONS.items()}


def main():
    teams, factors = load_teams(), load_price_factors()
    by_school = collections.defaultdict(list)
    for (school, sport, season), figures in teams.items():
        by_school[school, season].append((sport, figures))

    def total(school, season, column, sport, real):
        found = [f[column] for s, f in by_school[school, season] if sport in ("all", s)]
        if not found:
            return None
        return sum(int(v * factors[season] + 0.5) if real and column < 2 else v for v in found)

    def figure(measure, school, season, sport, real):
        spending = total(school, season, 0, sport, real)
        if spending is None:
            return None
        if measure == "spending":
            return spending
        if measure == "revenue":
            return total(school, season, 1, sport, real)
        if measure == "athletes":
            return total(school, season, 2, sport, real)
        if measure == "per-athlete":
            athletes = total(school, season, 2, sport, real)
            return spending / athletes if athletes else None
        if measure == "share":
            return spending / total(school, season, 0, "all", real)
        if measure == "growth":
            first = total(school, FIRST, 0, sport, real)
            return spending / first - 1 if first else None
        sys.exit(f"Unknown measure: {measure}")

    schools = sorted({school for school, _, _ in teams})
    views, compared, wrong = 0, 0, []
    for line in sys.stdin:
        page = json.loads(line)
        sport, measure, *real = page["view"].split(" / ")
        views += 1
        expected = {
            (school, season): value
            for school in schools
            for season in SEASONS
            if (value := figure(measure, school, season, sport, bool(real))) is not None
        }
        shown = {(r[0], r[1]): r[2:] for r in page["rows"]}
        if expected.keys() != shown.keys():
            wrong.append((page["view"], "different schools or seasons"))
            continue
        for (school, season), found in shown.items():
            peers = [v for (_, s), v in expected.items() if s == season]
            value = expected[school, season]
            want = (value, 1 + sum(p > value for p in peers), statistics.median(peers))
            for a, b in zip(found, want, strict=True):
                compared += 1
                if abs(a - b) > 1e-6 * max(1, abs(b)):
                    wrong.append((page["view"], school, season, a, b))
    print(f"{views} Explore views recalculated from the source files, {compared:,} figures compared, {len(wrong)} different")
    for item in wrong[:10]:
        print("  ", *item)
    sys.exit(1 if wrong or views == 0 else 0)


if __name__ == "__main__":
    main()
