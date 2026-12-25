-- A made-up sport with five teams, two of them tied. The tied pair shares the average of
-- ranks 2 and 3, and the scale runs from 0 to 1.
with example as (

    select *
    from (values
        ('A', -20, 0.0),
        ('B', 0, 0.375),
        ('C', 0, 0.375),
        ('D', 10, 0.75),
        ('E', 30, 1.0)
    ) as t (team, points_change, expected)

),

ranked as (

    select
        team,
        expected,
        {{ scaled_rank('points_change', "'one sport'") }} as scaled_rank
    from example

)

select * from ranked where abs(scaled_rank - expected) > 0.000001
