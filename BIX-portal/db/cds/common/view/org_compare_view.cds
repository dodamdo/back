using common.org as common_org from '../org';
using common.org_conversion_list_view as common_org_conversion_list_view from './org_conversion_view';

namespace common;

view org_compare_view as
    select from (
        select
            ver,
            id,
            name,
            parent,
            order,
            sort_order,
            str_dt,
            end_dt,
            use_yn,
            ccorg_cd,
            type,
            case
                when Convert_org.ccorg_cd is null
                     then true
                else false
            end as conversion_target
        from common_org
        where
            ver in (
                select ver from common_org_conversion_list_view
            )
    ) {
        key ver,
        key id,
            name,
            parent,
            order,
            sort_order,
            str_dt,
            end_dt,
            use_yn,
            ccorg_cd,
            type,
            conversion_target : Boolean
    }
