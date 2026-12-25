-- Average audience of each sport's title game or final series, by year, with its source. Empty
-- where no published figure could be checked. Never compare years across a change in counting.
select
    sport_key || '|' || year as event_key,
    sport_key,
    year,
    viewers,
    network,
    counting_method,
    source_name,
    source_url,
    cast(source_date as varchar) as source_date,
    other_count,
    other_source_name,
    other_source_url,
    note
from {{ ref('stg_viewers__title_games') }}
