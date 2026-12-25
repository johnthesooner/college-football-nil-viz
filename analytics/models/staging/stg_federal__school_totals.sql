-- One row per school per season: everything the athletic department spent, and the part
-- it did not assign to a team.
select
    school,
    left(year, 5) || right(year, 2) as season,
    cast(right(year, 4) as integer) as season_end_year,
    cast(spending_total as bigint) as spending_usd,
    cast(spending_not_by_team as bigint) as spending_not_by_team_usd
from {{ ref('raw_federal_school_totals') }}
