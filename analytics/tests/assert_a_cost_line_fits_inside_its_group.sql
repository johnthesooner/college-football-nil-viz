-- A single cost line is part of a broader group, so it can never be larger than the group.
select lines.school, lines.fiscal_year
from {{ ref('documented_cost_lines') }} as lines
left join {{ ref('stg_ncaa__school_costs') }} as costs
    on lines.school = costs.school
    and lines.fiscal_year = costs.fiscal_year
where lines.amount > case lines.cost_group when 'facilities' then costs.facilities_usd else costs.other_usd end
    or costs.school is null
