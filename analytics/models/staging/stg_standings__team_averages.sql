-- Average Directors' Cup points per team and period. The averages are calculated outside
-- this project, because the standings' host does not allow the tables to be republished.
select
    school,
    sport,
    sex,
    cast(points_2017_19 as double) as points_before,
    cast(points_2022_25 as double) as points_after,
    cast(points_2023_26 as double) as points_after_year_later
from {{ ref('team_results_by_period') }}
