-- Every audience figure names its page, every empty year says why, and no year is missing. Five
-- events, 2000 to 2026.
select sport_key, year, 'no source or reason' as problem
from {{ ref('mart_title_game_viewers') }}
where (viewers is not null and (source_url is null or network is null))
    or (viewers is null and (note is null or source_url is not null))
    or (other_count is not null and other_source_url is null)

union all

select sport_key, count(*) as year, 'years missing' as problem
from {{ ref('mart_title_game_viewers') }}
group by 1
having count(*) <> 27
