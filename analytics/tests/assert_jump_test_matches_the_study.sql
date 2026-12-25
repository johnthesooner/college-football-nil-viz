-- The study's published result for the 5% rule, set before the ten schools were compared.
-- If this fails, the site and the study disagree.
select *
from {{ ref('mart_jump_test') }}
where is_rule_set_in_advance
    and not (
        jumps_fy2020 = 1
        and jumps_fy2021 = 1
        and jumps_fy2022 = 5
        and jumps_fy2023 = 1
        and jumps_fy2024 = 4
        and jumps_fy2025 = 4
        and abs(ratio - 1.6) < 0.000001
        and not pattern_holds
    )

union all

-- The rule must appear exactly once.
select * from {{ ref('mart_jump_test') }}
where (select count(*) from {{ ref('mart_jump_test') }} where is_rule_set_in_advance) <> 1
