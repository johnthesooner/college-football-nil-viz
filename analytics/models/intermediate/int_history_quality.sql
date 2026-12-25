-- Which school-years can be used. Early filings are not all complete, so two rules decide,
-- and they apply to every school.
--   partial_filing: before 2004-05, team spending is under half of the next year's.
--   totals_usable:  from 2003-04 on, team spending plus unassigned costs equals the school's total.
with teams as (

    select
        school,
        season,
        season_end_year,
        cast(sum(spending_usd) as bigint) as team_spending_usd,
        cast(sum(revenue_usd) as bigint) as team_revenue_usd
    from {{ ref('stg_federal__team_history') }}
    group by 1, 2, 3

),

compared as (

    select
        teams.*,
        totals.spending_usd,
        totals.spending_not_by_team_usd,
        totals.revenue_usd,
        lead(teams.team_spending_usd) over (partition by teams.school order by teams.season_end_year) as next_team_spending_usd
    from teams
    inner join {{ ref('stg_federal__school_history') }} as totals
        on teams.school = totals.school
        and teams.season = totals.season

)

select
    school,
    season,
    season_end_year,
    team_spending_usd,
    team_revenue_usd,
    spending_usd,
    spending_not_by_team_usd,
    revenue_usd,
    season_end_year < 2005 and team_spending_usd < 0.5 * next_team_spending_usd as partial_filing,
    season_end_year >= 2004
        and coalesce(abs(team_spending_usd + spending_not_by_team_usd - spending_usd) <= 1, false) as totals_usable
from compared
