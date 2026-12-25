{# Rank from 0 (lowest) to 1 (highest) within a group. Ties share the average rank. #}
{% macro scaled_rank(column, partition_by) -%}
(
    rank() over (partition by {{ partition_by }} order by {{ column }})
    + (count(*) over (partition by {{ partition_by }}, {{ column }}) - 1) / 2.0
    - 1
) / nullif(count(*) over (partition by {{ partition_by }}) - 1, 0)
{%- endmacro %}
