-- One row per team in the budget test, for the chart.
select
    teams.school || '|' || teams.sport_key as team_key,
    teams.school,
    teams.sport_key,
    teams.sport_label,
    teams.is_oklahoma,
    cast(round(teams.spending_before_usd) as bigint) as spending_before_usd,
    cast(round(teams.spending_after_usd) as bigint) as spending_after_usd,
    teams.budget_growth,
    teams.points_before,
    teams.points_after,
    teams.points_change,
    ranks.budget_rank,
    ranks.finish_rank
from {{ ref('int_budget_test_teams') }} as teams
left join {{ ref('int_budget_test_ranks') }} as ranks
    on teams.school = ranks.school
    and teams.sport_key = ranks.sport_key
    and ranks.check_name = 'main'
    and ranks.left_out_school = 'Nobody'
