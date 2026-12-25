-- A longer look at how common cost jumps are, from a different measure: spending a school did not
-- assign to any team. A jump is a rise of at least the cutoff, as a share of everything the school
-- spent the year before. It does not replace the jump test, which uses two cost lines.
with changes as (

    select
        school,
        season_end_year as fiscal_year,
        totals_usable,
        lag(totals_usable) over (partition by school order by season_end_year) as last_year_usable,
        (spending_not_by_team_usd - lag(spending_not_by_team_usd) over (partition by school order by season_end_year))
            / lag(spending_usd) over (partition by school order by season_end_year) as rise_share
    from {{ ref('int_history_quality') }}

),

usable as (

    select * from changes
    where totals_usable and last_year_usable

),

cutoffs as (

    select cast(percent / 100.0 as double) as cutoff
    from range(2, 13) as steps(percent)

)

select
    cutoffs.cutoff,
    usable.fiscal_year,
    cast(count(*) as integer) as schools,
    cast(count(case when usable.rise_share >= cutoffs.cutoff then 1 end) as integer) as schools_with_jump
from usable
cross join cutoffs
group by 1, 2
