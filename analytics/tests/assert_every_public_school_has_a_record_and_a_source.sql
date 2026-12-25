-- All 15 public schools have one record, and each record has at least one source.
select count(*) as records
from {{ ref('fct_school_records') }}
having count(*) <> 15

union all

select 1
from {{ ref('school_records') }} as records
left join {{ ref('school_sources') }} as sources
    on records.school = sources.school
where sources.school is null
