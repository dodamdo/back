using common.erp_cc as common_erp_cc from '../../common/erp_cc';

namespace common;

view erp_cc_view as
    select
        *,
        ver_detail.year,
        ver_detail.tag
    from common_erp_cc
    where
        ver_detail.tag in (
            'C', 'P'
        );
