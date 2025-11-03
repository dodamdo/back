using rsp.org_b_labor_view as rsp_org_b_labor_view from './org_b_labor_view';

namespace rsp;

view org_b_labor_convertion_target_view as
    select from rsp_org_b_labor_view
    where
            org_detail.org_ccorg_cd is null
        and ccorg_cd     <> '999990';
