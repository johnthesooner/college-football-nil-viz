-- The 12 playoff teams, with what each reported spending on football in 2024-25 and where that
-- ranks among every FBS program in the federal file.
with ranked as (

    select
        *,
        rank() over (order by spending_usd desc) as spending_rank,
        count(*) over () as programs,
        cast(median(spending_usd) over () as bigint) as median_spending_usd
    from {{ ref('stg_federal__fbs_football') }}

)

select
    teams.team,
    teams.seed,
    ranked.season,
    ranked.spending_usd,
    cast(ranked.spending_rank as integer) as spending_rank,
    cast(ranked.programs as integer) as programs,
    ranked.median_spending_usd
from {{ ref('playoff_teams') }} as teams
left join ranked using (federal_name)
