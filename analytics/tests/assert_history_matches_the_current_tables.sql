-- The 25-year files and the seven-year files are read separately. Every team and season they
-- share must match to the dollar.
select
    coalesce(a.school, b.school) as school,
    coalesce(a.sport, b.sport) as sport,
    coalesce(a.sex, b.sex) as sex,
    coalesce(a.season, b.season) as season,
    a.spending_usd as history_usd,
    b.spending_usd as current_usd
from (select * from {{ ref('stg_federal__team_history') }} where season_end_year >= 2019) as a
full outer join {{ ref('stg_federal__team_seasons') }} as b
    on a.school = b.school and a.sport = b.sport and a.sex = b.sex and a.season = b.season
where a.spending_usd is distinct from b.spending_usd
    or a.revenue_usd is distinct from b.revenue_usd
