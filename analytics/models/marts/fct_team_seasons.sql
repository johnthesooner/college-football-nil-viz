-- One row per team per season, with the comparisons the Explore page shows.
with team_seasons as (

    select
        spending.*,
        sports.sport_key,
        sports.sport_label
    from {{ ref('stg_federal__team_seasons') }} as spending
    inner join {{ ref('int_sports') }} as sports
        on spending.sport = sports.sport
        and spending.sex = sports.sex

),

prices as (

    select
        season_end_year,
        max(case when season_end_year = 2025 then cpi_u end) over () / cpi_u as to_2025_dollars
    from {{ ref('stg_bls__school_year_prices') }}

),

first_season as (

    select
        school,
        sport_key,
        spending_usd as first_spending_usd
    from team_seasons
    where season = '2018-19'

)

select
    team_seasons.school || '|' || team_seasons.sport_key || '|' || team_seasons.season as team_season_key,
    team_seasons.school,
    team_seasons.sport_key,
    team_seasons.sport_label,
    team_seasons.season,
    team_seasons.spending_usd,
    cast(round(team_seasons.spending_usd * prices.to_2025_dollars) as bigint) as spending_2025_usd,
    team_seasons.revenue_usd,
    cast(round(team_seasons.revenue_usd * prices.to_2025_dollars) as bigint) as revenue_2025_usd,
    team_seasons.athletes,
    team_seasons.spending_usd / nullif(team_seasons.athletes, 0) as spending_per_athlete_usd,
    team_seasons.spending_usd / sum(team_seasons.spending_usd) over (
        partition by team_seasons.school, team_seasons.season
    ) as share_of_team_spending,
    team_seasons.spending_usd / first_season.first_spending_usd - 1 as growth_since_2018_19,
    cast(rank() over (
        partition by team_seasons.sport_key, team_seasons.season
        order by team_seasons.spending_usd desc
    ) as integer) as spending_rank,
    cast(count(*) over (
        partition by team_seasons.sport_key, team_seasons.season
    ) as integer) as teams_in_sport,
    median(team_seasons.spending_usd) over (
        partition by team_seasons.sport_key, team_seasons.season
    ) as sec_median_spending_usd,
    -- Many schools cover a team's losses with university money, so revenue matches spending to the dollar.
    team_seasons.revenue_usd = team_seasons.spending_usd as revenue_equals_spending
from team_seasons
inner join prices
    on team_seasons.season_end_year = prices.season_end_year
left join first_season
    on team_seasons.school = first_season.school
    and team_seasons.sport_key = first_season.sport_key
