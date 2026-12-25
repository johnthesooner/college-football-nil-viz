-- The sample the rules describe: 224 teams, 16 sports and 15 schools, at least five teams
-- in each sport, and no Oklahoma.
with main as (

    select * from {{ ref('int_budget_test_ranks') }}
    where check_name = 'main' and left_out_school = 'Nobody'

),

by_sport as (

    select sport_key, count(*) as teams, avg(budget_rank) as average_budget_rank, avg(finish_rank) as average_finish_rank
    from main
    group by 1

)

select 'sample size' as problem
from main
having count(*) <> 224 or count(distinct sport_key) <> 16 or count(distinct school) <> 15

union all

select 'Oklahoma is in the main test' as problem from main where school = 'Oklahoma'

union all

select 'fewer than five teams in ' || sport_key as problem from by_sport where teams < 5

union all

-- Ranks within a sport always average one half, ties included.
select 'ranks are off in ' || sport_key as problem
from by_sport
where abs(average_budget_rank - 0.5) > 0.000001 or abs(average_finish_rank - 0.5) > 0.000001
