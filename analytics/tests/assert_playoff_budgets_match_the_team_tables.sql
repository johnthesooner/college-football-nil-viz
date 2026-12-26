-- The national football file and the SEC team tables come from the same federal source, so an SEC
-- team in the playoff must show the same football spending in both.
select teams.team, teams.spending_usd, seasons.spending_usd as in_team_table
from {{ ref('mart_playoff_teams') }} as teams
inner join {{ ref('fct_team_seasons') }} as seasons
    on teams.team = seasons.school and teams.season = seasons.season and seasons.sport_key = 'football-men'
where teams.spending_usd <> seasons.spending_usd
