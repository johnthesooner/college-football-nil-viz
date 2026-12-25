-- How many of the 15 public schools had a jump in each year. A jump in one year says little
-- without the years before it.
select
    fiscal_year,
    cast(count(*) as integer) as schools,
    cast(count(case when jumped then 1 end) as integer) as schools_with_jump,
    cast(count(case when jumped and in_jump_test then 1 end) as integer) as tested_schools_with_jump
from {{ ref('fct_school_cost_lines') }}
where fiscal_year > 2019
group by 1
