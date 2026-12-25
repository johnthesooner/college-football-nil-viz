"""Write the site's data files from the warehouse, so the pages cannot drift from the SQL.

Usage, from the top of the repository:
    python analytics/scripts/export_site_data.py           write data/real/*.json
    python analytics/scripts/export_site_data.py --check   fail if a file is out of date
"""
import json
import os
import sys
from pathlib import Path

import duckdb

REPO = Path(__file__).resolve().parents[2]
OUT = REPO / "data" / "real"
WAREHOUSE = Path(os.environ.get("NIL_WAREHOUSE", REPO / "analytics" / "warehouse.duckdb"))


def rows(db, sql):
    cursor = db.execute(sql)
    names = [column[0] for column in cursor.description]
    return [dict(zip(names, row)) for row in cursor.fetchall()]


def explore(db):
    """Every team's spending, revenue and athletes by season, for the Explore page."""
    seasons = [r["season"] for r in rows(db, "select distinct season from marts.fct_team_seasons order by season")]
    slot = {season: i for i, season in enumerate(seasons)}
    prices = rows(
        db,
        """
        select max(case when season_end_year = 2025 then cpi_u end) over () / cpi_u as factor
        from staging.stg_bls__school_year_prices
        where season_end_year between 2019 and 2025
        order by season_end_year
        """,
    )
    teams = {}
    for r in rows(
        db,
        """
        select school, sport_key, season, spending_usd, revenue_usd, athletes
        from marts.fct_team_seasons
        order by sport_key, school, season
        """,
    ):
        team = teams.setdefault(
            (r["school"], r["sport_key"]),
            {
                "school": r["school"],
                "sport": r["sport_key"],
                **{column: [None] * len(seasons) for column in ("spending", "revenue", "athletes")},
            },
        )
        i = slot[r["season"]]
        team["spending"][i], team["revenue"][i], team["athletes"][i] = r["spending_usd"], r["revenue_usd"], r["athletes"]
    return {
        "seasons": seasons,
        "to_2025_dollars": [round(p["factor"], 12) for p in prices],
        "sports": rows(
            db,
            """
            select sport_key as key, sport_label as label, sex, counts_athletes_more_than_once
            from marts.dim_sports
            order by sport_label
            """,
        ),
        # Spending each school does not assign to a team, as a share of the total. It limits every comparison between schools.
        "spending_not_by_team": rows(
            db,
            """
            select
                school,
                round(max(case when season = '2018-19' then spending_not_by_team_usd / spending_usd end), 4) as first,
                round(max(case when season = '2024-25' then spending_not_by_team_usd / spending_usd end), 4) as latest
            from staging.stg_federal__school_totals
            group by school
            order by school
            """,
        ),
        # Schools whose federal team figures usually differ from their own NCAA report by more than 1%.
        "report_gaps": rows(
            db,
            """
            select school, median_gap
            from raw.report_agreement_by_school
            where abs(median_gap) > 0.01
            order by school
            """,
        ),
        "teams": list(teams.values()),
    }


FILES = {"explore.json": explore}


def render(value):
    """One item per line, so a change in the data shows up as a readable diff."""

    def compact(v):
        return json.dumps(v, ensure_ascii=False, separators=(",", ":"))

    parts = []
    for key, v in value.items():
        if isinstance(v, list) and v and isinstance(v[0], dict):
            body = ",\n".join("  " + compact(item) for item in v)
            parts.append(f'"{key}": [\n{body}\n]')
        else:
            parts.append(f'"{key}": {compact(v)}')
    return "{\n" + ",\n".join(parts) + "\n}\n"


def main():
    db = duckdb.connect(str(WAREHOUSE), read_only=True)
    stale = []
    for name, build in FILES.items():
        text, path = render(build(db)), OUT / name
        if "--check" in sys.argv:
            if not path.exists() or path.read_text(encoding="utf-8") != text:
                stale.append(name)
        else:
            path.write_text(text, encoding="utf-8")
            print(f"wrote {path.relative_to(REPO)} ({len(text.encode()) / 1024:.0f} KB)")
    if stale:
        sys.exit(f"Out of date: {', '.join(stale)}. Run python analytics/scripts/export_site_data.py and commit the result.")
    if "--check" in sys.argv:
        print(f"{len(FILES)} site data files match the warehouse")


if __name__ == "__main__":
    main()
