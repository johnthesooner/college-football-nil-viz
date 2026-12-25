-- From 2003-04 on, team spending plus unassigned costs must equal each school's total. The one
-- exception is Arkansas in 2003-04, which does not add up in the federal file and is left out.
select school, season, team_spending_usd, spending_not_by_team_usd, spending_usd
from {{ ref('int_history_quality') }}
where season_end_year >= 2004
    and totals_usable = (school = 'Arkansas' and season_end_year = 2004)
