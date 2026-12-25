-- Average consumer prices for each school year, July to June. Part years are left out.
with months as (

    select
        case when month >= 7 then year + 1 else year end as season_end_year,
        cpi_u
    from {{ ref('raw_consumer_prices') }}

)

select
    cast(season_end_year as integer) as season_end_year,
    avg(cpi_u) as cpi_u
from months
group by 1
having count(*) = 12
