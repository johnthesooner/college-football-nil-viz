-- The jump test at every cutoff from 2% to 12%. The rule set in advance is 5%. The other
-- rows show how much the answer depends on that choice.
{% set fiscal_years = range(2020, 2026) %}
with cutoffs as (

    {% for step in range(4, 25) -%}
    select cast({{ step }} * 0.005 as double) as cutoff
    {% if not loop.last %}union all{% endif %}
    {% endfor %}

),

school_years as (

    select * from {{ ref('fct_school_cost_lines') }} where in_jump_test

),

counts as (

    select
        cutoffs.cutoff,
        {% for year in fiscal_years -%}
        cast(count(case when school_years.fiscal_year = {{ year }} then 1 end) as integer) as jumps_fy{{ year }},
        {% endfor -%}
        cast(count(case
            when school_years.fiscal_year = 2025
                and coalesce(school_years.athlete_pay_usd, 0) < {{ var('athlete_pay_line_minimum') }}
                then 1
        end) as integer) as jumps_off_pay_line
    from cutoffs
    left join school_years
        on school_years.largest_rise_share >= cutoffs.cutoff
    group by 1

)

select
    cutoff,
    cutoff = {{ var('jump_test_cutoff') }} as is_rule_set_in_advance,
    {% for year in fiscal_years -%}
    jumps_fy{{ year }},
    {% endfor -%}
    (jumps_fy2023 + jumps_fy2024) / 2.0 as prior_average,
    jumps_fy2025 / nullif((jumps_fy2023 + jumps_fy2024) / 2.0, 0) as ratio,
    jumps_off_pay_line,
    jumps_off_pay_line >= {{ var('jump_test_schools_needed') }}
        and jumps_fy2025 >= {{ var('jump_test_ratio_needed') }} * (jumps_fy2023 + jumps_fy2024) / 2.0 as pattern_holds
from counts
