"""Recalculate every figure on the playoff page from the source files, without the SQL models.

Usage, from the top of the repository:
    npx tsx scripts/playoff-figures.ts | python analytics/scripts/check_playoff.py
"""
import csv
import json
import sys
from pathlib import Path
from statistics import median

SEEDS = Path(__file__).resolve().parents[1] / "seeds"


def read(name):
    with open(SEEDS / name, newline="") as f:
        return list(csv.DictReader(f))


def main():
    page = json.load(sys.stdin)
    federal = {r["federal_name"]: int(r["spending_total"]) for r in read("raw_federal_fbs_football.csv")}
    field = {r["team"]: (int(r["seed"]), federal[r["federal_name"]]) for r in read("playoff_teams.csv")}
    games = {r["game_key"]: r for r in read("playoff_games.csv")}
    count, wrong = 0, []

    def check(where, shown, expected):
        nonlocal count
        count += 1
        same = abs(shown - expected) < 1e-4 if isinstance(expected, float) else shown == expected
        if not same:
            wrong.append((where, shown, expected))

    check("teams", sorted(t["team"] for t in page["teams"]), sorted(field))
    for t in page["teams"]:
        seed, spending = field[t["team"]]
        check(f'{t["team"]} seed', t["seed"], seed)
        check(f'{t["team"]} spending', t["spending"], spending)
        check(f'{t["team"]} rank', t["rank"], 1 + sum(v > spending for v in federal.values()))
        check(f'{t["team"]} programs', t["programs"], len(federal))
        check(f'{t["team"]} median', abs(t["median"] - median(federal.values())) <= 1, True)

    wins = {"bigger": 0, "smaller": 0, "played": 0}
    check("games", sorted(g["key"] for g in page["games"]), sorted(games))
    for g in page["games"]:
        source, key = games[g["key"]], g["key"]
        big, small = sorted((source["team_1"], source["team_2"]), key=lambda t: -field[t][1])
        score = {source["team_1"]: source["score_1"], source["team_2"]: source["score_2"]}
        check(f"{key} bigger", g["bigger_team"], big)
        check(f"{key} smaller", g["smaller_team"], small)
        check(f"{key} bigger spending", g["bigger_spending"], field[big][1])
        check(f"{key} smaller spending", g["smaller_spending"], field[small][1])
        check(f"{key} ratio", g["ratio"], field[big][1] / field[small][1])
        check(f"{key} date", g["date"], source["game_date"])
        if not score[big]:
            check(f"{key} unplayed", (g["bigger_won"], g["scoreline"]), (None, None))
            continue
        won = int(score[big]) > int(score[small])
        wins["played"] += 1
        wins["bigger" if won else "smaller"] += 1
        check(f"{key} result", g["bigger_won"], won)
        first, second = (big, small) if won else (small, big)
        check(f"{key} score", g["scoreline"].split(" in ")[0], f"{first} {score[first]}, {second} {score[second]}")
    check("count", page["count"], wins)

    print(f"Playoff page: {count} figures recalculated, {len(wrong)} different")
    for item in wrong[:10]:
        print("  ", *item)
    sys.exit(1 if wrong else 0)


if __name__ == "__main__":
    main()
