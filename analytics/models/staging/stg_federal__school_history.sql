-- One row per SEC school per season since 2000-01: everything the athletic department spent
-- and took in. The first files leave out spending not assigned to a team.
select
    school,
    left(year, 5) || right(year, 2) as season,
    cast(right(year, 4) as integer) as season_end_year,
    spending_total as spending_usd,
    spending_not_by_team as spending_not_by_team_usd,
    revenue_total as revenue_usd,
    revenue_not_by_team as revenue_not_by_team_usd
from {{ ref('raw_federal_history_school_totals') }}
