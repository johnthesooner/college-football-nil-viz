-- Every fiscal 2025 jump names its cost line and a rating, and no school without a jump has either.
select records.school
from {{ ref('fct_school_records') }} as records
inner join {{ ref('fct_school_cost_lines') }} as costs
    on records.school = costs.school
    and costs.fiscal_year = 2025
where costs.jumped <> (records.rise_usd is not null)
    or costs.jumped <> (records.nil_link is not null)
    or records.rise_usd <= 0
