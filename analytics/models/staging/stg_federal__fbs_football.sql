-- Football spending at every top-division (FBS) program in the 2024-25 federal file, one row per school.
select
    trim(federal_name) as federal_name,
    left(year, 5) || right(year, 2) as season,
    spending_total as spending_usd
from {{ ref('raw_federal_fbs_football') }}
