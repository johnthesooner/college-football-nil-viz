-- One row per SEC team per season since 2000-01. Same shape as stg_federal__team_seasons, from
-- the older files. The early files used more labels for track, swimming and diving.
with by_sex as (

    select school, year, sport as source_label, 'men' as sex, spending_men as spending_usd, revenue_men as revenue_usd
    from {{ ref('raw_federal_history_teams') }}

    union all

    select school, year, sport as source_label, 'women' as sex, spending_women as spending_usd, revenue_women as revenue_usd
    from {{ ref('raw_federal_history_teams') }}

)

select
    by_sex.school,
    names.sport,
    by_sex.sex,
    lower(replace(names.sport, ' ', '-')) || '-' || by_sex.sex as sport_key,
    left(by_sex.year, 5) || right(by_sex.year, 2) as season,
    cast(right(by_sex.year, 4) as integer) as season_end_year,
    cast(sum(by_sex.spending_usd) as bigint) as spending_usd,
    cast(sum(by_sex.revenue_usd) as bigint) as revenue_usd
from by_sex
left join {{ ref('sport_names') }} as names
    on by_sex.source_label = names.source_label
where by_sex.spending_usd > 0
group by 1, 2, 3, 4, 5, 6
