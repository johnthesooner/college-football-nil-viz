-- One row per school per fiscal year, with one column per cost group.
select
    school,
    cast(right(fiscal_year, 4) as integer) as fiscal_year,
    cast(max(case when cost_group = 'Facilities, Debt Service, and Equipment' then amount end) as bigint) as facilities_usd,
    cast(max(case when cost_group = 'Other Expenses' then amount end) as bigint) as other_usd,
    cast(max(case when cost_group = 'Institutional NIL Revenue Share' then amount end) as bigint) as athlete_pay_usd,
    cast(max(case when cost_group = 'Total expenses' then amount end) as bigint) as total_usd
from {{ ref('raw_ncaa_cost_groups') }}
group by 1, 2
