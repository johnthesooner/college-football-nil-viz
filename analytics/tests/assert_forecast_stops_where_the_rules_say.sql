-- The rules: at least 70% of past results inside the range, at this horizon and every shorter one.
-- A locked figure beyond the first horizon that failed breaks them.
with held as (
    select horizon, avg(case when inside then 1.0 else 0.0 end) as share_inside
    from {{ ref('mart_forecast_test') }}
    group by horizon
),
first_failed as (
    select coalesce(min(horizon), 99) as horizon from held where share_inside < 0.70
)
select f.*
from {{ ref('mart_forecast') }} f
cross join first_failed
where f.horizon >= first_failed.horizon
