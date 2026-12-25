"""Run the past-data test and write the locked forecast. The rules are in analytics/protocol/forecast.md.

Usage, from the top of the repository:
    python analytics/scripts/forecast.py --self-test   try the methods on made-up series only
    python analytics/scripts/forecast.py               run once and write the two seed files
    python analytics/scripts/forecast.py --check       fail if the seed files differ from a fresh run

Standard library only. The same input always gives the same output.
"""
import csv
import io
import json
import math
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
TRENDS = REPO / "data" / "real" / "trends.json"
SEEDS = REPO / "analytics" / "seeds"
LOCKED_ON = "2026-12-25"
LAST_YEAR = 2025

METHODS = ["no_growth", "average_growth", "slowing_growth"]
HORIZONS = [1, 3, 5, 10]
FEWEST_GROWTH_RATES = 8
Z = 1.2816
SLOWING = 0.9
BETTER_BY = 0.10
COVERAGE_NEEDED = 0.70
WIDEST = 2.0

TEAM_SERIES = ["all-teams", "football-men", "basketball-men", "basketball-women", "baseball-men", "softball-women"]
SERIES = [("department", "spending"), ("department", "revenue")] + [(key, "spending") for key in TEAM_SERIES]


def load(group):
    """{(key, money): {year: 2024-25 dollars}}, through the last year this forecast may use."""
    data = json.loads(TRENDS.read_text(encoding="utf-8"))
    years = [int(s[:4]) + 1 for s in data["seasons"]]
    out = {}
    for g in data["groups"]:
        if g["group"] != group:
            continue
        for money in ("spending", "revenue"):
            out[g["key"], money] = {
                y: v * f
                for y, v, f in zip(years, g[money], data["to_2025_dollars"])
                if v is not None and y <= LAST_YEAR
            }
    return out


def predict(history, method, horizon, slowing=SLOWING, window=None):
    """(low, middle, high) this many years after the end of a list of past values."""
    growth = [math.log(b / a) for a, b in zip(history, history[1:])]
    if window:
        growth = growth[-window:]
    n = len(growth)
    mean = sum(growth) / n
    if method == "no_growth":
        added = 0.0
        spread = math.sqrt(sum(g * g for g in growth) / n)
    else:
        spread = math.sqrt(sum((g - mean) ** 2 for g in growth) / (n - 1))
        yearly = 1.0 if method == "average_growth" else slowing
        added = sum(mean * yearly**k for k in range(1, horizon + 1))
    middle = math.log(history[-1]) + added
    half = Z * spread * math.sqrt(horizon * (1 + horizon / n))
    return math.exp(middle - half), math.exp(middle), math.exp(middle + half)


def past_tests(series, skip_year=None, **options):
    """Every forecast that could have been made in the past, with what happened."""
    rows = []
    for (key, money), values in series.items():
        years = sorted(values)
        assert years == list(range(years[0], years[-1] + 1)), f"{key} has a gap"
        for origin in years[FEWEST_GROWTH_RATES:]:
            history = [values[y] for y in years if y <= origin]
            for horizon in HORIZONS:
                target = origin + horizon
                if target not in values or skip_year in (origin, target):
                    continue
                for method in METHODS:
                    low, middle, high = predict(history, method, horizon, **options)
                    actual = values[target]
                    rows.append(
                        {
                            "series": key,
                            "money": money,
                            "method": method,
                            "origin_year": origin,
                            "horizon": horizon,
                            "low": low,
                            "forecast": middle,
                            "high": high,
                            "actual": actual,
                            "error": abs(math.log(middle / actual)),
                            "inside": low <= actual <= high,
                        }
                    )
    return rows


def mean(values):
    values = list(values)
    return sum(values) / len(values)


def errors_by_horizon(rows, method):
    """Average error at each horizon: within each series first, then across series."""
    out = {}
    for h in HORIZONS:
        by_series = {}
        for r in rows:
            if r["method"] == method and r["horizon"] == h:
                by_series.setdefault((r["series"], r["money"]), []).append(r["error"])
        out[h] = mean(mean(v) for v in by_series.values())
    return out


def choose(rows):
    """The simplest method, unless a later one is clearly better."""
    scores = {m: errors_by_horizon(rows, m) for m in METHODS}
    chosen = METHODS[0]
    for m in METHODS[1:]:
        lower = sum(scores[m][h] < scores[chosen][h] for h in HORIZONS)
        if mean(scores[m].values()) <= (1 - BETTER_BY) * mean(scores[chosen].values()) and lower >= 3:
            chosen = m
    return chosen, scores


def coverage(rows, method, horizon):
    return mean(r["inside"] for r in rows if r["method"] == method and r["horizon"] == horizon)


def run(series):
    rows = past_tests(series)
    method, scores = choose(rows)
    inside = {h: coverage(rows, method, h) for h in HORIZONS}
    forecast = []
    for (key, money), values in series.items():
        history = [values[y] for y in sorted(values)]
        reach = 0
        for h in HORIZONS:
            low, _, high = predict(history, method, h)
            if inside[h] < COVERAGE_NEEDED or high / low > WIDEST:
                break
            reach = h
        for h in range(1, reach + 1):
            low, middle, high = predict(history, method, h)
            forecast.append({"series": key, "money": money, "year": max(values) + h, "horizon": h, "method": method, "low": low, "forecast": middle, "high": high})
    return rows, method, scores, inside, forecast


def side_checks(series, others):
    return {
        "main": past_tests(series),
        "without_covid_year": past_tests(series, skip_year=2021),
        "latest_10_growth_rates": past_tests(series, window=10),
        "slowing_at_80_percent": past_tests(series, slowing=0.8),
        "slowing_at_95_percent": past_tests(series, slowing=0.95),
        "other_fbs_schools": past_tests(others),
    }


def to_csv(rows, columns):
    f = io.StringIO()
    w = csv.writer(f, lineterminator="\n")
    w.writerow(columns)
    w.writerows([r[c] for c in columns] for r in rows)
    return f.getvalue()


def dollars(row, *names):
    return {**row, **{n: round(row[n]) for n in names}}


def outputs():
    everything = load("SEC")
    series = {s: everything[s] for s in SERIES}
    other = load("Other FBS")
    others = {(key, "spending"): other[key, "spending"] for key in TEAM_SERIES}
    rows, method, scores, inside, forecast = run(series)
    tests = [
        {**dollars(r, "low", "forecast", "high", "actual"), "error": f"{r['error']:.6f}", "inside": str(r["inside"]).lower()}
        for r in rows
    ]
    checks = []
    for name, check_rows in side_checks(series, others).items():
        picked, by_method = choose(check_rows)
        for m in METHODS:
            for h in HORIZONS:
                checks.append(
                    {
                        "check_name": name,
                        "method": m,
                        "horizon": h,
                        "tests": sum(r["method"] == m and r["horizon"] == h for r in check_rows),
                        "average_error": f"{by_method[m][h]:.6f}",
                        "share_inside": f"{coverage(check_rows, m, h):.6f}",
                        "chosen": str(m == picked).lower(),
                    }
                )
    locked = [{**dollars(r, "low", "forecast", "high"), "locked_on": LOCKED_ON, "based_on_data_through": LAST_YEAR} for r in forecast]
    return {
        "forecast_past_tests.csv": to_csv(tests, ["series", "money", "method", "origin_year", "horizon", "low", "forecast", "high", "actual", "error", "inside"]),
        "forecast_method_checks.csv": to_csv(checks, ["check_name", "method", "horizon", "tests", "average_error", "share_inside", "chosen"]),
        "forecast_locked.csv": to_csv(locked, ["series", "money", "year", "horizon", "method", "low", "forecast", "high", "locked_on", "based_on_data_through"]),
    }, method, scores, inside


def self_test():
    """Made-up series with known answers. Never reads the real figures."""
    steady = {y: 100 * 1.04 ** (y - 2001) for y in range(2001, 2026)}
    flat = {y: 100.0 for y in range(2001, 2026)}
    low, middle, high = predict([steady[y] for y in sorted(steady)], "average_growth", 10)
    assert abs(middle / steady[2025] - 1.04**10) < 1e-9 and abs(high / low - 1) < 1e-6
    slow = predict([steady[y] for y in sorted(steady)], "slowing_growth", 2)[1]
    assert abs(math.log(slow / steady[2025]) - math.log(1.04) * (0.9 + 0.81)) < 1e-12
    assert run({("a", "spending"): steady})[1] == "average_growth"
    assert run({("a", "spending"): flat})[1] == "no_growth"
    # A wobble around the same growth, to give the ranges some width.
    wobble = {y: v * (1.03 if y % 2 else 0.97) for y, v in steady.items()}
    # Changing the future must not change any forecast made before it.
    before = past_tests({("a", "spending"): wobble})
    changed = {y: v * (5 if y > 2015 else 1) for y, v in wobble.items()}
    after = past_tests({("a", "spending"): changed})
    names = ["low", "forecast", "high"]
    past = lambda rows: [[r[n] for n in names] for r in rows if r["origin_year"] <= 2015]
    assert past(before) == past(after) and len(past(before)) > 0
    assert [r["actual"] for r in before] != [r["actual"] for r in after]
    # Random growth with a known average and spread: the 80% range should hold about 80% of the time.
    import random

    dice, held, tried = random.Random(7), 0, 0
    for _ in range(3000):
        logs = [0.0]
        for _ in range(34):
            logs.append(logs[-1] + dice.gauss(0.04, 0.05))
        low, _, high = predict([math.exp(v) for v in logs[:25]], "average_growth", 10)
        held += low <= math.exp(logs[34]) <= high
        tried += 1
    assert 0.76 < held / tried < 0.84, held / tried
    print(f"Self-test passed. On made-up data the 80% range held {held / tried:.0%} of the time.")


def main():
    if "--self-test" in sys.argv:
        return self_test()
    files, method, scores, inside = outputs()
    if "--check" in sys.argv:
        stale = [name for name, text in files.items() if (SEEDS / name).read_text(encoding="utf-8") != text]
        if stale:
            sys.exit(f"Different from a fresh run: {', '.join(stale)}")
        return print("The locked forecast and its past-data test match a fresh run")
    if any((SEEDS / name).exists() for name in files):
        sys.exit("The forecast is already locked. Use --check, or write new rules and a new file.")
    for name, text in files.items():
        (SEEDS / name).write_text(text, encoding="utf-8")
    print("method:", method)
    for m in METHODS:
        print(m, {h: round(e, 4) for h, e in scores[m].items()}, "average", round(mean(scores[m].values()), 4))
    print("share inside the range:", {h: round(v, 3) for h, v in inside.items()})


if __name__ == "__main__":
    main()
