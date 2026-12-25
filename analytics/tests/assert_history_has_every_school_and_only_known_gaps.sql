-- 16 schools in 25 seasons, and exactly two partial filings: Alabama 2000-01 and Texas 2001-02.
select 'school-years' as problem, cast(count(*) as varchar) as found
from {{ ref('int_history_quality') }}
having count(*) <> 400 or count(distinct school) <> 16

union all

select 'partial filings' as problem, string_agg(school || ' ' || season, ', ' order by school) as found
from {{ ref('int_history_quality') }}
where partial_filing
having string_agg(school || ' ' || season, ', ' order by school) is distinct from 'Alabama 2000-01, Texas 2001-02'
