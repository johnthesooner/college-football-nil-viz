-- The main test without each school, then without each sport.
with ranks as (

    select * from {{ ref('int_budget_test_ranks') }} where check_name = 'main'

),

without_school as (

    select
        'school' as left_out_type,
        left_out_school as left_out,
        corr(budget_rank, finish_rank) as correlation
    from ranks
    where left_out_school <> 'Nobody'
    group by 1, 2

),

without_sport as (

    select
        'sport' as left_out_type,
        sports.sport_label as left_out,
        corr(ranks.budget_rank, ranks.finish_rank) as correlation
    from {{ ref('int_sports') }} as sports
    inner join ranks
        on ranks.sport_key <> sports.sport_key
    where ranks.left_out_school = 'Nobody'
        and sports.sport_key in (select distinct sport_key from ranks)
    group by 1, 2

)

select * from without_school
union all
select * from without_sport
