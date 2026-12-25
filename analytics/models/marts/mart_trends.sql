-- Average spending and revenue per school or per team, by season since 2000-01, for the 16 schools
-- now in the SEC and for 91 other FBS schools. Averages, because a few early filings are missing.
with prices as (

    select
        season_end_year,
        max(case when season_end_year = 2025 then cpi_u end) over () / cpi_u as to_2025_dollars
    from {{ ref('stg_bls__school_year_prices') }}

),

sec_teams as (

    select
        'SEC' as school_group,
        sport_key as trend_key,
        season_end_year,
        count(*) as counted,
        avg(spending_usd) as spending,
        avg(revenue_usd) as revenue,
        avg(case when revenue_equals_spending then 1.0 else 0.0 end) as share_revenue_equals_spending
    from {{ ref('fct_team_history') }}
    group by 1, 2, 3

),

sec_all_teams as (

    select 'SEC', 'all-teams', season_end_year, count(*), avg(team_spending_usd), avg(team_revenue_usd), null
    from {{ ref('int_history_quality') }}
    where not partial_filing
    group by 3

),

sec_department as (

    select 'SEC', 'department', season_end_year, count(*), avg(spending_usd), avg(revenue_usd), null
    from {{ ref('int_history_quality') }}
    where totals_usable
    group by 3

),

other_teams as (

    select 'Other FBS', sport_key, season_end_year, teams, spending_usd / teams, revenue_usd / teams, null
    from {{ ref('stg_federal__other_school_history') }}

),

other_all_teams as (

    select 'Other FBS', 'all-teams', season_end_year, max(schools), sum(spending_usd) / max(schools), sum(revenue_usd) / max(schools), null
    from {{ ref('stg_federal__other_school_history') }}
    group by 3

),

combined as (

    select * from sec_teams
    union all
    select * from sec_all_teams
    union all
    select * from sec_department
    union all
    select * from other_teams
    union all
    select * from other_all_teams

)

select
    combined.school_group || '|' || combined.trend_key || '|' || combined.season_end_year as trend_row_key,
    combined.school_group,
    combined.trend_key,
    combined.season_end_year,
    (combined.season_end_year - 1) || '-' || right(cast(combined.season_end_year as varchar), 2) as season,
    cast(combined.counted as integer) as counted,
    cast(round(combined.spending) as bigint) as average_spending_usd,
    cast(round(combined.spending * prices.to_2025_dollars) as bigint) as average_spending_2025_usd,
    cast(round(combined.revenue) as bigint) as average_revenue_usd,
    cast(round(combined.revenue * prices.to_2025_dollars) as bigint) as average_revenue_2025_usd,
    cast(combined.share_revenue_equals_spending as double) as share_revenue_equals_spending
from combined
inner join prices
    on combined.season_end_year = prices.season_end_year
