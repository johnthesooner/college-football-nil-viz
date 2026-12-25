-- One row per public school per fiscal year: how far the two general cost groups moved,
-- measured against everything the school spent the year before.
with costs as (

    select
        *,
        lag(facilities_usd) over (partition by school order by fiscal_year) as prior_facilities_usd,
        lag(other_usd) over (partition by school order by fiscal_year) as prior_other_usd,
        lag(total_usd) over (partition by school order by fiscal_year) as prior_total_usd
    from {{ ref('stg_ncaa__school_costs') }}

),

rises as (

    select
        *,
        (facilities_usd - prior_facilities_usd) / prior_total_usd as facilities_rise_share,
        (other_usd - prior_other_usd) / prior_total_usd as other_rise_share
    from costs

)

select
    school || '|' || fiscal_year as school_year_key,
    school,
    fiscal_year,
    facilities_usd,
    other_usd,
    athlete_pay_usd,
    total_usd,
    facilities_rise_share,
    other_rise_share,
    greatest(facilities_rise_share, other_rise_share) as largest_rise_share,
    greatest(facilities_usd - prior_facilities_usd, other_usd - prior_other_usd) as largest_rise_usd,
    greatest(facilities_rise_share, other_rise_share) >= {{ var('jump_test_cutoff') }} as jumped,
    school not in ('{{ var("jump_test_pilot_schools") | join("', '") }}') as in_jump_test
from rises
