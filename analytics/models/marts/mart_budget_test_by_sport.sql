-- The main test's correlation inside each sport. Eight to 15 teams is too few to judge a sport
-- on its own, so this shows how mixed the pattern is and nothing more.
select
    sport_key,
    sport_label,
    cast(count(*) as integer) as teams,
    corr(budget_rank, finish_rank) as correlation
from {{ ref('mart_budget_test_teams') }}
where not is_oklahoma
group by 1, 2
