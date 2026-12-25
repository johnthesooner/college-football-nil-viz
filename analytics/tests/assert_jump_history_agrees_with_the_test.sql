-- The yearly counts for the ten tested schools match the 5% row of the jump test.
{% set years = range(2020, 2026) %}
select history.fiscal_year
from {{ ref('mart_jump_history') }} as history
cross join {{ ref('mart_jump_test') }} as test
where test.is_rule_set_in_advance
    and history.tested_schools_with_jump <> case history.fiscal_year
        {% for year in years -%}
        when {{ year }} then test.jumps_fy{{ year }}
        {% endfor -%}
    end
