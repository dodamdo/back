using common.non_mm_operator as common_non_mm_operator from '../non_mm';

namespace common;

view non_mm_project_view as
    select string_agg(
        '( ' || aa.query || ' )', ' or ' order by d.sort_order
    ) as query from (
        select
            string_agg(
                '( ' || a.query || ' )', ' and ' order by c.sort_order
            )           as query,
            c.part,
            c.parent.ID as parent_id
        from (
            select
                parent.ID                  as parent_id,
                replace_regexpr('(?i)endswith\s*\(\s*([^,]+?)\s*,\s*''([^'']*)''\s*\)' in (
                    replace_regexpr('(?i)startswith\s*\(\s*([^,]+?)\s*,\s*''([^'']*)''\s*\)' in (
                        replace_regexpr('(?i)contains\s*\(\s*([^,]+?)\s*,\s*''([^'']*)''\s*\)' in string_agg(
                            replace(
                                item, '"', ''''
                            ), ' ' order by sort_order
                        ) with '\1 like ''%\2%''')
                    ) with '\1 like ''\2%''')
                ) with '\1 like ''%\2''') as query
            from common_non_mm_operator
            where
                length(item) > 0
            group by
                parent.ID
        ) as a
        inner join common_non_mm_operator as b
            on a.parent_id = b.ID
        inner join common_non_mm_operator as c
            on b.parent.ID = c.ID
        group by
            c.part,
            c.parent.ID
    ) as aa
    inner join common_non_mm_operator as d
        on aa.parent_id = d.ID;
