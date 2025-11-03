using common.customer as common_customer from '../../common/customer';

namespace common;

@cds.autoexpose: true
view customer_view as
    select
        *,
        biz_tp_account_detail.biz_tp_account_nm,
        ver_detail.year,
        ver_detail.tag
    from common_customer
    where
        ver_detail.tag in (
            'C', 'P'
        );
