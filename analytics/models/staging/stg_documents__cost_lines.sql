-- One row per school whose cost line jumped, with both years side by side.
select
    school,
    any_value(cost_line) as cost_line,
    any_value(cost_group) as cost_group,
    max(case when fiscal_year = 2024 then amount end) as fy2024_usd,
    max(case when fiscal_year = 2025 then amount end) as fy2025_usd
from {{ ref('documented_cost_lines') }}
group by 1
