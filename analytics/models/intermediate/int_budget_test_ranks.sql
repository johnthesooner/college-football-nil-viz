-- One row per check, left-out school and team, ranked within sport. "Nobody" is the full
-- sample. The other rows repeat it without one school, which is how the range is built.
{% set checks = [
    ('main', 'budget_growth', 'points_change', 'not is_oklahoma'),
    ('year_later', 'budget_growth', 'points_change_year_later', 'not is_oklahoma'),
    ('without_football', 'budget_growth', 'points_change', "not is_oklahoma and sport_label <> 'Football'"),
    ('dollar_growth', 'budget_growth_usd', 'points_change', 'not is_oklahoma'),
    ('with_oklahoma', 'budget_growth', 'points_change', 'true'),
    ('spending_level', 'spending_after_usd', 'points_after', 'not is_oklahoma'),
] %}
with samples as (

    {% for name, budget, finish, keep in checks -%}
    select
        '{{ name }}' as check_name,
        school,
        sport_key,
        {{ budget }} as budget_value,
        {{ finish }} as finish_value,
        points_before as start_value
    from {{ ref('int_budget_test_teams') }}
    where {{ keep }}
    {% if not loop.last %}union all{% endif %}
    {% endfor %}

),

left_out as (

    select distinct check_name, 'Nobody' as left_out_school from samples
    union all
    select distinct check_name, school as left_out_school from samples

),

replicates as (

    select
        samples.*,
        left_out.left_out_school
    from samples
    inner join left_out
        on samples.check_name = left_out.check_name
        and samples.school <> left_out.left_out_school

)

{% set group = 'check_name, left_out_school, sport_key' %}
select
    *,
    {{ scaled_rank('budget_value', group) }} as budget_rank,
    {{ scaled_rank('finish_value', group) }} as finish_rank,
    {{ scaled_rank('start_value', group) }} as start_rank,
    median(budget_value) over (partition by {{ group }}) as median_budget_value
from replicates
