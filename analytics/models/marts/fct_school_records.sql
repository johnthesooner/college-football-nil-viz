-- One row per public school: what its fiscal 2025 report shows, and what documents say about it.
select
    records.school,
    costs.athlete_pay_usd,
    lines.cost_line,
    lines.fy2024_usd,
    lines.fy2025_usd,
    lines.fy2025_usd - lines.fy2024_usd as rise_usd,
    records.nil_link,
    money.amount as nil_money_usd,
    money.kind as nil_money_kind,
    money.what_it_is as nil_money_note,
    money.source_name as nil_money_source_name,
    money.source_url as nil_money_source_url,
    records.what_the_records_say
from {{ ref('school_records') }} as records
inner join {{ ref('stg_ncaa__school_costs') }} as costs
    on records.school = costs.school
    and costs.fiscal_year = 2025
left join {{ ref('stg_documents__cost_lines') }} as lines
    on records.school = lines.school
left join {{ ref('documented_nil_money') }} as money
    on records.school = money.school
