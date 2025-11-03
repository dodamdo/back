using common.account_customer_map as common_account_customer_map from '../account_customer_map';

namespace common;

view account_customer_map_view as
    select from (
        select
            biz_tp_account_cd,
            biz_tp_account_detail.biz_tp_account_nm,
            cstco_cd,
            case
                when cstco_nm is null
                     then cstco_detail.name
                else cstco_nm
            end as cstco_nm : String(100) @title: '고객사 명',
            biz_tp_account_detail.ver,
            biz_tp_account_detail.year,
            biz_tp_account_detail.tag,
            modifiedAt,
            modifiedBy
        from common_account_customer_map
        where
               biz_tp_account_detail.ver =  cstco_detail.ver
            or cstco_detail.ver          is null
    ) {
        key biz_tp_account_cd,
        key biz_tp_account_nm,
        key cstco_cd,
            cstco_nm,
            ver,
            year,
            tag,
            modifiedAt,
            modifiedBy
    }
