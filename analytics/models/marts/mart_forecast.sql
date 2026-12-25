-- The forecast as it was locked, never edited afterwards. The figures are what the average SEC school
-- would spend or take in if the old pattern continued, in 2024-25 dollars. Direct pay is not in it.
select
    series || '|' || money || '|' || year as forecast_key,
    series,
    money,
    (year - 1) || '-' || right(cast(year as varchar), 2) as season,
    year as season_end_year,
    horizon,
    method,
    low as low_usd,
    forecast as forecast_usd,
    high as high_usd,
    locked_on
from {{ ref('forecast_locked') }}
