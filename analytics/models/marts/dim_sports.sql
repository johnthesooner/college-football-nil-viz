-- One row per sport, men's and women's apart. The label says men's or women's only when
-- the conference has both.
with sports as (

    select
        sport,
        sex,
        cast(count(distinct case when season = '2024-25' then school end) as integer) as teams_2024_25
    from {{ ref('stg_federal__team_seasons') }}
    group by 1, 2

)

select
    lower(replace(sport, ' ', '-')) || '-' || sex as sport_key,
    sport,
    sex,
    case
        when count(*) over (partition by sport) = 1 then sport
        when sex = 'men' then 'Men''s ' || lower(sport)
        else 'Women''s ' || lower(sport)
    end as sport_label,
    teams_2024_25,
    -- Schools count one runner in cross country, indoor track and outdoor track.
    sport = 'Track and cross country' as counts_athletes_more_than_once
from sports
