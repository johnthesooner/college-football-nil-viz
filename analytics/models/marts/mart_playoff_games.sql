-- Each playoff game, with the bigger football budget named first. The budgets are for 2024-25, two
-- seasons before the games, so this describes them. It doesn't show why anyone won.
with sides as (

    select
        games.*,
        one.spending_usd as spending_1,
        two.spending_usd as spending_2,
        one.spending_usd > two.spending_usd as first_is_bigger
    from {{ ref('playoff_games') }} as games
    left join {{ ref('mart_playoff_teams') }} as one on games.team_1 = one.team
    left join {{ ref('mart_playoff_teams') }} as two on games.team_2 = two.team

)

select
    game_key,
    round,
    case round when 'First round' then 1 when 'Quarterfinal' then 2 when 'Semifinal' then 3 when 'Final' then 4 end
        as round_number,
    bowl,
    game_date,
    if(first_is_bigger, team_1, team_2) as bigger_team,
    greatest(spending_1, spending_2) as bigger_spending_usd,
    if(first_is_bigger, score_1, score_2) as bigger_score,
    if(first_is_bigger, team_2, team_1) as smaller_team,
    least(spending_1, spending_2) as smaller_spending_usd,
    if(first_is_bigger, score_2, score_1) as smaller_score,
    greatest(spending_1, spending_2) / least(spending_1, spending_2) as spending_ratio,
    -- Empty until the game is played.
    (score_1 > score_2) = first_is_bigger as bigger_won,
    overtimes,
    source_name,
    source_url,
    checked_on
from sides
