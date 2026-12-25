-- One row per check: how closely budget growth and change in finish go together, with a
-- 95% range from leaving out one school at a time (a jackknife).
with correlations as (

    select
        check_name,
        left_out_school,
        count(*) as teams,
        count(distinct sport_key) as sports,
        corr(budget_rank, finish_rank) as budget_finish,
        corr(budget_rank, start_rank) as budget_start,
        corr(finish_rank, start_rank) as finish_start,
        avg(case when budget_value > median_budget_value then finish_value end)
            - avg(case when budget_value < median_budget_value then finish_value end) as points_gap
    from {{ ref('int_budget_test_ranks') }}
    group by 1, 2

),

estimates as (

    select check_name, left_out_school, teams, sports, budget_finish as correlation, points_gap
    from correlations

    union all

    -- The same correlation with starting finish held fixed (a partial correlation).
    select
        'same_starting_point' as check_name,
        left_out_school,
        teams,
        sports,
        (budget_finish - budget_start * finish_start)
            / sqrt((1 - budget_start * budget_start) * (1 - finish_start * finish_start)) as correlation,
        null as points_gap
    from correlations
    where check_name = 'main'

),

spread as (

    select
        check_name,
        count(*) as schools,
        sqrt((count(*) - 1) * var_pop(correlation)) as correlation_error,
        sqrt((count(*) - 1) * var_pop(points_gap)) as points_gap_error,
        -- 95% t multipliers for 15 and 16 schools
        case count(*) when 15 then 2.145 when 16 then 2.131 end as multiplier
    from estimates
    where left_out_school <> 'Nobody'
    group by 1

),

ranges as (

    select
        estimates.check_name,
        estimates.teams,
        estimates.sports,
        spread.schools,
        estimates.correlation,
        estimates.correlation - spread.multiplier * spread.correlation_error as correlation_low,
        estimates.correlation + spread.multiplier * spread.correlation_error as correlation_high,
        estimates.points_gap,
        estimates.points_gap - spread.multiplier * spread.points_gap_error as points_gap_low,
        estimates.points_gap + spread.multiplier * spread.points_gap_error as points_gap_high
    from estimates
    inner join spread
        on estimates.check_name = spread.check_name
    where estimates.left_out_school = 'Nobody'

)

select
    check_name,
    cast(teams as integer) as teams,
    cast(sports as integer) as sports,
    cast(schools as integer) as schools,
    correlation,
    correlation_low,
    correlation_high,
    points_gap,
    points_gap_low,
    points_gap_high,
    -- Only the main test has a verdict. The side checks cannot change it.
    case
        when check_name <> 'main' then null
        when correlation >= 0.10 and correlation_low > 0 then 'better'
        when correlation <= -0.10 and correlation_high < 0 then 'worse'
        else 'no link shown'
    end as verdict
from ranges
