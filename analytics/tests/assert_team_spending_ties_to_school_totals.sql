-- For every school and season, team spending plus spending not assigned to a team must
-- equal the total the school reported. One row is a dollar off, because Kentucky split an
-- odd number evenly between its men's and women's rifle teams in 2022-23.
with teams as (

    select school, season, sum(spending_usd) as team_spending_usd
    from {{ ref('stg_federal__team_seasons') }}
    group by 1, 2

)

select
    totals.school,
    totals.season,
    teams.team_spending_usd + totals.spending_not_by_team_usd - totals.spending_usd as difference_usd
from {{ ref('stg_federal__school_totals') }} as totals
left join teams
    on totals.school = teams.school
    and totals.season = teams.season
where teams.school is null
    or abs(teams.team_spending_usd + totals.spending_not_by_team_usd - totals.spending_usd) > 1
