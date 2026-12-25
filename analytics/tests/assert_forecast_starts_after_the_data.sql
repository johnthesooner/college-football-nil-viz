-- Every locked forecast was made from data through 2024-25, and its range holds its middle.
select * from {{ ref('forecast_locked') }}
where based_on_data_through <> 2025
    or year <> based_on_data_through + horizon
    or not (low < forecast and forecast < high)
