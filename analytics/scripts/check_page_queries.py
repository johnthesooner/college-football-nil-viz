"""Run every query the Explore page shows and compare the rows with what the page draws.

Usage, from the top of the repository:
    npx tsx scripts/explore-queries.ts | python analytics/scripts/check_page_queries.py
"""
import json
import os
import sys
from pathlib import Path

import duckdb

REPO = Path(__file__).resolve().parents[2]
WAREHOUSE = Path(os.environ.get("NIL_WAREHOUSE", REPO / "analytics" / "warehouse.duckdb"))


def same(a, b):
    if isinstance(a, str) or isinstance(b, str):
        return a == b
    return abs(a - b) <= 1e-9 * max(1, abs(a), abs(b))


def main():
    db = duckdb.connect(str(WAREHOUSE), read_only=True)
    views, figures, wrong = 0, 0, []
    for line in sys.stdin:
        page = json.loads(line)
        found = {(r[0], r[1]): r[2:] for r in db.execute(page["sql"]).fetchall()}
        shown = {(r[0], r[1]): r[2:] for r in page["rows"]}
        views += 1
        figures += sum(len(r) for r in shown.values())
        if found.keys() != shown.keys():
            wrong.append((page["view"], "different schools or seasons", sorted(found.keys() ^ shown.keys())[:3]))
            continue
        wrong += [(page["view"], key, found[key], shown[key]) for key in shown if not all(map(same, found[key], shown[key]))]
    print(f"{views} queries run, {figures:,} figures compared, {len(wrong)} different")
    for item in wrong[:10]:
        print("  ", *item)
    sys.exit(1 if wrong or views == 0 else 0)


if __name__ == "__main__":
    main()
