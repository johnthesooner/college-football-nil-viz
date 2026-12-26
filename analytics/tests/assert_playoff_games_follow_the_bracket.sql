-- A score is entered for both teams or neither, no game ends level, no team meets itself, nobody
-- plays twice in a round, and nobody plays on after losing.
with sides as (

    select game_key, round_number, bigger_team as team, bigger_won as won from {{ ref('mart_playoff_games') }}
    union all
    select game_key, round_number, smaller_team, not bigger_won from {{ ref('mart_playoff_games') }}

)

select game_key, 'bad score or matchup' as problem
from {{ ref('mart_playoff_games') }}
where (bigger_score is null) <> (smaller_score is null)
    or bigger_score = smaller_score
    or bigger_team = smaller_team
    or bigger_spending_usd is null
    or smaller_spending_usd is null
    or (bigger_score is not null and checked_on < game_date)

union all

select team, 'twice in one round'
from sides
group by team, round_number
having count(*) > 1

union all

select later.game_key, 'played on without winning'
from sides as earlier
inner join sides as later on earlier.team = later.team and earlier.round_number < later.round_number
where earlier.won is distinct from true
