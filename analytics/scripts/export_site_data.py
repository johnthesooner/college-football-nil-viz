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


def cost_lines(db):
    """The two general cost groups and the athlete-pay line at each public school, and the jump test."""
    years = [r["fiscal_year"] for r in rows(db, "select distinct fiscal_year from marts.fct_school_cost_lines order by 1")]
    columns = {
        "facilities": "facilities_usd",
        "other": "other_usd",
        "athlete_pay": "athlete_pay_usd",
        "rise_share": "round(largest_rise_share, 6)",
    }
    schools = {}
    for r in rows(
        db,
        f"""
        select school, in_jump_test, {", ".join(f"{sql} as {name}" for name, sql in columns.items())}
        from marts.fct_school_cost_lines
        order by school, fiscal_year
        """,
    ):
        school = schools.setdefault(
            r["school"],
            {"school": r["school"], "in_jump_test": r["in_jump_test"], **{name: [] for name in columns}},
        )
        for name in columns:
            school[name].append(r[name])
    return {
        "years": years,
        "schools": list(schools.values()),
        # One row per cutoff. The slider on the Finding page picks a row; it calculates nothing.
        "jump_test": rows(
            db,
            """
            select
                cutoff,
                is_rule_set_in_advance,
                [jumps_fy2020, jumps_fy2021, jumps_fy2022, jumps_fy2023, jumps_fy2024, jumps_fy2025] as jumps,
                prior_average,
                round(ratio, 4) as ratio,
                pattern_holds
            from marts.mart_jump_test
            order by cutoff
            """,
        ),
    }


def budget_test(db):
    """The budget test: the result, every side check, and where each team ranked in its sport."""
    figures = ["correlation", "correlation_low", "correlation_high", "points_gap", "points_gap_low", "points_gap_high"]
    return {
        "checks": rows(
            db,
            f"""
            select check_name, teams, sports, schools, {", ".join(f"round({f}, 4) as {f}" for f in figures)}, verdict
            from marts.mart_budget_test
            order by check_name
            """,
        ),
        "left_out": rows(
            db,
            """
            select
                left_out_type as type,
                round(min(correlation), 4) as lowest,
                round(max(correlation), 4) as highest
            from marts.mart_budget_test_left_out
            group by 1
            order by 1
            """,
        ),
        # Changes in finish are averages this project calculated. The standings themselves are not published here.
        "teams": rows(
            db,
            """
            select
                school,
                sport_key as sport,
                is_oklahoma,
                round(budget_growth, 4) as budget_growth,
                round(points_change, 1) as points_change,
                round(budget_rank, 4) as budget_rank,
                round(finish_rank, 4) as finish_rank
            from marts.mart_budget_test_teams
            order by sport_key, school
            """,
        ),
    }


FILES = {"explore.json": explore, "cost_lines.json": cost_lines, "budget_test.json": budget_test}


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
