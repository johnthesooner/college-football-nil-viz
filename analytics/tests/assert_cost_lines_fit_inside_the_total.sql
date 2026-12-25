-- The cost groups are parts of the total, so together they can never exceed it.
select school, fiscal_year
from {{ ref('stg_ncaa__school_costs') }}
where facilities_usd + other_usd + coalesce(athlete_pay_usd, 0) > total_usd
