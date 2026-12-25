"""Recalculate the past-data test and the locked forecast in SQL, from the warehouse.

It shares no code with forecast.py and doesn't read trends.json: the averages come from
the team and school tables. Run after dbt build.

Usage: python analytics/scripts/check_forecast.py
Set NIL_WAREHOUSE to read a warehouse other than analytics/warehouse.duckdb.
"""
import os
import sys
from pathlib import Path

import duckdb

REPO = Path(__file__).resolve().parents[2]
WAREHOUSE = Path(os.environ.get("NIL_WAREHOUSE", REPO / "analytics" / "warehouse.duckdb"))

SQL = """
create temp table yearly as
with sums as (
    select 'all-teams' as series, 'spending' as money, season_end_year as yr, avg(team_spending_usd) as v
    from intermediate.int_history_quality where not partial_filing group by 3
    union all
    select 'department', 'spending', season_end_year, avg(spending_usd)
    from intermediate.int_history_quality where totals_usable group by 3
    union all
    select 'department', 'revenue', season_end_year, avg(revenue_usd)
    from intermediate.int_history_quality where totals_usable group by 3
    union all
    select t.sport_key, 'spending', t.season_end_year, avg(t.spending_usd)
    from marts.fct_team_history t
    where t.sport_key in ('football-men', 'basketball-men', 'basketball-women', 'baseball-men', 'softball-women')
    group by 1, 3
)
select series, money, yr, ln(v * (select cpi_u from staging.stg_bls__school_year_prices where season_end_year = 2025) / p.cpi_u) as lv
from sums join staging.stg_bls__school_year_prices p on p.season_end_year = yr
where yr <= 2025;

create temp table origins as
with growth as (
    select *, lv - lag(lv) over (partition by series, money order by yr) as g from yearly
)
select
    a.series, a.money, a.yr, a.lv,
    count(b.g) as n, avg(b.g) as mu, stddev_samp(b.g) as sd, sqrt(avg(b.g * b.g)) as rms
from yearly a
join growth b on b.series = a.series and b.money = a.money and b.yr <= a.yr
group by all;

create temp table made as
select
    o.series, o.money, m.method, o.yr as origin_year, h.h as horizon,
    o.lv + case m.method
        when 'no_growth' then 0
        when 'average_growth' then o.mu * h.h
        else o.mu * 0.9 * (1 - power(0.9, h.h)) / 0.1
    end as mid,
    1.2816 * (case m.method when 'no_growth' then o.rms else o.sd end) * sqrt(h.h + h.h * h.h / o.n::double) as half
from origins o
cross join (values ('no_growth'), ('average_growth'), ('slowing_growth')) m(method)
cross join (values (1), (3), (5), (10)) h(h)
where o.n >= 8;

create temp table tested as
select m.*, a.lv as actual, abs(m.mid - a.lv) as err, a.lv between m.mid - m.half and m.mid + m.half as inside
from made m
join yearly a on a.series = m.series and a.money = m.money and a.yr = m.origin_year + m.horizon;
"""


def main():
    db = duckdb.connect(str(WAREHOUSE), read_only=True)
    db.execute(SQL)
    problems = []

    def count(sql):
        return db.execute(sql).fetchone()[0]

    total = count("select count(*) from raw.forecast_past_tests")
    if total != count("select count(*) from tested"):
        problems.append("the number of past tests differs")
    # forecast.py starts from averages rounded to the dollar, so allow three parts in a million.
    off = count(
        """
        select count(*) from raw.forecast_past_tests p
        left join tested t using (series, money, method, origin_year, horizon)
        where t.err is null or abs(exp(t.mid) / p.forecast - 1) > 3e-6 or abs(exp(t.mid - t.half) / p.low - 1) > 3e-6
            or abs(exp(t.mid + t.half) / p.high - 1) > 3e-6 or abs(exp(t.actual) / p.actual - 1) > 3e-6
            or abs(t.err - p.error) > 3e-6 or t.inside <> p.inside
        """
    )
    if off:
        problems.append(f"{off} past tests differ")

    scores = db.execute(
        """
        with a as (select method, horizon, series, money, avg(err) e from tested group by all),
        b as (select method, horizon, avg(e) e from a group by all)
        select method, avg(e), list(e order by horizon) from b group by 1
        """
    ).fetchall()
    scores = {m: (average, by_horizon) for m, average, by_horizon in scores}
    chosen = "no_growth"
    for m in ("average_growth", "slowing_growth"):
        wins = sum(x < y for x, y in zip(scores[m][1], scores[chosen][1]))
        if scores[m][0] <= 0.9 * scores[chosen][0] and wins >= 3:
            chosen = m

    held = db.execute("select horizon, count(*) filter (inside), count(*) from tested where method = ? group by 1 order by 1", [chosen]).fetchall()
    # The last forecast each series may make: every shorter horizon must hold too.
    expected = {}
    for series, money, *_ in db.execute("select distinct series, money from yearly").fetchall():
        for horizon, inside, tried in held:
            mid, half = db.execute(
                "select mid, half from made where series = ? and money = ? and method = ? and origin_year = 2025 and horizon = ?",
                [series, money, chosen, horizon],
            ).fetchone()
            if inside / tried < 0.7 or 2 * half > 0.6931471805599453:
                break
            expected[series, money, 2025 + horizon] = db.execute("select exp(?), exp(?), exp(?)", [mid - half, mid, mid + half]).fetchone()
    locked = {
        (s, m, y): (low, mid, high)
        for s, m, y, low, mid, high, method in db.execute(
            "select series, money, year, low, forecast, high, method from raw.forecast_locked where horizon in (1, 3, 5, 10)"
        ).fetchall()
        if method == chosen
    }
    if locked.keys() != expected.keys():
        problems.append(f"the locked forecast covers {sorted(locked)}, expected {sorted(expected)}")
    for key in locked.keys() & expected.keys():
        if any(abs(a / b - 1) > 3e-6 for a, b in zip(locked[key], expected[key])):
            problems.append(f"{key} differs: {locked[key]} and {expected[key]}")

    if problems:
        sys.exit("\n".join(problems))
    print(
        f"Forecast recalculated in SQL: {total:,} past tests and {len(locked)} locked figures match. Method: {chosen}. "
        + ", ".join(f"{h} years {inside} of {tried} inside" for h, inside, tried in held)
    )


if __name__ == "__main__":
    main()
