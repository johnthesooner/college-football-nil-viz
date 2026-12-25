-- One row per SEC team per season since 2000-01, in reported and 2024-25 dollars. School-years
-- with a partial filing are left out.
with prices as (

    select
        season_end_year,
        max(case when season_end_year = 2025 then cpi_u end) over () / cpi_u as to_2025_dollars
    from {{ ref('stg_bls__school_year_prices') }}

)

select
    teams.school || '|' || teams.sport_key || '|' || teams.season as team_season_key,
    teams.school,
    teams.sport_key,
    teams.season,
    teams.season_end_year,
    teams.spending_usd,
    cast(round(teams.spending_usd * prices.to_2025_dollars) as bigint) as spending_2025_usd,
    teams.revenue_usd,
    cast(round(teams.revenue_usd * prices.to_2025_dollars) as bigint) as revenue_2025_usd,
    -- Not proof the team broke even. Many schools fill the gap with their own money.
    teams.revenue_usd = teams.spending_usd as revenue_equals_spending
from {{ ref('stg_federal__team_history') }} as teams
inner join {{ ref('int_history_quality') }} as quality
    on teams.school = quality.school
    and teams.season = quality.season
inner join prices
    on teams.season_end_year = prices.season_end_year
where not quality.partial_filing
