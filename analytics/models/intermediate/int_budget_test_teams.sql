-- The teams that qualify for the budget test, with the measures its rules define.
-- Rules: analytics/protocol/budget-vs-results.md
{% set before = "('2018-19', '2019-20')" %}
{% set after = "('2022-23', '2023-24', '2024-25')" %}
with spending as (

    select
        school,
        sport,
        sex,
        avg(case when season in {{ before }} then spending_usd end) as spending_before_usd,
        avg(case when season in {{ after }} then spending_usd end) as spending_after_usd,
        count(case when season in {{ before }} or season in {{ after }} then 1 end) as seasons_used
    from {{ ref('stg_federal__team_seasons') }}
    group by 1, 2, 3

),

scored as (

    select
        spending.*,
        results.points_before,
        results.points_after,
        results.points_after_year_later,
        spending.school = 'Oklahoma' as is_oklahoma,
        count(case when spending.school <> 'Oklahoma' then 1 end) over (
            partition by spending.sport, spending.sex
        ) as teams_without_oklahoma
    from spending
    inner join {{ ref('stg_standings__team_averages') }} as results
        on spending.school = results.school
        and spending.sport = results.sport
        and spending.sex = results.sex
    where spending.seasons_used = 5

)

select
    scored.school,
    sports.sport_key,
    sports.sport_label,
    scored.is_oklahoma,
    scored.spending_before_usd,
    scored.spending_after_usd,
    scored.spending_after_usd / scored.spending_before_usd - 1 as budget_growth,
    scored.spending_after_usd - scored.spending_before_usd as budget_growth_usd,
    scored.points_before,
    scored.points_after,
    -- Rounded so that equal changes count as ties.
    round(scored.points_after - scored.points_before, 2) as points_change,
    round(scored.points_after_year_later - scored.points_before, 2) as points_change_year_later
from scored
inner join {{ ref('int_sports') }} as sports
    on scored.sport = sports.sport
    and scored.sex = sports.sex
where scored.teams_without_oklahoma >= 5
