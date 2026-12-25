-- Each school's teams together make up all of its team spending.
select school, season, sum(share_of_team_spending) as total_share
from {{ ref('fct_team_seasons') }}
group by 1, 2
having abs(sum(share_of_team_spending) - 1) > 0.000001
