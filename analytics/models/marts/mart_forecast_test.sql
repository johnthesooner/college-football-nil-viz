-- How the chosen method would have done in the past: each forecast it could have made, with what
-- happened. The page draws these, and the pass mark is read from them.
select
    series || '|' || money || '|' || origin_year || '|' || horizon as test_key,
    series,
    money,
    origin_year,
    horizon,
    origin_year + horizon as target_year,
    low as low_usd,
    forecast as forecast_usd,
    high as high_usd,
    actual as actual_usd,
    error,
    inside
from {{ ref('forecast_past_tests') }}
where method in (select distinct method from {{ ref('forecast_locked') }})
