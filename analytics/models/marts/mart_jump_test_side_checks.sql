-- The jump test under each other definition of a jump. The first three were named in the rules
-- before the ten schools were compared. The last was added after the result was known.
{% set checks = [
    ('cutoff_3_percent', 1, true, 'largest_rise_share >= 0.03'),
    ('cutoff_8_percent', 2, true, 'largest_rise_share >= 0.08'),
    ('flat_10_million', 3, true, 'largest_rise_usd >= 10000000'),
    ('without_facilities', 4, false, 'other_rise_share >= ' ~ var('jump_test_cutoff')),
] %}
with school_years as (

    select * from {{ ref('fct_school_cost_lines') }} where in_jump_test

),

counts as (

    {% for name, position, planned, is_jump in checks -%}
    select
        '{{ name }}' as check_name,
        {{ position }} as position,
        {{ planned }} as named_in_the_rules,
        {% for year in [2023, 2024, 2025] -%}
        cast(count(case when fiscal_year = {{ year }} and {{ is_jump }} then 1 end) as integer) as jumps_fy{{ year }},
        {% endfor -%}
        cast(count(case
            when fiscal_year = 2025
                and {{ is_jump }}
                and coalesce(athlete_pay_usd, 0) < {{ var('athlete_pay_line_minimum') }}
                then 1
        end) as integer) as jumps_off_pay_line
    from school_years
    {% if not loop.last %}union all{% endif %}
    {% endfor %}

)

select
    check_name,
    position,
    named_in_the_rules,
    jumps_fy2023,
    jumps_fy2024,
    jumps_fy2025,
    jumps_fy2025 / nullif((jumps_fy2023 + jumps_fy2024) / 2.0, 0) as ratio,
    jumps_off_pay_line >= {{ var('jump_test_schools_needed') }}
        and jumps_fy2025 >= {{ var('jump_test_ratio_needed') }} * (jumps_fy2023 + jumps_fy2024) / 2.0 as pattern_holds
from counts
