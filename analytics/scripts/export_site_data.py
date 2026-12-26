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
TARGET = REPO / "analytics" / "target"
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
            from intermediate.int_sports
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
        # Every public school, so no jump is shown without how common jumps were before.
        "history": rows(db, "select * from marts.mart_jump_history order by fiscal_year"),
        # A different measure over a longer time: spending not assigned to any team, at the same 5% cutoff.
        "unassigned_history": rows(
            db,
            """
            select fiscal_year, schools, schools_with_jump
            from marts.mart_unassigned_jumps
            where cutoff = 0.05
            order by fiscal_year
            """,
        ),
        "side_checks": rows(
            db,
            """
            select
                check_name,
                named_in_the_rules,
                [jumps_fy2023, jumps_fy2024, jumps_fy2025] as jumps,
                round(ratio, 4) as ratio,
                pattern_holds
            from marts.mart_jump_test_side_checks
            order by position
            """,
        ),
    }


def school_records(db):
    """What each public school's report shows and what documents say, with the sources."""
    sources = {}
    for r in rows(db, "select * from raw.school_sources order by school, position"):
        sources.setdefault(r["school"], []).append({"name": r["source_name"], "url": r["source_url"]})
    return {
        "schools": [
            {
                "school": r["school"],
                "athlete_pay_line": r["athlete_pay_usd"],
                "general_line": r["cost_line"],
                "general_line_fy2024": r["fy2024_usd"],
                "general_line_fy2025": r["fy2025_usd"],
                "nil_link": r["nil_link"],
                "nil_money": r["nil_money_usd"]
                and {
                    "amount": r["nil_money_usd"],
                    "kind": r["nil_money_kind"],
                    "note": r["nil_money_note"],
                    "source": {"name": r["nil_money_source_name"], "url": r["nil_money_source_url"]},
                },
                "notes": r["what_the_records_say"],
                "sources": sources[r["school"]],
            }
            for r in rows(db, "select * from marts.fct_school_records order by school")
        ]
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
        "by_sport": rows(
            db,
            """
            select sport_key as sport, sport_label as label, teams, round(correlation, 4) as correlation
            from marts.mart_budget_test_by_sport
            order by correlation desc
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
                round(points_change, 2) as points_change,
                round(budget_rank, 4) as budget_rank,
                round(finish_rank, 4) as finish_rank
            from marts.mart_budget_test_teams
            order by sport_key, school
            """,
        ),
    }


def trends(db):
    """Average spending and revenue since 2000-01, for the SEC, other FBS schools and each school."""
    seasons = [r["season"] for r in rows(db, "select distinct season, season_end_year from marts.mart_trends order by season_end_year")]
    first = 2001
    prices = rows(
        db,
        f"""
        select max(case when season_end_year = 2025 then cpi_u end) over () / cpi_u as factor
        from staging.stg_bls__school_year_prices
        where season_end_year between {first} and 2025
        order by season_end_year
        """,
    )

    def series(sql, keys, columns):
        out = {}
        for r in rows(db, sql):
            item = out.setdefault(
                tuple(r[k] for k in keys),
                {**{k: r[k] for k in keys}, **{c: [None] * len(seasons) for c in columns}},
            )
            for c in columns:
                item[c][r["season_end_year"] - first] = r[c]
        return list(out.values())

    # Sports with at least four SEC teams today. An average of fewer says little.
    sports = rows(
        db,
        """
        select sport_key as key, sport_label as label
        from intermediate.int_sports
        where teams_2024_25 >= 4 and sport <> 'Other sports'
        order by sport_label
        """,
    )
    shown = ", ".join(f"'{s['key']}'" for s in sports)
    return {
        "seasons": seasons,
        "to_2025_dollars": [round(p["factor"], 12) for p in prices],
        "other_schools": db.execute("select max(schools) from staging.stg_federal__other_school_history").fetchone()[0],
        "events": rows(db, "select season, short_label as label, what_happened as text, source_name, source_url from raw.money_events order by season"),
        "gaps": rows(db, "select school, season from intermediate.int_history_quality where partial_filing order by school"),
        # Share of SEC teams whose revenue equals their spending to the dollar.
        "matching_revenue": [
            r["share"]
            for r in rows(
                db,
                """
                select round(avg(case when revenue_equals_spending then 1.0 else 0.0 end), 4) as share
                from marts.fct_team_history
                group by season_end_year
                order by season_end_year
                """,
            )
        ],
        "sports": sports,
        "groups": series(
            f"""
            select
                school_group as "group", trend_key as key, season_end_year, counted,
                average_spending_usd as spending, average_revenue_usd as revenue,
                round(share_revenue_equals_spending, 4) as matching
            from marts.mart_trends
            where trend_key in ('all-teams', 'department', {shown})
            order by school_group desc, trend_key, season_end_year
            """,
            ["group", "key"],
            ["counted", "spending", "revenue", "matching"],
        ),
        "schools": series(
            f"""
            select school, 'all-teams' as key, season_end_year, team_spending_usd as spending, team_revenue_usd as revenue
            from intermediate.int_history_quality where not partial_filing
            union all
            select school, 'department', season_end_year, spending_usd, revenue_usd
            from intermediate.int_history_quality where totals_usable
            union all
            select school, sport_key, season_end_year, spending_usd, revenue_usd
            from marts.fct_team_history where sport_key in ({shown})
            order by 1, 2, 3
            """,
            ["school", "key"],
            ["spending", "revenue"],
        ),
    }


def viewers(db):
    """Title-game audiences by sport, each with its source."""
    return {
        "games": rows(
            db,
            """
            select
                sport_key as sport, year, viewers, network, counting_method as counted, source_name, source_url,
                source_date, other_count, other_source_name, other_source_url, note
            from marts.mart_title_game_viewers
            order by sport_key, year
            """,
        )
    }


def forecast(db):
    """The locked forecast, how its method did in the past, and the starting point for the what-if panel."""
    return {
        "locked": rows(
            db,
            """
            select series as key, money, season, horizon, low_usd as low, forecast_usd as middle, high_usd as high,
                cast(locked_on as varchar) as locked_on
            from marts.mart_forecast
            order by series, money, season_end_year
            """,
        ),
        "tests": rows(
            db,
            """
            select series as key, money, origin_year as origin, horizon, low_usd as low, forecast_usd as middle, high_usd as high,
                actual_usd as actual, inside
            from marts.mart_forecast_test
            order by series, money, horizon, origin_year
            """,
        ),
        "checks": rows(
            db,
            """
            select check_name, method, horizon, tests, average_error, share_inside, chosen
            from raw.forecast_method_checks
            order by check_name <> 'main', check_name, method, horizon
            """,
        ),
    }


RULES = {
    "not_null": "Never empty",
    "unique": "No repeats",
    "accepted_values": "Only expected values",
    "between": "Within a sensible range",
    "relationships": "Matches the linked table",
}


def model_map(db):
    """Every table, how they connect, and the tests on each, read from dbt's own output."""
    manifest = json.loads((TARGET / "manifest.json").read_text())
    results = json.loads((TARGET / "run_results.json").read_text())["results"]
    passed = {r["unique_id"] for r in results if r["status"] in ("pass", "success")}
    tests = [n for n in manifest["nodes"].values() if n["resource_type"] == "test"]
    unit_tests = list(manifest["unit_tests"].values())
    unproven = [t["name"] for t in [*tests, *unit_tests] if t["unique_id"] not in passed]
    if unproven:
        sys.exit(f"Run a full dbt build first. These tests have not passed: {', '.join(unproven[:5])}")

    def layer(node):
        return "source" if node["resource_type"] == "seed" else node["schema"]

    tables = {k: n for k, n in manifest["nodes"].items() if n["resource_type"] in ("seed", "model")}
    nodes = []
    for key, n in tables.items():
        count = db.execute(f'select count(*) from {n["schema"]}."{n["name"]}"').fetchone()[0]
        types = dict(
            db.execute(
                "select column_name, lower(data_type) from information_schema.columns where table_schema = ? and table_name = ? order by ordinal_position",
                [n["schema"], n["name"]],
            ).fetchall()
        )
        checks = {}
        for t in tests:
            if t.get("attached_node") == key and t.get("column_name"):
                checks.setdefault(t["column_name"], []).append(RULES[t["test_metadata"]["name"]])
        nodes.append(
            {
                "name": n["name"],
                "layer": layer(n),
                "description": " ".join(n["description"].split()),
                "rows": count,
                "parents": sorted(tables[p]["name"] for p in n["depends_on"].get("nodes", []) if p in tables),
                "columns": [
                    {
                        "name": c,
                        "type": types[c],
                        "description": " ".join(n["columns"].get(c, {}).get("description", "").split()),
                        "tests": sorted(checks.get(c, [])),
                    }
                    for c in types
                ],
                # The other tests that read this table. Each is a query that must return no rows.
                "rules": sorted(
                    [comment(t["raw_code"]) for t in tests if not t.get("test_metadata") and key in t["depends_on"]["nodes"]]
                    + [" ".join(u["description"].split()) for u in unit_tests if u["model"] == n["name"]]
                ),
                "sql": n["raw_code"].strip() if n["resource_type"] == "model" else None,
            }
        )
    for e in manifest["exposures"].values():
        nodes.append(
            {
                "name": e["label"],
                "layer": "page",
                "description": e["description"],
                "rows": None,
                "parents": sorted(tables[p]["name"] for p in e["depends_on"]["nodes"]),
                "columns": [],
                "rules": [],
                "sql": None,
            }
        )
    order = ["source", "staging", "intermediate", "marts", "page"]
    return {
        "tests": len(tests) + len(unit_tests),
        "report_agreement": rows(db, "select * from raw.report_agreement_by_school order by school"),
        "nodes": sorted(nodes, key=lambda n: (order.index(n["layer"]), n["name"])),
    }


def playoff(db):
    """The 12 playoff teams' football budgets, and each game with the bigger budget first."""
    return {
        "teams": rows(
            db,
            """
            select team, seed, season, spending_usd as spending, spending_rank as rank, programs, median_spending_usd as median
            from marts.mart_playoff_teams
            order by spending_usd desc
            """,
        ),
        "games": rows(
            db,
            """
            select
                game_key as key, round, bowl, cast(game_date as varchar) as date,
                bigger_team, bigger_spending_usd as bigger_spending, bigger_score,
                smaller_team, smaller_spending_usd as smaller_spending, smaller_score,
                round(spending_ratio, 4) as ratio, bigger_won, overtimes,
                source_name, source_url, cast(checked_on as varchar) as checked_on
            from marts.mart_playoff_games
            order by round_number, game_date, spending_ratio desc
            """,
        ),
    }


def comment(sql):
    """The plain-English note at the top of a test."""
    lines = []
    for line in sql.strip().splitlines():
        if not line.startswith("--"):
            break
        lines.append(line[2:].strip())
    return " ".join(lines)


FILES = {
    "explore.json": explore,
    "cost_lines.json": cost_lines,
    "school_records.json": school_records,
    "budget_test.json": budget_test,
    "trends.json": trends,
    "viewers.json": viewers,
    "forecast.json": forecast,
    "playoff.json": playoff,
    "model_map.json": model_map,
}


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
