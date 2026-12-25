-- 16 schools for seven seasons in the federal data, and 15 public schools for seven fiscal
-- years in the NCAA data.
select 'federal' as source, count(distinct school) as schools, count(*) as school_years
from {{ ref('stg_federal__school_totals') }}
having count(distinct school) <> 16 or count(*) <> 112

union all

select 'ncaa' as source, count(distinct school) as schools, count(*) as school_years
from {{ ref('stg_ncaa__school_costs') }}
having count(distinct school) <> 15 or count(*) <> 105
