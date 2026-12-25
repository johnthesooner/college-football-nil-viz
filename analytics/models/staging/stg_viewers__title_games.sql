-- One row per title game per year. Nielsen changed who it counts, so each row carries the
-- counting method in use on the date of the event.
with dated as (

    select
        *,
        case split_part(sport_key, '-', 1)
            when 'football' then make_date(year, 1, 10)
            when 'basketball' then make_date(year, 4, 5)
            else make_date(year, 6, 15)
        end as about_when
    from {{ ref('title_game_viewers') }}

)

select
    sport_key,
    year,
    cast(round(viewers_millions * 1000000) as bigint) as viewers,
    network,
    case
        when about_when < date '2020-09-01' then 'homes only'
        when about_when < date '2025-02-01' then 'some viewing outside homes'
        when about_when < date '2025-09-01' then 'more viewing outside homes'
        else 'smart TV and cable box data added'
    end as counting_method,
    source_name,
    source_url,
    source_date,
    cast(round(other_count_millions * 1000000) as bigint) as other_count,
    other_source_name,
    other_source_url,
    note
from dated
