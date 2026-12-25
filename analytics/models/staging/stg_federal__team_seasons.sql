-- One row per team per season. The federal file puts men's and women's figures side by
-- side, and it renamed some sports in 2021-22.
with source as (

    select * from {{ ref('raw_federal_team_finances') }}

),

by_sex as (

    select
        school,
        year,
        sport as source_label,
        'men' as sex,
        spending_men as spending_usd,
        revenue_men as revenue_usd,
        athletes_men as athletes
    from source

    union all

    select
        school,
        year,
        sport as source_label,
        'women' as sex,
        spending_women as spending_usd,
        revenue_women as revenue_usd,
        athletes_women as athletes
    from source

)

select
    by_sex.school,
    names.sport,
    by_sex.sex,
    left(by_sex.year, 5) || right(by_sex.year, 2) as season,
    cast(right(by_sex.year, 4) as integer) as season_end_year,
    cast(sum(by_sex.spending_usd) as bigint) as spending_usd,
    cast(sum(by_sex.revenue_usd) as bigint) as revenue_usd,
    cast(sum(by_sex.athletes) as integer) as athletes
from by_sex
left join {{ ref('sport_names') }} as names
    on by_sex.source_label = names.source_label
where by_sex.spending_usd > 0
group by 1, 2, 3, 4, 5
