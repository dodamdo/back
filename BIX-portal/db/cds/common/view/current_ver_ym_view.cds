using common.version as common_version from '../version';

namespace common;

view current_ver_ym_view as

    select
        tag,
        value,
        key row_number() over(order by value desc) as rank: Integer
    from (
        select
            tag,
            TO_TIMESTAMP(year || '-' || month) as value : Timestamp
        from common_version
        where
            tag in (
                'C', 'P'
            )
    );
