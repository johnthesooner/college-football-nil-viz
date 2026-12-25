-- One row per sport per season for the comparison group: 91 schools outside the SEC that were in
-- the top division (FBS) in all 25 seasons.
select
    lower(replace(sport, ' ', '-')) || '-' || sex as sport_key,
    left(year, 5) || right(year, 2) as season,
    cast(right(year, 4) as integer) as season_end_year,
    schools,
    teams,
    spending as spending_usd,
    revenue as revenue_usd
from {{ ref('raw_federal_history_other_schools') }}
